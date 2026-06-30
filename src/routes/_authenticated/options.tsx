import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Activity, Flame, TrendingDown, TrendingUp } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { INDICES, STOCKS } from "@/lib/market-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/options")({
  head: () => ({ meta: [{ title: "Options Pain — Nova Insights" }] }),
  component: OptionsPage,
});

// Deterministic PRNG so chain stays stable per symbol
function prng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff);
}
function seedFromString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = ((h ^ s.charCodeAt(i)) * 16777619) >>> 0;
  return h;
}

type Row = { strike: number; callOI: number; putOI: number; callIV: number; putIV: number };

function buildChain(spot: number, symbol: string): Row[] {
  const r = prng(seedFromString(symbol));
  const step = spot > 20000 ? 100 : spot > 5000 ? 50 : spot > 1000 ? 25 : 10;
  const atm = Math.round(spot / step) * step;
  const rows: Row[] = [];
  for (let i = -10; i <= 10; i++) {
    const strike = atm + i * step;
    const dist = Math.abs(i);
    const base = 50000 + r() * 250000;
    const skew = Math.exp(-(dist * dist) / 18);
    const callOI = Math.round(base * skew * (1 + (i < 0 ? 0.4 : -0.1)) + r() * 30000);
    const putOI = Math.round(base * skew * (1 + (i > 0 ? 0.4 : -0.1)) + r() * 30000);
    const ivBase = 14 + r() * 6;
    const callIV = +(ivBase + Math.abs(i) * 0.55 + (i > 0 ? -0.4 : 0)).toFixed(2);
    const putIV = +(ivBase + Math.abs(i) * 0.55 + (i < 0 ? -0.4 : 0)).toFixed(2);
    rows.push({ strike, callOI, putOI, callIV, putIV });
  }
  return rows;
}

// Max-pain: strike where total option writer payoff is minimized for buyers (i.e. expiry where pain is max for buyers)
function maxPain(rows: Row[]) {
  let best = rows[0].strike, bestVal = Infinity;
  for (const r of rows) {
    let total = 0;
    for (const x of rows) {
      total += Math.max(0, r.strike - x.strike) * x.callOI;
      total += Math.max(0, x.strike - r.strike) * x.putOI;
    }
    if (total < bestVal) { bestVal = total; best = r.strike; }
  }
  return best;
}

const UNIVERSE = [
  ...INDICES.filter((i) => ["NIFTY", "BANKNIFTY", "FINNIFTY"].includes(i.symbol)).map((i) => ({ symbol: i.symbol, name: i.name, spot: i.value })),
  ...STOCKS.slice(0, 10).map((s) => ({ symbol: s.symbol, name: s.name, spot: s.price })),
];

