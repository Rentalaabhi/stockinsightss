import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Brain, CalendarClock, Mic2, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { STOCKS, fmtINR } from "@/lib/market-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/earnings")({
  head: () => ({
    meta: [
      { title: "Earnings Insights \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Upcoming results and earnings insights for Indian companies." },
      { property: "og:title", content: "Earnings Insights \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Upcoming results and earnings insights for Indian companies." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/earnings" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Earnings Insights \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Upcoming results and earnings insights for Indian companies." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/earnings" }],
  }),
  head: () => ({ meta: [{ title: "Earnings Whisper — Nova Insights" }] }),
  component: EarningsPage,
});

function prng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff); }
function seed(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = ((h ^ s.charCodeAt(i)) * 16777619) >>> 0; return h; }

type Card = {
  symbol: string; name: string; date: string; session: "Pre-mkt" | "Post-mkt";
  epsEst: number; epsWhisper: number; revEstCr: number;
  beatProb: number; reactionProb: number; expectedMove: number; sentiment: "Bullish" | "Neutral" | "Bearish";
  thesis: string[];
};

function buildCards(): Card[] {
  return STOCKS.slice(0, 14).map((s, i) => {
    const r = prng(seed(s.symbol) + i);
    const date = new Date(); date.setDate(date.getDate() + Math.floor(r() * 14) + 1);
    const epsEst = +(s.eps / 4 * (0.9 + r() * 0.3)).toFixed(2);
    const whisper = +(epsEst * (1 + (r() - 0.4) * 0.08)).toFixed(2);
    const beat = Math.round(45 + r() * 50);
    const move = +(2 + r() * 6).toFixed(1);
    const sentiment: Card["sentiment"] = beat > 65 ? "Bullish" : beat < 50 ? "Bearish" : "Neutral";
    const thesis = sentiment === "Bullish" ? [
      "Margin expansion from cost rationalisation",
      "Order book momentum into next two quarters",
      "Brokerage upgrades in the last 2 weeks",
    ] : sentiment === "Bearish" ? [
      "Demand softness flagged by peers in the sector",
      "FX headwinds compress reported margins",
      "Channel checks suggest inventory build-up",
    ] : [
      "Mixed commentary from supply-chain peers",
      "Guidance commentary will set near-term tone",
      "Valuation already prices in modest growth",
    ];
    return {
      symbol: s.symbol, name: s.name,
      date: date.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" }),
      session: (r() > 0.5 ? "Post-mkt" : "Pre-mkt") as Card["session"],
      epsEst, epsWhisper: whisper,
      revEstCr: Math.round(s.marketCap * 0.02 * (0.8 + r() * 0.4)),
      beatProb: beat, reactionProb: Math.round(50 + (r() - 0.4) * 40), expectedMove: move, sentiment, thesis,
    };
  }).sort((a, b) => b.beatProb - a.beatProb);
}

function EarningsPage() {
  const cards = useMemo(buildCards, []);
  const [filter, setFilter] = useState<"all" | "Bullish" | "Neutral" | "Bearish">("all");
  const filtered = cards.filter((c) => filter === "all" || c.sentiment === filter);

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Mic2 className="size-7 text-primary" /> Earnings Whisper
          </h1>
          <p className="text-sm text-muted-foreground mt-1">AI-aggregated pre-earnings outlook with beat probability, whisper EPS, and expected post-print reaction.</p>
        </div>
        <div className="flex gap-1.5">
          {(["all", "Bullish", "Neutral", "Bearish"] as const).map((f) => (
            <Button key={f} variant={filter === f ? "default" : "outline"} size="sm" onClick={() => setFilter(f)}
              className={filter === f ? "bg-primary text-primary-foreground" : "bg-card/40 border-border/60"}>
              {f === "all" ? "All" : f}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c) => {
          const stock = STOCKS.find((s) => s.symbol === c.symbol)!;
          const beatColor = c.beatProb > 65 ? "text-bull" : c.beatProb < 50 ? "text-bear" : "text-accent";
          const sentBadge = c.sentiment === "Bullish" ? "border-bull/40 text-bull bg-bull/10"
            : c.sentiment === "Bearish" ? "border-bear/40 text-bear bg-bear/10" : "border-accent/40 text-accent bg-accent/10";
          return (
            <div key={c.symbol} className="glass rounded-2xl p-5 hover:border-primary/40 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <Link to="/stock/$symbol" params={{ symbol: c.symbol }} className="font-display text-lg font-bold hover:text-primary">{c.name}</Link>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span className="font-mono font-semibold">{c.symbol}</span>
                    <span>·</span>
                    <CalendarClock className="size-3" /> {c.date} · {c.session}
                  </div>
                </div>
                <Badge variant="outline" className={sentBadge}>{c.sentiment}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4">
                <Stat label="Beat Prob" value={`${c.beatProb}%`} cls={beatColor} />
                <Stat label="Whisper EPS" value={`₹${c.epsWhisper}`} sub={`Est ₹${c.epsEst}`} />
                <Stat label="Exp. Move" value={`±${c.expectedMove}%`} />
              </div>

              <div className="mt-4">
                <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground flex items-center gap-1 mb-1.5">
                  <Brain className="size-3" /> AI Thesis
                </div>
                <ul className="space-y-1 text-xs text-foreground/85">
                  {c.thesis.map((t, i) => (
                    <li key={i} className="flex gap-1.5"><Sparkles className="size-3 text-primary shrink-0 mt-0.5" /> {t}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/30 pt-3">
                <div className="text-xs text-muted-foreground">CMP <span className="font-mono text-foreground">{fmtINR(stock.price)}</span></div>
                <div className={`text-xs font-mono ${stock.changePct >= 0 ? "text-bull" : "text-bear"} flex items-center gap-1`}>
                  {stock.changePct >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                  {stock.changePct >= 0 ? "+" : ""}{stock.changePct.toFixed(2)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, sub, cls }: { label: string; value: string; sub?: string; cls?: string }) {
  return (
    <div className="rounded-lg bg-card/40 border border-border/40 p-2.5">
      <div className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-sm font-bold mt-0.5 ${cls ?? ""}`}>{value}</div>
      {sub && <div className="text-[10px] text-muted-foreground">{sub}</div>}
    </div>
  );
}
