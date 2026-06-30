import { useEffect, useState } from "react";
import { INDICES, STOCKS } from "@/lib/market-data";
import { TrendingDown, TrendingUp } from "lucide-react";

const baseItems = [
  ...INDICES.map((i) => ({ label: i.symbol, value: i.value, change: i.changePct })),
  ...STOCKS.slice(0, 14).map((s) => ({ label: s.symbol, value: s.price, change: s.changePct })),
];

function TickerItem({ label, value, change, flash }: { label: string; value: number; change: number; flash: 0 | 1 | -1 }) {
  const up = change >= 0;
  const flashCls = flash === 1 ? "bg-bull/15" : flash === -1 ? "bg-bear/15" : "";
  return (
    <div className={`flex items-center gap-2 px-5 shrink-0 text-sm transition-colors duration-700 ${flashCls}`}>
      <span className="font-mono tracking-wide text-foreground/80">{label}</span>
      <span className="font-mono text-foreground tabular-nums">
        {value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </span>
      <span className={`inline-flex items-center gap-1 font-mono ${up ? "text-bull" : "text-bear"}`}>
        {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
        {up ? "+" : ""}{change.toFixed(2)}%
      </span>
      <span className="text-border">|</span>
    </div>
  );
}

export function MarketTicker() {
  const [items, setItems] = useState(baseItems.map((i) => ({ ...i, flash: 0 as 0 | 1 | -1 })));

  // Simulated websocket: jitter prices every 1.6s
  useEffect(() => {
    const id = setInterval(() => {
      setItems((prev) =>
        prev.map((it) => {
          const drift = (Math.random() - 0.5) * 0.0008; // ±0.08%
          const newVal = +(it.value * (1 + drift)).toFixed(2);
          const newChange = +(it.change + drift * 100).toFixed(2);
          return { ...it, value: newVal, change: newChange, flash: drift > 0 ? 1 : -1 };
        }),
      );
      // clear flash
      setTimeout(() => setItems((p) => p.map((it) => ({ ...it, flash: 0 }))), 600);
    }, 1600);
    return () => clearInterval(id);
  }, []);

  const loop = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-border/50 bg-card/30 backdrop-blur-md py-2">
      <div className="absolute top-1 right-3 z-10 flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-bull/80">
        <span className="size-1.5 rounded-full bg-bull animate-pulse-dot" /> Live
      </div>
      <div className="flex animate-ticker whitespace-nowrap">
        {loop.map((it, i) => (
          <TickerItem key={i} {...it} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent" />
    </div>
  );
}