function OptionsPage() {
  const [symbol, setSymbol] = useState("NIFTY");
  const u = UNIVERSE.find((x) => x.symbol === symbol)!;
  const rows = useMemo(() => buildChain(u.spot, symbol), [u.spot, symbol]);
  const pcr = useMemo(() => {
    const tc = rows.reduce((s, r) => s + r.callOI, 0);
    const tp = rows.reduce((s, r) => s + r.putOI, 0);
    return +(tp / tc).toFixed(2);
  }, [rows]);
  const mp = useMemo(() => maxPain(rows), [rows]);
  const supportRes = useMemo(() => {
    const support = [...rows].sort((a, b) => b.putOI - a.putOI)[0];
    const resistance = [...rows].sort((a, b) => b.callOI - a.callOI)[0];
    return { support: support.strike, resistance: resistance.strike };
  }, [rows]);

  const chartData = rows.map((r) => ({ strike: r.strike, Call: -r.callOI, Put: r.putOI }));
  const ivData = rows.map((r) => ({ strike: r.strike, Call: r.callIV, Put: r.putIV }));

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Flame className="size-7 text-primary" /> Options Pain
          </h1>
          <p className="text-sm text-muted-foreground mt-1">F&O open-interest heatmap, max-pain, PCR, and IV skew (weekly expiry, simulated).</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {UNIVERSE.map((x) => (
            <Button key={x.symbol} variant={symbol === x.symbol ? "default" : "outline"} size="sm"
              onClick={() => setSymbol(x.symbol)}
              className={symbol === x.symbol ? "bg-primary text-primary-foreground" : "bg-card/40 border-border/60"}>
              {x.symbol}
            </Button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Kpi label="Spot" value={u.spot.toLocaleString("en-IN", { maximumFractionDigits: 2 })} />
        <Kpi label="Max Pain" value={mp.toLocaleString("en-IN")} accent />
        <Kpi label="PCR (OI)" value={pcr.toString()} hint={pcr > 1 ? "Bullish bias" : "Bearish bias"} good={pcr > 1} />
        <Kpi label="Strong Support" value={supportRes.support.toLocaleString("en-IN")} good />
        <Kpi label="Strong Resistance" value={supportRes.resistance.toLocaleString("en-IN")} bad />
      </div>

      {/* OI Heatmap */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2"><Activity className="size-4 text-primary" /> Open Interest by Strike</h2>
          <div className="text-xs text-muted-foreground">Calls (left, red) · Puts (right, green) · ATM dashed</div>
        </div>
        <div className="h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" tickFormatter={(v) => Math.abs(v / 1000).toFixed(0) + "k"} stroke="#64748b" fontSize={11} />
              <YAxis type="category" dataKey="strike" stroke="#64748b" fontSize={11} width={70} />
              <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }}
                formatter={(v: number) => Math.abs(v).toLocaleString("en-IN")} />
              <ReferenceLine y={mp} stroke="hsl(var(--accent))" strokeDasharray="4 4" label={{ value: "Max Pain", fill: "hsl(var(--accent))", fontSize: 10 }} />
              <Bar dataKey="Call" fill="hsl(var(--bear))" radius={[4, 0, 0, 4]} />
              <Bar dataKey="Put" fill="hsl(var(--bull))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* IV Skew */}
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-5">
        <div className="glass rounded-2xl p-5">
          <h2 className="font-display text-lg font-semibold mb-2">IV Skew (Volatility Smile)</h2>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ivData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="strike" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => v + "%"} domain={["dataMin - 1", "dataMax + 1"]} />
                <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }} />
                <Legend />
                <Line type="monotone" dataKey="Call" stroke="hsl(var(--bear))" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Put" stroke="hsl(var(--bull))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI takeaway */}
        <div className="glass rounded-2xl p-5">
          <h2 className="font-display text-lg font-semibold mb-3">AI Read</h2>
          <ul className="space-y-2.5 text-sm">
            <li className="flex gap-2"><Badge variant="outline" className="border-primary/40 text-primary">PCR</Badge>
              <span>{pcr > 1.2 ? "Heavy put writing — bullish bias for the week." : pcr < 0.8 ? "Heavy call writing — bearish bias." : "Balanced positioning — range-bound expected."}</span></li>
            <li className="flex gap-2"><Badge variant="outline" className="border-accent/40 text-accent">Max Pain</Badge>
              <span>Expiry magnet at <b>{mp.toLocaleString("en-IN")}</b> ({(((mp - u.spot) / u.spot) * 100).toFixed(2)}% from spot).</span></li>
            <li className="flex gap-2"><Badge variant="outline" className="border-bull/40 text-bull">Support</Badge>
              <span>Highest put OI build at <b>{supportRes.support.toLocaleString("en-IN")}</b>.</span></li>
            <li className="flex gap-2"><Badge variant="outline" className="border-bear/40 text-bear">Resistance</Badge>
              <span>Highest call OI build at <b>{supportRes.resistance.toLocaleString("en-IN")}</b>.</span></li>
          </ul>
        </div>
      </div>

      {/* Chain table */}
      <div className="glass rounded-2xl p-5 overflow-x-auto">
        <h2 className="font-display text-lg font-semibold mb-3">Option Chain</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/40 text-xs uppercase tracking-wider text-muted-foreground">
              <th className="py-2 text-right">Call OI</th>
              <th className="py-2 text-right">Call IV</th>
              <th className="py-2 text-center">Strike</th>
              <th className="py-2 text-right">Put IV</th>
              <th className="py-2 text-right">Put OI</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const atm = Math.abs(r.strike - u.spot) < (u.spot > 20000 ? 100 : 50);
              return (
                <tr key={r.strike} className={`border-b border-border/20 ${atm ? "bg-primary/5" : ""} hover:bg-card/40`}>
                  <td className="py-2 pr-4 text-right font-mono text-bear/90">{r.callOI.toLocaleString("en-IN")}</td>
                  <td className="py-2 pr-4 text-right font-mono text-muted-foreground">{r.callIV}%</td>
                  <td className={`py-2 text-center font-mono font-bold ${atm ? "text-primary" : ""}`}>{r.strike.toLocaleString("en-IN")}</td>
                  <td className="py-2 pl-4 text-right font-mono text-muted-foreground">{r.putIV}%</td>
                  <td className="py-2 pl-4 text-right font-mono text-bull/90">{r.putOI.toLocaleString("en-IN")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint, accent, good, bad }: { label: string; value: string; hint?: string; accent?: boolean; good?: boolean; bad?: boolean }) {
  const color = accent ? "text-accent" : good ? "text-bull" : bad ? "text-bear" : "text-foreground";
  return (
    <div className="glass rounded-xl p-3.5">
      <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-xl font-bold mt-1 ${color}`}>{value}</div>
      {hint && <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
        {good ? <TrendingUp className="size-3 text-bull" /> : <TrendingDown className="size-3 text-bear" />} {hint}
      </div>}
    </div>
  );
}
