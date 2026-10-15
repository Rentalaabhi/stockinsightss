import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Grid3x3 } from "lucide-react";
import { STOCKS } from "@/lib/market-data";
import { useLiveQuotes, nseify } from "@/lib/live-data";

export const Route = createFileRoute("/_authenticated/heatmap")({
  head: () => ({
    meta: [
      { title: "Sector Heatmap \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Visual heatmap of Indian sectors and stocks by performance." },
      { property: "og:title", content: "Sector Heatmap \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Visual heatmap of Indian sectors and stocks by performance." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/heatmap" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Sector Heatmap \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Visual heatmap of Indian sectors and stocks by performance." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/heatmap" }],
  }),
  head: () => ({
    meta: [
      { title: "Sector Heatmap — Nova Insights" },
      { name: "description", content: "Live intraday performance heatmap across Indian sectors and stocks." },
    ],
  }),
  component: HeatmapPage,
});

type Mode = "day" | "market-cap-weighted";

function bg(pct: number) {
  // Clamp to -5..+5 for color intensity
  const v = Math.max(-5, Math.min(5, pct)) / 5;
  if (v >= 0) {
    const a = 0.15 + v * 0.55;
    return `rgba(16, 185, 129, ${a})`; // emerald
  }
  const a = 0.15 + Math.abs(v) * 0.55;
  return `rgba(244, 63, 94, ${a})`; // rose
}

function HeatmapPage() {
  const [mode, setMode] = useState<Mode>("day");

  const symbols = useMemo(() => STOCKS.map((s) => nseify(s.symbol)), []);
  const { data } = useLiveQuotes(symbols, 30000);

  const enriched = STOCKS.map((s) => {
    const live = data[nseify(s.symbol)];
    return { ...s, livePct: live?.changePct ?? s.changePct };
  });

  const bySector = useMemo(() => {
    const m = new Map<string, typeof enriched>();
    for (const s of enriched) {
      if (!m.has(s.sector)) m.set(s.sector, []);
      m.get(s.sector)!.push(s);
    }
    return Array.from(m.entries())
      .map(([sector, items]) => {
        const totalCap = items.reduce((a, x) => a + x.marketCap, 0);
        const avg = mode === "market-cap-weighted"
          ? items.reduce((a, x) => a + x.livePct * x.marketCap, 0) / (totalCap || 1)
          : items.reduce((a, x) => a + x.livePct, 0) / items.length;
        return { sector, items: items.sort((a, b) => b.marketCap - a.marketCap), avg, totalCap };
      })
      .sort((a, b) => b.totalCap - a.totalCap);
  }, [enriched, mode]);

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Grid3x3 className="size-7 text-primary" /> Sector Heatmap
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live intraday performance across sectors. Tile size ≈ market cap.
          </p>
        </div>
        <div className="flex gap-1 rounded-lg border border-border/40 p-1 text-xs">
          {(["day", "market-cap-weighted"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-md transition ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {m === "day" ? "Equal-weight" : "Cap-weighted"}
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {bySector.map((sec) => (
          <div key={sec.sector} className="glass-panel rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold">{sec.sector}</h3>
              <span
                className={`font-mono text-sm font-bold ${sec.avg >= 0 ? "text-bull" : "text-bear"}`}
              >
                {sec.avg >= 0 ? "+" : ""}{sec.avg.toFixed(2)}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {sec.items.slice(0, 9).map((s) => {
                const up = s.livePct >= 0;
                return (
                  <Link
                    key={s.symbol}
                    to="/stock/$symbol"
                    params={{ symbol: s.symbol }}
                    className="rounded-md p-2 min-h-[62px] flex flex-col justify-between transition hover:ring-2 hover:ring-primary/50"
                    style={{ background: bg(s.livePct) }}
                  >
                    <div className="font-mono text-[10px] font-semibold truncate">{s.symbol}</div>
                    <div className={`font-mono text-xs font-bold ${up ? "text-emerald-200" : "text-rose-200"}`}>
                      {up ? "+" : ""}{s.livePct.toFixed(2)}%
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
