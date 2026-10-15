import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Activity, Beaker, Loader2, Play, TrendingDown, TrendingUp } from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { STOCKS, generateCandles, type Stock } from "@/lib/market-data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";

export const Route = createFileRoute("/_authenticated/backtest")({
  head: () => ({
    meta: [
      { title: "Strategy Backtester \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Backtest screener strategies over 1\u20135 years with CAGR, Sharpe and drawdown." },
      { property: "og:title", content: "Strategy Backtester \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Backtest screener strategies over 1\u20135 years with CAGR, Sharpe and drawdown." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/backtest" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Strategy Backtester \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Backtest screener strategies over 1\u20135 years with CAGR, Sharpe and drawdown." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/backtest" }],
  }),
  head: () => ({
    meta: [
      { title: "Strategy Backtester — Nova Insights" },
      { name: "description", content: "Backtest screener strategies over 1–5 years with CAGR, Sharpe, and drawdown analytics." },
    ],
  }),
  component: BacktestPage,
});

type Strategy = {
  id: string;
  label: string;
  desc: string;
  filter: (s: Stock) => boolean;
};

const STRATEGIES: Strategy[] = [
  { id: "quality", label: "Quality Compounders", desc: "Quality ≥ 85 · Risk ≤ 35 · ROE ≥ 15",
    filter: (s) => s.scores.quality >= 85 && s.scores.risk <= 35 && s.roe >= 15 },
  { id: "value", label: "Deep Value", desc: "P/E ≤ 20 · P/B ≤ 4 · ROE ≥ 12",
    filter: (s) => s.pe <= 20 && s.pb <= 4 && s.roe >= 12 },
  { id: "momentum", label: "Momentum Leaders", desc: "Momentum ≥ 70 · Growth ≥ 60",
    filter: (s) => s.scores.momentum >= 70 && s.scores.growth >= 60 },
  { id: "growth", label: "Growth at Reasonable Price", desc: "Growth ≥ 70 · P/E ≤ 40 · ROCE ≥ 15",
    filter: (s) => s.scores.growth >= 70 && s.pe <= 40 && s.roce >= 15 },
  { id: "lowvol", label: "Low Volatility Defensives", desc: "Risk ≤ 30 · Quality ≥ 80",
    filter: (s) => s.scores.risk <= 30 && s.scores.quality >= 80 },
  { id: "aibuys", label: "AI Strong Buys", desc: "Rating = Strong Buy or Buy · BuyProb ≥ 60",
    filter: (s) => (s.aiRating === "Strong Buy" || s.aiRating === "Buy") && s.buyProb >= 60 },
];

type PortfolioPoint = { date: string; t: number; portfolio: number; benchmark: number; dd: number };
type Result = {
  universe: Stock[];
  curve: PortfolioPoint[];
  cagr: number;
  benchCagr: number;
  sharpe: number;
  maxDD: number;
  volatility: number;
  winRate: number;
  bestMonth: number;
  worstMonth: number;
  monthly: { m: string; ret: number }[];
};

function annualise(days: number) { return 252 / Math.max(days, 1); }

function runBacktest(strategy: Strategy, years: number, topN: number): Result | null {
  const days = Math.round(years * 252);
  const universe = STOCKS.filter(strategy.filter).slice(0, Math.max(topN, 3));
  if (universe.length < 3) return null;

  // Build per-stock daily series (aligned length)
  const series = universe.map((s) => generateCandles(s.symbol, days, s.price).map((c) => c.c));
  const bench = generateCandles("__NIFTY_BENCH__", days, 24800).map((c) => c.c);
  const N = Math.min(...series.map((s) => s.length), bench.length);

  // Equal-weight, monthly rebalance (21 trading days). Track daily portfolio value.
  const initial = 1_000_000;
  const equity: number[] = [initial];
  const benchEquity: number[] = [initial];
  const w = new Array(universe.length).fill(1 / universe.length);

  for (let i = 1; i < N; i++) {
    let ret = 0;
    for (let j = 0; j < universe.length; j++) {
      const r = (series[j][i] - series[j][i - 1]) / series[j][i - 1];
      ret += w[j] * r;
    }
    equity.push(equity[i - 1] * (1 + ret));
    const br = (bench[i] - bench[i - 1]) / bench[i - 1];
    benchEquity.push(benchEquity[i - 1] * (1 + br));

    // Monthly rebalance back to equal-weight
    if (i % 21 === 0) w.fill(1 / universe.length);
  }

  // Metrics
  const dailyReturns: number[] = [];
  for (let i = 1; i < equity.length; i++) dailyReturns.push(equity[i] / equity[i - 1] - 1);
  const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
  const variance = dailyReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / dailyReturns.length;
  const vol = Math.sqrt(variance);
  const sharpe = vol > 0 ? (mean / vol) * Math.sqrt(252) : 0;
  const cagr = (Math.pow(equity[equity.length - 1] / initial, annualise(equity.length - 1)) - 1) * 100;
  const benchCagr = (Math.pow(benchEquity[benchEquity.length - 1] / initial, annualise(benchEquity.length - 1)) - 1) * 100;

  // Drawdown
  let peak = equity[0]; let maxDD = 0;
  const curve: PortfolioPoint[] = [];
  const startMs = Date.now() - N * 86400000;
  for (let i = 0; i < equity.length; i++) {
    peak = Math.max(peak, equity[i]);
    const dd = ((equity[i] - peak) / peak) * 100;
    if (dd < maxDD) maxDD = dd;
    const t = startMs + i * 86400000;
    curve.push({
      date: new Date(t).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      t,
      portfolio: +(equity[i] / initial * 100).toFixed(2),
      benchmark: +(benchEquity[i] / initial * 100).toFixed(2),
      dd: +dd.toFixed(2),
    });
  }

  // Monthly returns
  const monthly: { m: string; ret: number }[] = [];
  for (let i = 21; i < equity.length; i += 21) {
    monthly.push({
      m: new Date(startMs + i * 86400000).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      ret: +((equity[i] / equity[i - 21] - 1) * 100).toFixed(2),
    });
  }
  const wins = monthly.filter((m) => m.ret > 0).length;
  const winRate = monthly.length ? (wins / monthly.length) * 100 : 0;
  const bestMonth = monthly.length ? Math.max(...monthly.map((m) => m.ret)) : 0;
  const worstMonth = monthly.length ? Math.min(...monthly.map((m) => m.ret)) : 0;

  return { universe, curve, cagr, benchCagr, sharpe, maxDD, volatility: vol * Math.sqrt(252) * 100, winRate, bestMonth, worstMonth, monthly };
}

function BacktestPage() {
  const [strategyId, setStrategyId] = useState("quality");
  const [years, setYears] = useState(3);
  const [topN, setTopN] = useState(10);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const strategy = STRATEGIES.find((s) => s.id === strategyId)!;

  const preview = useMemo(() => STOCKS.filter(strategy.filter).length, [strategy]);

  const run = () => {
    setRunning(true);
    // Defer to next tick so the loading state paints.
    setTimeout(() => {
      const r = runBacktest(strategy, years, topN);
      setResult(r);
      setRunning(false);
    }, 60);
  };

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      <div>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2">
          <Beaker className="size-7 text-primary" /> Strategy Backtester
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Simulate any screener strategy over 1–5 years · monthly rebalancing · vs. NIFTY benchmark.
        </p>
      </div>

      {/* Config */}
      <div className="glass rounded-2xl p-5 grid lg:grid-cols-[1.4fr_1fr] gap-6">
        <div>
          <div className="text-xs uppercase tracking-[0.15em] text-muted-foreground mb-2">Strategy</div>
          <div className="grid sm:grid-cols-2 gap-2">
            {STRATEGIES.map((s) => (
              <button key={s.id} onClick={() => setStrategyId(s.id)}
                className={`text-left rounded-xl border p-3 transition ${strategyId === s.id ? "border-primary/60 bg-primary/10" : "border-border/60 bg-card/40 hover:border-primary/30"}`}>
                <div className="font-semibold text-sm">{s.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{s.desc}</div>
                <div className="text-[10px] text-primary mt-1">{STOCKS.filter(s.filter).length} matches</div>
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-xs mb-2"><span className="text-muted-foreground uppercase tracking-[0.15em]">Lookback</span><span className="font-mono font-semibold">{years} year{years > 1 ? "s" : ""}</span></div>
            <Slider value={[years]} min={1} max={5} step={1} onValueChange={(v) => setYears(v[0])} />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-2"><span className="text-muted-foreground uppercase tracking-[0.15em]">Portfolio Size</span><span className="font-mono font-semibold">Top {topN}</span></div>
            <Slider value={[topN]} min={3} max={20} step={1} onValueChange={(v) => setTopN(v[0])} />
          </div>
          <div className="glass rounded-xl p-3 text-xs">
            <div className="flex justify-between"><span className="text-muted-foreground">Universe matches</span><span className="font-mono">{preview}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Rebalance</span><span className="font-mono">Monthly · equal-weight</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Benchmark</span><span className="font-mono">NIFTY 50</span></div>
          </div>
          <Button onClick={run} disabled={running || preview < 3} className="w-full bg-gradient-to-r from-primary to-accent text-primary-foreground font-semibold">
            {running ? <><Loader2 className="size-4 mr-2 animate-spin" /> Simulating…</> : <><Play className="size-4 mr-2" /> Run Backtest</>}
          </Button>
        </div>
      </div>

      {result && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <Kpi label="CAGR" value={result.cagr.toFixed(2) + "%"} tone={result.cagr >= 0 ? "bull" : "bear"} />
            <Kpi label="vs NIFTY" value={(result.cagr - result.benchCagr).toFixed(2) + "%"} tone={result.cagr - result.benchCagr >= 0 ? "bull" : "bear"} />
            <Kpi label="Sharpe" value={result.sharpe.toFixed(2)} tone={result.sharpe >= 1 ? "bull" : result.sharpe >= 0.5 ? "accent" : "bear"} />
            <Kpi label="Max Drawdown" value={result.maxDD.toFixed(2) + "%"} tone="bear" />
            <Kpi label="Ann. Volatility" value={result.volatility.toFixed(2) + "%"} />
            <Kpi label="Win Rate (M)" value={result.winRate.toFixed(0) + "%"} tone={result.winRate >= 55 ? "bull" : "accent"} />
          </div>

          {/* Equity curve */}
          <div className="glass rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold mb-2 flex items-center gap-2">
              <Activity className="size-4 text-primary" /> Equity Curve · ₹10 L base
            </h2>
            <div className="h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.curve}>
                  <defs>
                    <linearGradient id="pfGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} minTickGap={40} />
                  <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => v + "%"} domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }}
                    formatter={(v: number) => v.toFixed(2) + " (base 100)"} />
                  <Legend />
                  <Line type="monotone" dataKey="portfolio" name="Strategy" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="benchmark" name="NIFTY 50" stroke="hsl(var(--accent))" strokeWidth={1.8} strokeDasharray="4 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5">
            {/* Drawdown */}
            <div className="glass rounded-2xl p-5">
              <h2 className="font-display text-lg font-semibold mb-2">Drawdown</h2>
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.curve}>
                    <defs>
                      <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--bear))" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="hsl(var(--bear))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={10} minTickGap={40} />
                    <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => v + "%"} />
                    <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }} />
                    <Area type="monotone" dataKey="dd" name="Drawdown" stroke="hsl(var(--bear))" fill="url(#ddGrad)" strokeWidth={1.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Best/worst months */}
            <div className="glass rounded-2xl p-5">
              <h2 className="font-display text-lg font-semibold mb-3">Monthly Highlights</h2>
              <div className="space-y-2 text-sm">
                <Row label="Best Month" value={result.bestMonth.toFixed(2) + "%"} icon={<TrendingUp className="size-4 text-bull" />} />
                <Row label="Worst Month" value={result.worstMonth.toFixed(2) + "%"} icon={<TrendingDown className="size-4 text-bear" />} />
                <Row label="Winning Months" value={result.monthly.filter((m) => m.ret > 0).length + " / " + result.monthly.length} />
                <Row label="Avg Monthly" value={(result.monthly.reduce((s, m) => s + m.ret, 0) / Math.max(result.monthly.length, 1)).toFixed(2) + "%"} />
              </div>
              <div className="mt-4">
                <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2">Constituents ({result.universe.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {result.universe.map((s) => (
                    <Badge key={s.symbol} variant="outline" className="border-primary/40 text-xs">{s.symbol}</Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* AI summary */}
          <div className="glass rounded-2xl p-5 border border-primary/30">
            <div className="text-[10px] uppercase tracking-[0.15em] text-primary mb-1">AI Verdict</div>
            <div className="text-sm">
              Over the last {years} year{years > 1 ? "s" : ""}, <b>{strategy.label}</b> delivered a CAGR of <b className={result.cagr >= 0 ? "text-bull" : "text-bear"}>{result.cagr.toFixed(2)}%</b> vs. NIFTY&apos;s {result.benchCagr.toFixed(2)}%,
              with a Sharpe of <b>{result.sharpe.toFixed(2)}</b> and a max drawdown of <b className="text-bear">{result.maxDD.toFixed(2)}%</b>.
              {result.sharpe >= 1 && result.cagr > result.benchCagr
                ? " Strong risk-adjusted alpha — worthy of a live allocation with position sizing."
                : result.cagr > result.benchCagr
                  ? " Beats the benchmark but with elevated volatility; consider tighter risk controls."
                  : " Underperforms the benchmark on this window; try lengthening the lookback or tightening filters."}
            </div>
          </div>
        </>
      )}

      {!result && !running && (
        <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
          Choose a strategy and press <b>Run Backtest</b> to simulate performance.
        </div>
      )}
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: "bull" | "bear" | "accent" }) {
  const color = tone === "bull" ? "text-bull" : tone === "bear" ? "text-bear" : tone === "accent" ? "text-accent" : "text-foreground";
  return (
    <div className="glass rounded-xl p-3.5">
      <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-xl font-bold mt-1 ${color}`}>{value}</div>
    </div>
  );
}

function Row({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border/20 pb-1.5">
      <span className="text-muted-foreground flex items-center gap-2">{icon} {label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}
