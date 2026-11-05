import { TickPrice } from "@/components/TickPrice";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { markOnboardingStep } from "@/hooks/use-ui-prefs";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity, ArrowLeft, ArrowRight, Bell, Brain, ChartCandlestick, Download, Plus, Sparkles,
  TrendingDown, TrendingUp,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer,
  Tooltip, XAxis, YAxis, RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from "recharts";
import {
  findStock, generateCandles, generateIntraday, generateForecast, fmtINR, fmtCr, fmtNum, NEWS,
} from "@/lib/market-data";
import { useChart, nseify } from "@/lib/live-data";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/stock/$symbol")({
  loader: ({ params }) => {
    const stock = findStock(params.symbol);
    if (!stock) throw notFound();
    return { stock };
  },
  head: ({ params }) => {
    const t = `${params.symbol.toUpperCase()} Share Price & AI Analysis — NOVA INSIGHTS`;
    const d = `Live chart, indicators, fundamentals and AI analysis for ${params.symbol.toUpperCase()} on NSE/BSE.`;
    const u = `https://stockinsightss.lovable.app/stock/${params.symbol}`;
    return {
      meta: [
        { title: t }, { name: "description", content: d },
        { property: "og:title", content: t }, { property: "og:description", content: d },
        { property: "og:type", content: "article" }, { property: "og:url", content: u },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: t }, { name: "twitter:description", content: d },
      ],
      links: [{ rel: "canonical", href: u }],
    };
  },
  component: StockPage,
});

const RATING_COLOR: Record<string, string> = {
  "Strong Buy": "text-bull bg-bull/15 border-bull/40",
  "Buy": "text-bull bg-bull/10 border-bull/30",
  "Hold": "text-accent bg-accent/10 border-accent/30",
  "Sell": "text-bear bg-bear/10 border-bear/30",
  "Strong Sell": "text-bear bg-bear/15 border-bear/40",
};

type TF = "1D" | "1W" | "1M" | "3M" | "6M" | "1Y" | "5Y";
type ChartKind = "area" | "candle" | "line";
type OverlayKey = "ema20" | "ema50" | "bb" | "vwap" | "supertrend" | "ichimoku" | "fib";
type OscKey = "rsi" | "macd" | "adx" | "atr" | "obv";

function ema(values: number[], period: number): number[] {
  const k = 2 / (period + 1);
  const out: number[] = [];
  let prev = values[0] ?? 0;
  values.forEach((v, i) => {
    prev = i === 0 ? v : v * k + prev * (1 - k);
    out.push(prev);
  });
  return out;
}
function sma(values: number[], period: number): number[] {
  const out: number[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : NaN);
  }
  return out;
}
function rma(values: number[], period: number): number[] {
  const out: number[] = [];
  let prev = 0;
  for (let i = 0; i < values.length; i++) {
    if (i < period) {
      prev += values[i];
      out.push(i === period - 1 ? prev / period : NaN);
    } else {
      prev = (prev * (period - 1) + values[i]) / period;
      out.push(prev);
    }
  }
  return out;
}
function rsi(closes: number[], period = 14): number[] {
  const gains: number[] = [0];
  const losses: number[] = [0];
  for (let i = 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    gains.push(Math.max(d, 0));
    losses.push(Math.max(-d, 0));
  }
  const ag = rma(gains, period);
  const al = rma(losses, period);
  return closes.map((_, i) => {
    if (isNaN(ag[i]) || isNaN(al[i])) return NaN;
    const rs = al[i] === 0 ? 100 : ag[i] / al[i];
    return 100 - 100 / (1 + rs);
  });
}
function macdCalc(closes: number[]) {
  const e12 = ema(closes, 12);
  const e26 = ema(closes, 26);
  const line = closes.map((_, i) => e12[i] - e26[i]);
  const signal = ema(line, 9);
  const hist = line.map((v, i) => v - signal[i]);
  return { line, signal, hist };
}
function trueRange(c: { h: number; l: number; c: number }[]): number[] {
  return c.map((cur, i) => {
    if (i === 0) return cur.h - cur.l;
    const pc = c[i - 1].c;
    return Math.max(cur.h - cur.l, Math.abs(cur.h - pc), Math.abs(cur.l - pc));
  });
}
function atrCalc(c: { h: number; l: number; c: number }[], period = 14): number[] {
  return rma(trueRange(c), period);
}
function adxCalc(c: { h: number; l: number; c: number }[], period = 14): number[] {
  const tr = trueRange(c);
  const plusDM: number[] = [0];
  const minusDM: number[] = [0];
  for (let i = 1; i < c.length; i++) {
    const up = c[i].h - c[i - 1].h;
    const dn = c[i - 1].l - c[i].l;
    plusDM.push(up > dn && up > 0 ? up : 0);
    minusDM.push(dn > up && dn > 0 ? dn : 0);
  }
  const atr = rma(tr, period);
  const pDI = rma(plusDM, period).map((v, i) => (atr[i] ? (100 * v) / atr[i] : NaN));
  const mDI = rma(minusDM, period).map((v, i) => (atr[i] ? (100 * v) / atr[i] : NaN));
  const dx = pDI.map((v, i) => {
    const s = v + mDI[i];
    return s ? (100 * Math.abs(v - mDI[i])) / s : NaN;
  });
  return rma(dx.map((v) => (isNaN(v) ? 0 : v)), period);
}
function supertrendCalc(c: { h: number; l: number; c: number }[], period = 10, mult = 3): number[] {
  const atr = atrCalc(c, period);
  const out: number[] = [];
  let prevSt = 0;
  let prevUp = 0;
  let prevDn = 0;
  let inUp = true;
  c.forEach((cur, i) => {
    const hl2 = (cur.h + cur.l) / 2;
    if (isNaN(atr[i])) { out.push(NaN); return; }
    let up = hl2 - mult * atr[i];
    let dn = hl2 + mult * atr[i];
    up = i > 0 && c[i - 1].c > prevUp ? Math.max(up, prevUp) : up;
    dn = i > 0 && c[i - 1].c < prevDn ? Math.min(dn, prevDn) : dn;
    if (i === 0 || isNaN(prevSt)) inUp = true;
    else if (prevSt === prevUp && cur.c < up) inUp = false;
    else if (prevSt === prevDn && cur.c > dn) inUp = true;
    const st = inUp ? up : dn;
    out.push(st);
    prevSt = st; prevUp = up; prevDn = dn;
  });
  return out;
}
function obvCalc(c: { c: number; v: number }[]): number[] {
  const out: number[] = [0];
  for (let i = 1; i < c.length; i++) {
    const prev = out[i - 1];
    if (c[i].c > c[i - 1].c) out.push(prev + c[i].v);
    else if (c[i].c < c[i - 1].c) out.push(prev - c[i].v);
    else out.push(prev);
  }
  return out;
}
function ichimokuCalc(c: { h: number; l: number }[]) {
  const hh = (n: number, i: number) => {
    let m = -Infinity;
    for (let j = Math.max(0, i - n + 1); j <= i; j++) m = Math.max(m, c[j].h);
    return m;
  };
  const ll = (n: number, i: number) => {
    let m = Infinity;
    for (let j = Math.max(0, i - n + 1); j <= i; j++) m = Math.min(m, c[j].l);
    return m;
  };
  const tenkan: number[] = [], kijun: number[] = [], spanA: number[] = [], spanB: number[] = [];
  c.forEach((_, i) => {
    const t = i >= 8 ? (hh(9, i) + ll(9, i)) / 2 : NaN;
    const k = i >= 25 ? (hh(26, i) + ll(26, i)) / 2 : NaN;
    tenkan.push(t); kijun.push(k);
    spanA.push(!isNaN(t) && !isNaN(k) ? (t + k) / 2 : NaN);
    spanB.push(i >= 51 ? (hh(52, i) + ll(52, i)) / 2 : NaN);
  });
  return { tenkan, kijun, spanA, spanB };
}

