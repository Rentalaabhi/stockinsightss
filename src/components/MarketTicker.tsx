import { INDICES, STOCKS } from "@/lib/market-data";
import { TrendingDown, TrendingUp } from "lucide-react";

const items = [
  ...INDICES.map((i) => ({ label: i.symbol, value: i.value, change: i.changePct })),
  ...STOCKS.slice(0, 14).map((s) => ({ label: s.symbol, value: s.price, change: s.changePct })),
];

function TickerItem({ label, value, change }: { label: string; value: number; change: number }) {
  const up = change >= 0;
  return (
    <div className="flex items-center gap-2 px-5 shrink-0 text-sm">
      <span className="font-mono tracking-wide text-foreground/80">{label}</span>
      <span className="font-mono text-foreground">
        {value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </span>
      <span className={`inline-flex items-center gap-1 font-mono ${up ? "text-bull" : "text-bear"}`}>
        {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
        {up ? "+" : ""}
        {change.toFixed(2)}%
      </span>
      <span className="text-border">|</span>
    </div>
  );
}

export function MarketTicker() {
  const loop = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-border/50 bg-card/30 backdrop-blur-md py-2">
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
