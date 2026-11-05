import { TickPrice } from "@/components/TickPrice";
import { useMemo } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { useLiveQuotes } from "@/lib/live-data";

// Yahoo tickers for Indian indices + liquid large-caps.
const INDEX_SYMS: Array<{ ysym: string; label: string }> = [
  { ysym: "^NSEI", label: "NIFTY" },
  { ysym: "^BSESN", label: "SENSEX" },
  { ysym: "^NSEBANK", label: "BANKNIFTY" },
  { ysym: "^INDIAVIX", label: "INDIA VIX" },
];
const STOCK_SYMS = [
  "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS",
  "SBIN.NS", "BHARTIARTL.NS", "LT.NS", "ITC.NS", "HINDUNILVR.NS",
  "AXISBANK.NS", "KOTAKBANK.NS", "MARUTI.NS", "BAJFINANCE.NS",
].map((s) => ({ ysym: s, label: s.replace(".NS", "") }));

const ALL = [...INDEX_SYMS, ...STOCK_SYMS];

export function MarketTicker() {
  const symbols = useMemo(() => ALL.map((s) => s.ysym), []);
  const { data, loading } = useLiveQuotes(symbols, 3000);

  const items = ALL.map(({ ysym, label }) => {
    const q = data[ysym];
    return {
      label,
      value: q?.price ?? 0,
      change: q?.changePct ?? 0,
      loaded: !!q,
    };
  });

  const loop = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-border/50 bg-card/30 backdrop-blur-md py-2">
      <div className="absolute top-1 right-3 z-10 flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-bull/80">
        <span className="size-1.5 rounded-full bg-bull animate-pulse-dot" />
        {loading ? "Loading" : "Live"} · Yahoo Finance
      </div>
      <div className="flex animate-ticker whitespace-nowrap">
        {loop.map((it, i) => {
          const up = it.change >= 0;
          return (
            <div key={i} className="flex items-center gap-2 px-5 shrink-0 text-sm">
              <span className="font-mono tracking-wide text-foreground/80">{it.label}</span>
              <span className="font-mono text-foreground tabular-nums">
                {it.loaded
                  ? <TickPrice value={it.value}>{it.value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TickPrice>
                  : "—"}
              </span>
              {it.loaded && (
                <span className={`inline-flex items-center gap-1 font-mono ${up ? "text-bull" : "text-bear"}`}>
                  {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                  {up ? "+" : ""}{it.change.toFixed(2)}%
                </span>
              )}
              <span className="text-border">|</span>
            </div>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent" />
    </div>
  );
}