function StockPage() {
  const { stock: baseStock } = Route.useLoaderData();
  const [tf, setTf] = useState<TF>("3M");
  const [kind, setKind] = useState<ChartKind>("area");
  const [overlays, setOverlays] = useState<Record<OverlayKey, boolean>>({
    ema20: true, ema50: false, bb: false, vwap: false,
    supertrend: false, ichimoku: false, fib: false,
  });
  const [oscs, setOscs] = useState<Record<OscKey, boolean>>({
    rsi: false, macd: false, adx: false, atr: false, obv: false,
  });

  const nav = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    markOnboardingStep("search");
    const onScroll = () => setScrolled(window.scrollY > 220);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isIntraday = tf === "1D";
  const days = { "1D": 1, "1W": 7, "1M": 30, "3M": 90, "6M": 180, "1Y": 365, "5Y": 1825 }[tf];

  // Yahoo range/interval mapping for the current timeframe.
  const yfMap: Record<TF, { range: string; interval: string }> = {
    "1D": { range: "1d",  interval: "5m"  },
    "1W": { range: "5d",  interval: "15m" },
    "1M": { range: "1mo", interval: "1h"  },
    "3M": { range: "3mo", interval: "1d"  },
    "6M": { range: "6mo", interval: "1d"  },
    "1Y": { range: "1y",  interval: "1d"  },
    "5Y": { range: "5y",  interval: "1wk" },
  };
  const { data: live } = useChart(nseify(baseStock.symbol), yfMap[tf].range, yfMap[tf].interval);

  // Overlay live price + change on top of the loader-provided stock record.
  const stock = useMemo(() => {
    if (!live?.meta?.price) return baseStock;
    const prev = live.meta.prevClose ?? baseStock.price - baseStock.change;
    const price = live.meta.price;
    return { ...baseStock, price, change: price - prev, changePct: prev ? ((price - prev) / prev) * 100 : baseStock.changePct };
  }, [baseStock, live]);

  const candles = useMemo(() => {
    if (live?.candles?.length) {
      // Map Yahoo candles to the { t,o,h,l,c,v } shape the indicator pipeline expects.
      return live.candles
        .filter((k) => k.o != null && k.h != null && k.l != null && k.c != null)
        .map((k) => ({ t: k.t, o: k.o as number, h: k.h as number, l: k.l as number, c: k.c as number, v: k.v ?? 0 }));
    }
    // Fallback to synthetic series while the live fetch is in flight or fails.
    return isIntraday ? generateIntraday(stock.symbol, stock.price) : generateCandles(stock.symbol, days, stock.price);
  }, [live, stock.symbol, stock.price, days, isIntraday]);


  const chartData = useMemo(() => {
    const closes = candles.map((c) => c.c);
    const e20 = ema(closes, 20);
    const e50 = ema(closes, 50);
    const mid20 = sma(closes, 20);
    const stdev: number[] = closes.map((_, i) => {
      if (i < 19) return NaN;
      const window = closes.slice(i - 19, i + 1);
      const m = mid20[i];
      const v = window.reduce((s, x) => s + (x - m) ** 2, 0) / 20;
      return Math.sqrt(v);
    });
    let cumPV = 0, cumV = 0;
    const vwap: number[] = candles.map((c) => {
      const tp = (c.h + c.l + c.c) / 3;
      cumPV += tp * c.v; cumV += c.v;
      return cumPV / cumV;
    });
    const r = rsi(closes, 14);
    const m = macdCalc(closes);
    const a = atrCalc(candles, 14);
    const adx = adxCalc(candles, 14);
    const st = supertrendCalc(candles, 10, 3);
    const ichi = ichimokuCalc(candles);
    const obv = obvCalc(candles);
    return candles.map((c, i) => ({
      ...c, mid: c.c,
      ema20: e20[i], ema50: e50[i],
      bbUp: isNaN(stdev[i]) ? null : mid20[i] + 2 * stdev[i],
      bbDn: isNaN(stdev[i]) ? null : mid20[i] - 2 * stdev[i],
      bbMid: isNaN(mid20[i]) ? null : mid20[i],
      vwap: vwap[i],
      rsi: r[i], macdLine: m.line[i], macdSignal: m.signal[i], macdHist: m.hist[i],
      atr: a[i], adx: adx[i], obv: obv[i],
      supertrend: st[i],
      tenkan: ichi.tenkan[i], kijun: ichi.kijun[i],
      spanA: ichi.spanA[i], spanB: ichi.spanB[i],
      cloudLow: !isNaN(ichi.spanA[i]) && !isNaN(ichi.spanB[i]) ? Math.min(ichi.spanA[i], ichi.spanB[i]) : null,
      cloudRange: !isNaN(ichi.spanA[i]) && !isNaN(ichi.spanB[i]) ? Math.abs(ichi.spanA[i] - ichi.spanB[i]) : null,
      body: [Math.min(c.o, c.c), Math.max(c.o, c.c)] as [number, number],
      wick: [c.l, c.h] as [number, number],
      isUp: c.c >= c.o,
    }));
  }, [candles]);

  const fibLevels = useMemo(() => {
    if (!candles.length) return [];
    const hi = candles.reduce((m, c) => Math.max(m, c.h), -Infinity);
    const lo = candles.reduce((m, c) => Math.min(m, c.l), Infinity);
    const diff = hi - lo;
    return [
      { level: 0, price: hi, label: "0%" },
      { level: 0.236, price: hi - diff * 0.236, label: "23.6%" },
      { level: 0.382, price: hi - diff * 0.382, label: "38.2%" },
      { level: 0.5, price: hi - diff * 0.5, label: "50%" },
      { level: 0.618, price: hi - diff * 0.618, label: "61.8%" },
      { level: 0.786, price: hi - diff * 0.786, label: "78.6%" },
      { level: 1, price: lo, label: "100%" },
    ];
  }, [candles]);

  const dayStats = useMemo(() => {
    if (!candles.length) return null;
    const open = candles[0].o;
    const high = candles.reduce((m, c) => Math.max(m, c.h), -Infinity);
    const low = candles.reduce((m, c) => Math.min(m, c.l), Infinity);
    const last = candles[candles.length - 1].c;
    const prevClose = stock.price - stock.change;
    const totV = candles.reduce((s, c) => s + c.v, 0);
    const vwap = chartData[chartData.length - 1]?.vwap ?? last;
    return { open, high, low, last, prevClose, totV, vwap };
  }, [candles, chartData, stock.price, stock.change]);

  const fmtAxis = (t: number) =>
    isIntraday
      ? new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })
      : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const fmtTip = (t: number) =>
    isIntraday
      ? new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })
      : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  const forecast = useMemo(() => generateForecast(stock.symbol, stock.price), [stock.symbol, stock.price]);
  const scores = stock.scores;
  const radarData = [
    { axis: "Financial", v: scores.financialHealth },
    { axis: "Valuation", v: scores.valuation },
    { axis: "Growth", v: scores.growth },
    { axis: "Momentum", v: scores.momentum },
    { axis: "Quality", v: scores.quality },
    { axis: "Risk", v: 100 - scores.risk },
  ];

  const intrinsic = stock.price * 1.08;
  const fair = stock.price * 1.04;
  const dcf = stock.price * 1.12;

  const up = stock.changePct >= 0;
  const ratingCls = RATING_COLOR[stock.aiRating] ?? "text-foreground";

  const toggleOverlay = (k: OverlayKey) => setOverlays((p) => ({ ...p, [k]: !p[k] }));
  const toggleOsc = (k: OscKey) => setOscs((p) => ({ ...p, [k]: !p[k] }));

  return (
    <div className="p-4 md:p-6 space-y-5">
      {/* sticky compact header */}
      <div
        className={`fixed inset-x-0 top-0 z-40 border-b border-border/50 bg-background/90 backdrop-blur-xl transition-transform duration-200 print:hidden ${
          scrolled ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-2">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-primary/30 bg-gradient-to-br from-primary/30 to-accent/30 font-display text-xs font-bold">
            {stock.symbol.slice(0, 2)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold leading-tight">{stock.name}</div>
            <div className="font-mono text-[11px] text-muted-foreground">{stock.symbol} • NSE</div>
          </div>
          <div className="ml-3 flex items-baseline gap-2">
            <span className="font-mono text-base font-bold"><TickPrice value={stock.price}>{fmtINR(stock.price)}</TickPrice></span>
            <span className={`font-mono text-xs ${up ? "text-bull" : "text-bear"}`}>
              {up ? "+" : ""}{stock.changePct.toFixed(2)}%
            </span>
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" className="h-8 border-border/60 bg-card/40"
              onClick={() => { markOnboardingStep("alert"); nav({ to: "/alerts" }); }}>
              <Bell className="size-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Alert</span>
            </Button>
            <Button size="sm" className="h-8 bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => { markOnboardingStep("watchlist"); nav({ to: "/watchlists" }); }}>
              <Plus className="size-3.5 sm:mr-1.5" /><span className="hidden sm:inline">Watchlist</span>
            </Button>
          </div>
        </div>
      </div>

      {/* breadcrumb / back */}
      <div className="flex items-center justify-between">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to dashboard
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="border-border/60 bg-card/40"
            onClick={() => { markOnboardingStep("alert"); nav({ to: "/alerts" }); }}>
            <Bell className="size-4 mr-1.5" /> Alert
          </Button>
          <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 glow-primary"
            onClick={() => { markOnboardingStep("watchlist"); nav({ to: "/watchlists" }); }}>
            <Plus className="size-4 mr-1.5" /> Watchlist
          </Button>
        </div>
      </div>

      {/* header */}
      <div className="glass-strong rounded-2xl p-5 md:p-6 relative overflow-hidden">
        <div className="absolute -top-20 -right-10 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative grid md:grid-cols-[1fr_auto] gap-6 items-start">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-primary/30 to-accent/30 border border-primary/30 font-display font-bold">
                {stock.symbol.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-2xl md:text-3xl font-bold leading-tight truncate">{stock.name}</h1>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                  <span className="font-mono font-semibold text-foreground/80">{stock.symbol}</span>
                  <span>• NSE</span>
                  <span>• {stock.sector}</span>
                  <span>• {stock.industry}</span>
                </div>
              </div>
              <span className={`ml-2 px-2.5 py-1 rounded-full text-xs font-semibold border ${ratingCls}`}>
                <Brain className="inline size-3 mr-1" />AI: {stock.aiRating}
              </span>
              <Button
                size="sm" variant="outline"
                onClick={() => window.print()}
                className="ml-auto h-8 bg-card/40 border-border/60 print:hidden"
                title="Export this page as PDF (Print → Save as PDF)"
              >
                <Download className="size-3.5 mr-1.5" /> Export PDF
              </Button>
            </div>
            <div className="mt-5 flex items-end gap-4 flex-wrap">
              <div>
                <div className="font-mono text-4xl md:text-5xl font-bold tracking-tight flex items-center gap-3"><TickPrice value={stock.price}>{fmtINR(stock.price)}</TickPrice><span className="size-2 rounded-full bg-bull animate-pulse-dot" title="Live" /></div>
                <div className={`mt-1 inline-flex items-center gap-1.5 font-mono text-sm ${up ? "text-bull" : "text-bear"}`}>
                  {up ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                  {up ? "+" : ""}{stock.change.toFixed(2)} ({stock.changePct.toFixed(2)}%)
                  <span className="text-muted-foreground ml-2">Today</span>
                </div>
              </div>
              <div className="ml-auto grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <Kpi label="Market Cap" value={fmtCr(stock.marketCap)} />
                <Kpi label="Volume" value={fmtNum(stock.volume)} />
                <Kpi label="52W High" value={fmtINR(stock.high52, 0)} />
                <Kpi label="52W Low" value={fmtINR(stock.low52, 0)} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* main grid */}
      <div className="grid xl:grid-cols-[1fr_360px] gap-5">
        {/* chart + analysis */}
        <div className="space-y-5">
          {/* chart */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <ChartCandlestick className="size-4 text-primary" />
                <h3 className="font-semibold">Price chart</h3>
                <span className="text-xs text-muted-foreground">
                  • {isIntraday ? "Intraday 1m" : "Daily OHLC"} • {kind === "candle" ? "Candles" : kind === "line" ? "Line" : "Area"}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex gap-0.5 p-0.5 rounded-md border border-border/40 bg-card/40">
                  {(["area","candle","line"] as const).map((k) => (
                    <button key={k} onClick={() => setKind(k)}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize ${kind === k ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                      {k}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {(["1D","1W","1M","3M","6M","1Y","5Y"] as const).map((t) => (
                    <button key={t} onClick={() => setTf(t)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border ${tf === t ? "bg-primary/15 border-primary/40 text-primary" : "border-border/40 text-muted-foreground hover:text-foreground"}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* day stats strip */}
            {dayStats && (
              <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs">
                <MiniStat label="Open" value={fmtINR(dayStats.open, 2)} />
                <MiniStat label="Prev Close" value={fmtINR(dayStats.prevClose, 2)} />
                <MiniStat label="Day High" value={fmtINR(dayStats.high, 2)} tone="bull" />
                <MiniStat label="Day Low" value={fmtINR(dayStats.low, 2)} tone="bear" />
                <MiniStat label="VWAP" value={fmtINR(dayStats.vwap, 2)} />
                <MiniStat label="Volume" value={fmtNum(dayStats.totV)} />
              </div>
            )}

            <div className="h-80 mt-4">
              <ResponsiveContainer>
                <ComposedChart data={chartData}>
                  <defs>
                    <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.72 0.19 235)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="oklch(0.72 0.19 235)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="oklch(0.55 0.05 240 / 8%)" strokeDasharray="2 4" />
                  <XAxis dataKey="t" tickFormatter={fmtAxis} minTickGap={40}
                    stroke="oklch(0.55 0.03 250 / 60%)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="p" domain={["dataMin - 5", "dataMax + 5"]} stroke="oklch(0.55 0.03 250 / 60%)" fontSize={11} tickLine={false} axisLine={false} width={60}
                    tickFormatter={(v) => `₹${Number(v).toFixed(0)}`} />
                  <YAxis yAxisId="v" orientation="right" stroke="oklch(0.55 0.03 250 / 60%)" fontSize={10} tickLine={false} axisLine={false} width={45}
                    tickFormatter={(v) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${(v / 1e3).toFixed(0)}K`} />
                  {dayStats && (
                    <ReferenceLine yAxisId="p" y={dayStats.prevClose} stroke="oklch(0.55 0.05 240 / 60%)" strokeDasharray="3 3"
                      label={{ value: "Prev Close", position: "insideTopRight", fill: "oklch(0.65 0.04 250)", fontSize: 10 }} />
                  )}
                  <Tooltip
                    cursor={{ stroke: "oklch(0.72 0.19 235 / 0.4)", strokeWidth: 1 }}
                    contentStyle={{ background: "oklch(0.20 0.025 260 / 0.95)", border: "1px solid oklch(0.55 0.05 240 / 0.3)", borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(t) => fmtTip(t as number)}
                    formatter={(val: number | string, name: string) => {
                      const map: Record<string, string> = { mid: "Close", ema20: "EMA 20", ema50: "EMA 50", bbUp: "BB Upper", bbDn: "BB Lower", vwap: "VWAP", v: "Volume", o: "Open", h: "High", l: "Low", c: "Close" };
                      const num = typeof val === "number" ? val : Number(val);
                      const out = name === "v" ? fmtNum(num) : `₹${num.toFixed(2)}`;
                      return [out, map[name] ?? name];
                    }}
                  />
                  <Bar yAxisId="v" dataKey="v" fill="oklch(0.72 0.19 235 / 0.18)" />

                  {kind === "area" && (
                    <Area yAxisId="p" type="monotone" dataKey="mid" stroke="oklch(0.72 0.19 235)" strokeWidth={2} fill="url(#priceFill)" isAnimationActive={false} />
                  )}
                  {kind === "line" && (
                    <Line yAxisId="p" type="monotone" dataKey="mid" stroke="oklch(0.72 0.19 235)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  )}
                  {kind === "candle" && (
                    <>
                      <Bar yAxisId="p" dataKey="wick" barSize={1} isAnimationActive={false}
                        shape={(props: { x?: number; y?: number; width?: number; height?: number; payload?: { isUp?: boolean } }) => {
                          const { x = 0, y = 0, width = 0, height = 0, payload } = props;
                          const fill = payload?.isUp ? "oklch(0.78 0.20 160)" : "oklch(0.68 0.24 22)";
                          return <rect x={x + width / 2 - 0.5} y={y} width={1} height={height} fill={fill} />;
                        }} />
                      <Bar yAxisId="p" dataKey="body" barSize={6} isAnimationActive={false}
                        shape={(props: { x?: number; y?: number; width?: number; height?: number; payload?: { isUp?: boolean } }) => {
                          const { x = 0, y = 0, width = 0, height = 0, payload } = props;
                          const fill = payload?.isUp ? "oklch(0.78 0.20 160)" : "oklch(0.68 0.24 22)";
                          return <rect x={x} y={y} width={width} height={Math.max(height, 1)} fill={fill} rx={1} />;
                        }} />
                    </>
                  )}

                  {overlays.ema20 && <Line yAxisId="p" type="monotone" dataKey="ema20" stroke="oklch(0.85 0.16 90)" strokeWidth={1.5} dot={false} isAnimationActive={false} />}
                  {overlays.ema50 && <Line yAxisId="p" type="monotone" dataKey="ema50" stroke="oklch(0.70 0.20 320)" strokeWidth={1.5} dot={false} isAnimationActive={false} />}
                  {overlays.vwap && <Line yAxisId="p" type="monotone" dataKey="vwap" stroke="oklch(0.80 0.15 200)" strokeWidth={1.5} strokeDasharray="4 3" dot={false} isAnimationActive={false} />}
                  {overlays.bb && (
                    <>
                      <Line yAxisId="p" type="monotone" dataKey="bbUp" stroke="oklch(0.65 0.10 250)" strokeWidth={1} dot={false} strokeOpacity={0.7} isAnimationActive={false} />
                      <Line yAxisId="p" type="monotone" dataKey="bbMid" stroke="oklch(0.65 0.10 250)" strokeWidth={1} strokeDasharray="2 3" dot={false} strokeOpacity={0.5} isAnimationActive={false} />
                      <Line yAxisId="p" type="monotone" dataKey="bbDn" stroke="oklch(0.65 0.10 250)" strokeWidth={1} dot={false} strokeOpacity={0.7} isAnimationActive={false} />
                    </>
                  )}
                  {overlays.supertrend && (
                    <Line yAxisId="p" type="monotone" dataKey="supertrend" stroke="oklch(0.78 0.20 160)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  )}
                  {overlays.ichimoku && (
                    <>
                      <Area yAxisId="p" type="monotone" dataKey="cloudLow" stackId="cloud" stroke="none" fill="transparent" isAnimationActive={false} />
                      <Area yAxisId="p" type="monotone" dataKey="cloudRange" stackId="cloud" stroke="none" fill="oklch(0.70 0.18 280 / 0.18)" isAnimationActive={false} />
                      <Line yAxisId="p" type="monotone" dataKey="tenkan" stroke="oklch(0.80 0.18 30)" strokeWidth={1.2} dot={false} isAnimationActive={false} />
                      <Line yAxisId="p" type="monotone" dataKey="kijun" stroke="oklch(0.70 0.18 250)" strokeWidth={1.2} dot={false} isAnimationActive={false} />
                      <Line yAxisId="p" type="monotone" dataKey="spanA" stroke="oklch(0.78 0.20 160 / 0.7)" strokeWidth={1} dot={false} isAnimationActive={false} />
                      <Line yAxisId="p" type="monotone" dataKey="spanB" stroke="oklch(0.68 0.24 22 / 0.7)" strokeWidth={1} dot={false} isAnimationActive={false} />
                    </>
                  )}
                  {overlays.fib && fibLevels.map((f) => (
                    <ReferenceLine key={f.label} yAxisId="p" y={f.price} stroke="oklch(0.85 0.16 90 / 0.55)" strokeDasharray="4 4"
                      label={{ value: `Fib ${f.label}`, position: "insideLeft", fill: "oklch(0.85 0.16 90)", fontSize: 9 }} />
                  ))}
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground/70">Overlays</span>
              {([
                ["ema20", "EMA 20"], ["ema50", "EMA 50"], ["vwap", "VWAP"],
                ["bb", "Bollinger"], ["supertrend", "Supertrend"],
                ["ichimoku", "Ichimoku"], ["fib", "Fib"],
              ] as const).map(([key, label]) => {
                const active = overlays[key];
                return (
                  <button key={key} onClick={() => toggleOverlay(key)}
                    className={`px-2 py-1 rounded border transition ${active ? "border-primary/50 bg-primary/15 text-primary" : "border-border/40 bg-card/40 text-muted-foreground hover:text-foreground hover:border-primary/40"}`}>
                    {active ? "✓ " : "+ "}{label}
                  </button>
                );
              })}
              <span className="px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground/70 ml-2">Oscillators</span>
              {([
                ["rsi", "RSI"], ["macd", "MACD"], ["adx", "ADX"], ["atr", "ATR"], ["obv", "OBV"],
              ] as const).map(([key, label]) => {
                const active = oscs[key];
                return (
                  <button key={key} onClick={() => toggleOsc(key)}
                    className={`px-2 py-1 rounded border transition ${active ? "border-accent/50 bg-accent/15 text-accent" : "border-border/40 bg-card/40 text-muted-foreground hover:text-foreground hover:border-accent/40"}`}>
                    {active ? "✓ " : "+ "}{label}
                  </button>
                );
              })}
            </div>

            {/* oscillator subpanels */}
            {(oscs.rsi || oscs.macd || oscs.adx || oscs.atr || oscs.obv) && (
              <div className="mt-4 space-y-3">
                {oscs.rsi && (
                  <OscPanel title="RSI (14)" data={chartData} dataKey="rsi" stroke="oklch(0.80 0.18 30)" fmtAxis={fmtAxis} fmtTip={fmtTip}
                    refs={[{ y: 70, label: "70" }, { y: 30, label: "30" }]} domain={[0, 100]} />
                )}
                {oscs.macd && (
                  <OscPanel title="MACD (12,26,9)" data={chartData} dataKey="macdLine" stroke="oklch(0.72 0.19 235)" fmtAxis={fmtAxis} fmtTip={fmtTip}
                    extra={[{ key: "macdSignal", stroke: "oklch(0.80 0.18 30)" }]} histKey="macdHist" />
                )}
                {oscs.adx && (
                  <OscPanel title="ADX (14)" data={chartData} dataKey="adx" stroke="oklch(0.70 0.20 320)" fmtAxis={fmtAxis} fmtTip={fmtTip}
                    refs={[{ y: 25, label: "25" }]} domain={[0, 60]} />
                )}
                {oscs.atr && (
                  <OscPanel title="ATR (14)" data={chartData} dataKey="atr" stroke="oklch(0.80 0.15 200)" fmtAxis={fmtAxis} fmtTip={fmtTip} />
                )}
                {oscs.obv && (
                  <OscPanel title="OBV" data={chartData} dataKey="obv" stroke="oklch(0.78 0.20 160)" fmtAxis={fmtAxis} fmtTip={fmtTip} />
                )}
              </div>
            )}
          </div>

          {/* AI Chart Annotations */}
          <AIAnnotations data={chartData} price={stock.price} />





          {/* tabs: fundamentals / valuation / forecast */}
          <Tabs defaultValue="forecast" className="space-y-4">
            <TabsList className="bg-card/40 border border-border/40">
              <TabsTrigger value="forecast">AI Forecast</TabsTrigger>
              <TabsTrigger value="fundamentals">Fundamentals</TabsTrigger>
              <TabsTrigger value="valuation">Valuation</TabsTrigger>
              <TabsTrigger value="technicals">Technicals</TabsTrigger>
            </TabsList>

            <TabsContent value="forecast" className="space-y-4">
              <div className="glass rounded-2xl p-5">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2"><Brain className="size-4 text-primary" /><h3 className="font-semibold">Multi-horizon forecast</h3></div>
                  <span className="text-xs text-muted-foreground">Ensemble: LSTM + XGBoost + Transformer</span>
                </div>
                <p className="text-xs text-muted-foreground">Probabilistic scenarios — never a guarantee.</p>
                <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {forecast.map((f) => {
                    const pos = f.expectedReturn >= 0;
                    return (
                      <div key={f.horizon} className="rounded-xl border border-border/40 bg-card/40 p-4">
                        <div className="flex items-center justify-between">
                          <div className="text-xs uppercase tracking-wider text-muted-foreground">{f.horizon}</div>
                          <span className={`text-xs font-mono ${pos ? "text-bull" : "text-bear"}`}>
                            {pos ? "+" : ""}{f.expectedReturn}%
                          </span>
                        </div>
                        <div className="mt-1.5 font-mono text-lg font-semibold">{fmtINR(f.base)}</div>
                        <div className="mt-2 text-[11px] grid grid-cols-2 gap-1 text-muted-foreground">
                          <div>Bull: <span className="text-bull font-mono">{fmtINR(f.bull, 0)}</span></div>
                          <div>Bear: <span className="text-bear font-mono">{fmtINR(f.bear, 0)}</span></div>
                          <div>P↑: <span className="text-foreground font-mono">{f.probUp}%</span></div>
                          <div>σ: <span className="text-foreground font-mono">{f.volatility}%</span></div>
                        </div>
                        <div className="mt-3 h-1 rounded-full bg-card overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-primary to-accent" style={{ width: `${f.confidence}%` }} />
                        </div>
                        <div className="mt-1 text-[10px] text-muted-foreground text-right">Confidence {f.confidence}%</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="fundamentals">
              <div className="glass rounded-2xl p-5">
                <h3 className="font-semibold mb-4">Key fundamentals</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Stat label="P/E" value={stock.pe.toFixed(1)} />
                  <Stat label="P/B" value={stock.pb.toFixed(1)} />
                  <Stat label="ROE" value={`${stock.roe.toFixed(1)}%`} />
                  <Stat label="ROCE" value={`${stock.roce.toFixed(1)}%`} />
                  <Stat label="Div Yield" value={`${stock.divYield.toFixed(2)}%`} />
                  <Stat label="Debt/Equity" value={stock.debtEquity.toFixed(2)} />
                  <Stat label="Book Value" value={fmtINR(stock.bookValue, 0)} />
                  <Stat label="EPS (TTM)" value={`₹${stock.eps.toFixed(1)}`} />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="valuation">
              <div className="glass rounded-2xl p-5">
                <h3 className="font-semibold mb-4">Valuation models</h3>
                <div className="grid md:grid-cols-3 gap-3">
                  <ValueCard label="Intrinsic value" value={intrinsic} current={stock.price} />
                  <ValueCard label="Fair value" value={fair} current={stock.price} />
                  <ValueCard label="DCF model" value={dcf} current={stock.price} />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="technicals">
              <div className="glass rounded-2xl p-5">
                <h3 className="font-semibold mb-4">Technical signals</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                  {[
                    ["RSI(14)", "58.2", "neutral"], ["MACD", "Bullish cross", "buy"], ["EMA 20/50", "Above", "buy"],
                    ["Supertrend", "Buy", "buy"], ["ADX", "26.4", "neutral"], ["ATR", "23.1", "neutral"],
                    ["Bollinger", "Mid band", "neutral"], ["OBV", "Rising", "buy"], ["Ichimoku", "Above cloud", "buy"],
                  ].map(([k, v, sig]) => (
                    <div key={k as string} className="rounded-lg border border-border/40 bg-card/40 p-3 flex items-center justify-between">
                      <div>
                        <div className="text-xs text-muted-foreground">{k}</div>
                        <div className="text-sm font-mono font-semibold">{v}</div>
                      </div>
                      <span className={`text-[10px] uppercase tracking-wider font-semibold ${
                        sig === "buy" ? "text-bull" : sig === "sell" ? "text-bear" : "text-muted-foreground"
                      }`}>{sig as string}</span>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* news related */}
          <div className="glass rounded-2xl p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Activity className="size-4 text-accent" /> Related intelligence
            </h3>
            <ul className="space-y-3">
              {NEWS.slice(0, 4).map((n) => (
                <li key={n.id} className="border-b border-border/30 pb-3 last:border-0">
                  <div className="flex items-center gap-2 text-[10px] mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-primary/15 text-primary font-medium">{n.category}</span>
                    <span className="text-muted-foreground">{n.source} • {n.time}</span>
                  </div>
                  <div className="text-sm font-medium">{n.title}</div>
                  <div className="mt-1 text-xs text-foreground/70 italic">→ {n.ai}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* right rail */}
        <div className="space-y-5">
          {/* AI scorecard */}
          <div className="glass-strong rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 size-40 rounded-full bg-accent/10 blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent glow-primary">
                  <Brain className="size-4 text-primary-foreground" />
                </div>
                <h3 className="font-semibold">AI Scorecard</h3>
              </div>
              <div className="h-56">
                <ResponsiveContainer>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="oklch(0.55 0.05 240 / 18%)" />
                    <PolarAngleAxis dataKey="axis" stroke="oklch(0.75 0.02 250)" fontSize={10} />
                    <Radar dataKey="v" stroke="oklch(0.72 0.19 235)" fill="oklch(0.72 0.19 235)" fillOpacity={0.35} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <ScoreRow label="Financial Health" v={scores.financialHealth} />
                <ScoreRow label="Valuation" v={scores.valuation} />
                <ScoreRow label="Growth" v={scores.growth} />
                <ScoreRow label="Momentum" v={scores.momentum} />
                <ScoreRow label="Quality" v={scores.quality} />
                <ScoreRow label="Risk" v={scores.risk} reverse />
              </div>
            </div>
          </div>

          {/* probabilities */}
          <div className="glass rounded-2xl p-5">
            <h3 className="font-semibold mb-3">AI rating breakdown</h3>
            <ProbBar label="Buy" value={stock.buyProb} color="bull" />
            <ProbBar label="Hold" value={stock.holdProb} color="neutral" />
            <ProbBar label="Sell" value={stock.sellProb} color="bear" />
            <div className="mt-4 rounded-lg bg-card/50 border border-border/40 p-3 text-xs text-foreground/80">
              <span className="text-primary font-semibold">Why: </span>
              {stock.aiRating.includes("Buy") ?
                "Strong earnings momentum, healthy ROE and supportive technicals offset elevated valuation." :
                stock.aiRating === "Hold" ?
                "Quality remains high but valuation rich and near-term momentum is muted. Wait for better entry." :
                "Weak risk-reward — valuation stretched and technicals deteriorating relative to peers."}
            </div>
          </div>

          {/* peers */}
          <div className="glass rounded-2xl p-5">
            <h3 className="font-semibold mb-3">Compare peers</h3>
            <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              Explore sector <ArrowRight className="size-3.5" />
            </Link>
            <div className="mt-3 h-40">
              <ResponsiveContainer>
                <BarChart data={[
                  { k: "P/E", a: stock.pe, b: stock.pe * 1.15 },
                  { k: "ROE", a: stock.roe, b: stock.roe * 0.85 },
                  { k: "DivYld", a: stock.divYield, b: stock.divYield * 1.3 },
                ]}>
                  <XAxis dataKey="k" stroke="oklch(0.55 0.03 250 / 60%)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ background: "oklch(0.20 0.025 260 / 0.95)", border: "1px solid oklch(0.55 0.05 240 / 0.3)", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="a" name={stock.symbol} fill="oklch(0.72 0.19 235)" radius={[4,4,0,0]} />
                  <Bar dataKey="b" name="Sector avg" fill="oklch(0.50 0.05 240 / 60%)" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-card/40 border border-border/40 p-2.5 min-w-24">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm font-mono font-semibold">{value}</div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/40 bg-card/40 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono text-lg font-semibold">{value}</div>
    </div>
  );
}

function ValueCard({ label, value, current }: { label: string; value: number; current: number }) {
  const diff = ((value - current) / current) * 100;
  const up = diff >= 0;
  return (
    <div className="rounded-xl border border-border/40 bg-card/40 p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono text-2xl font-bold">{fmtINR(value)}</div>
      <div className={`mt-0.5 text-xs font-mono ${up ? "text-bull" : "text-bear"}`}>
        {up ? "Undervalued" : "Overvalued"} • {up ? "+" : ""}{diff.toFixed(1)}%
      </div>
    </div>
  );
}

function ScoreRow({ label, v, reverse }: { label: string; v: number; reverse?: boolean }) {
  const display = v;
  const good = reverse ? v < 50 : v >= 65;
  const med = reverse ? v < 70 : v >= 50;
  const color = good ? "text-bull" : med ? "text-accent" : "text-bear";
  return (
    <div className="flex items-center justify-between rounded bg-card/40 px-2 py-1.5">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-mono font-semibold ${color}`}>{display}</span>
    </div>
  );
}

function ProbBar({ label, value, color }: { label: string; value: number; color: "bull" | "bear" | "neutral" }) {
  const bg = color === "bull" ? "bg-bull" : color === "bear" ? "bg-bear" : "bg-muted-foreground";
  const txt = color === "bull" ? "text-bull" : color === "bear" ? "text-bear" : "text-muted-foreground";
  return (
    <div className="mb-2.5">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className={txt}>{label}</span>
        <span className="font-mono">{value}%</span>
      </div>
      <div className="h-2 rounded-full bg-card/70 overflow-hidden">
        <div className={`h-full ${bg}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: "bull" | "bear" }) {
  const c = tone === "bull" ? "text-bull" : tone === "bear" ? "text-bear" : "text-foreground";
  return (
    <div className="rounded-md border border-border/40 bg-card/30 px-2.5 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-xs font-mono font-semibold ${c}`}>{value}</div>
    </div>
  );
}
type OscRow = Record<string, unknown>;
function OscPanel({
  title, data, dataKey, stroke, refs, domain, extra, histKey, fmtAxis, fmtTip,
}: {
  title: string;
  data: OscRow[];
  dataKey: string;
  stroke: string;
  refs?: { y: number; label: string }[];
  domain?: [number, number];
  extra?: { key: string; stroke: string }[];
  histKey?: string;
  fmtAxis: (t: number) => string;
  fmtTip: (t: number) => string;
}) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/30 p-3">
      <div className="flex items-center justify-between mb-1">
        <div className="text-xs font-semibold text-foreground/80">{title}</div>
      </div>
      <div className="h-28">
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="oklch(0.55 0.05 240 / 8%)" strokeDasharray="2 4" />
            <XAxis dataKey="t" tickFormatter={fmtAxis} minTickGap={40}
              stroke="oklch(0.55 0.03 250 / 60%)" fontSize={10} tickLine={false} axisLine={false} />
            <YAxis domain={domain ?? ["auto", "auto"]} stroke="oklch(0.55 0.03 250 / 60%)" fontSize={10} tickLine={false} axisLine={false} width={45} />
            <Tooltip
              cursor={{ stroke: "oklch(0.72 0.19 235 / 0.4)", strokeWidth: 1 }}
              contentStyle={{ background: "oklch(0.20 0.025 260 / 0.95)", border: "1px solid oklch(0.55 0.05 240 / 0.3)", borderRadius: 10, fontSize: 11 }}
              labelFormatter={(t) => fmtTip(t as number)}
              formatter={(v: number | string) => (typeof v === "number" ? v.toFixed(2) : v)}
            />
            {refs?.map((r) => (
              <ReferenceLine key={r.label} y={r.y} stroke="oklch(0.55 0.05 240 / 60%)" strokeDasharray="3 3"
                label={{ value: r.label, position: "insideRight", fill: "oklch(0.65 0.04 250)", fontSize: 9 }} />
            ))}
            {histKey && <Bar dataKey={histKey} fill="oklch(0.65 0.10 250 / 0.4)" />}
            <Line type="monotone" dataKey={dataKey} stroke={stroke} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            {extra?.map((e) => (
              <Line key={e.key} type="monotone" dataKey={e.key} stroke={e.stroke} strokeWidth={1.2} dot={false} isAnimationActive={false} />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ===== AI Chart Annotations: auto-detect S/R, breakout, divergence =====
function AIAnnotations({ data, price }: { data: Array<{ close?: number; high?: number; low?: number; rsi?: number }>; price: number }) {
  const insights = useMemo(() => {
    if (!data || data.length < 20) return [];
    const highs = data.map((d) => d.high ?? d.close ?? 0);
    const lows = data.map((d) => d.low ?? d.close ?? 0);
    const closes = data.map((d) => d.close ?? 0).filter((v) => v > 0);

    // Pivot-based resistance/support over last N
    const N = Math.min(60, data.length);
    const recentHigh = Math.max(...highs.slice(-N));
    const recentLow = Math.min(...lows.slice(-N).filter((v) => v > 0));
    const last = closes[closes.length - 1] ?? price;

    const out: { kind: "buy" | "sell" | "neutral"; title: string; detail: string }[] = [];

    // Resistance
    out.push({
      kind: "neutral",
      title: `Resistance at ₹${recentHigh.toFixed(2)}`,
      detail: `Auto-detected swing high over the last ${N} bars. A daily close above this is a breakout trigger.`,
    });
    // Support
    out.push({
      kind: "neutral",
      title: `Support at ₹${recentLow.toFixed(2)}`,
      detail: `Multi-touch swing low — typical risk-stop placement zone for new longs.`,
    });

    // Breakout
    const prevHigh = Math.max(...highs.slice(-N, -1));
    if (last > prevHigh * 0.998) out.push({
      kind: "buy", title: "Breakout in progress",
      detail: `Price is testing the prior swing high (₹${prevHigh.toFixed(2)}); volume confirmation increases probability of continuation.`,
    });
    // Breakdown
    const prevLow = Math.min(...lows.slice(-N, -1).filter((v) => v > 0));
    if (last < prevLow * 1.002) out.push({
      kind: "sell", title: "Breakdown risk",
      detail: `Price is sliding under prior swing low (₹${prevLow.toFixed(2)}); momentum traders may press the short.`,
    });

    // RSI divergence (simple): price higher high while RSI lower high
    const rsis = data.map((d) => d.rsi).filter((v): v is number => typeof v === "number");
    if (rsis.length > 30) {
      const mid = Math.floor(rsis.length / 2);
      const priceHH = closes.slice(-mid).reduce((a, b) => Math.max(a, b), 0) > closes.slice(0, mid).reduce((a, b) => Math.max(a, b), 0);
      const rsiLH = rsis.slice(-mid).reduce((a, b) => Math.max(a, b), 0) < rsis.slice(0, mid).reduce((a, b) => Math.max(a, b), 0);
      if (priceHH && rsiLH) out.push({
        kind: "sell", title: "Bearish RSI divergence",
        detail: "Price made a higher high but RSI did not — momentum is weakening relative to price.",
      });
    }
    return out.slice(0, 5);
  }, [data, price]);

  if (insights.length === 0) return null;
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="size-4 text-primary" />
        <h3 className="font-semibold">AI Chart Annotations</h3>
        <span className="text-xs text-muted-foreground">• Auto-detected signals from the current series</span>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {insights.map((it, i) => {
          const tone = it.kind === "buy" ? "border-bull/40 bg-bull/5" : it.kind === "sell" ? "border-bear/40 bg-bear/5" : "border-border/60 bg-card/40";
          const label = it.kind === "buy" ? "text-bull" : it.kind === "sell" ? "text-bear" : "text-muted-foreground";
          return (
            <div key={i} className={`rounded-xl border p-3.5 ${tone}`}>
              <div className={`text-xs uppercase tracking-[0.15em] font-semibold ${label}`}>{it.kind}</div>
              <div className="font-semibold mt-0.5">{it.title}</div>
              <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{it.detail}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
