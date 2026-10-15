import { createFileRoute, Link } from "@tanstack/react-router";
import { STOCKS, fmtINR } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingUp, AlertTriangle, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ai-analysis")({
  head: () => ({
    meta: [
      { title: "AI Stock Analysis \u2014 NOVA INSIGHTS" },
      { name: "description", content: "AI-driven fundamental and technical analysis for NSE and BSE stocks." },
      { property: "og:title", content: "AI Stock Analysis \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "AI-driven fundamental and technical analysis for NSE and BSE stocks." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/ai-analysis" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "AI Stock Analysis \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "AI-driven fundamental and technical analysis for NSE and BSE stocks." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/ai-analysis" }],
  }),
  component: AIAnalysisPage,
});

function AIAnalysisPage() {
  const strongBuys = STOCKS.filter((s) => s.aiRating === "Strong Buy" || s.aiRating === "Buy").sort((a, b) => b.buyProb - a.buyProb);
  const cautions = STOCKS.filter((s) => s.aiRating === "Sell" || s.aiRating === "Strong Sell").sort((a, b) => b.sellProb - a.sellProb);

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><Brain className="size-7 text-primary" /> AI Analysis</h1>
        <p className="text-sm text-muted-foreground">Machine-learned conviction scores across 250+ Indian equities, refreshed intraday.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: "Bullish Signals", val: strongBuys.length, color: "text-emerald-400", icon: TrendingUp },
          { label: "Caution Signals", val: cautions.length, color: "text-rose-400", icon: AlertTriangle },
          { label: "Avg Confidence", val: `${Math.round(STOCKS.reduce((a, s) => a + Math.max(s.buyProb, s.sellProb, s.holdProb), 0) / STOCKS.length)}%`, color: "text-primary", icon: Sparkles },
        ].map((c) => (
          <Card key={c.label} className="glass-panel p-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><c.icon className="size-4" /> {c.label}</div>
            <div className={`mt-2 font-display text-2xl font-bold ${c.color}`}>{c.val}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="glass-panel p-4">
          <h2 className="mb-3 font-display text-lg font-semibold text-emerald-400">High-Conviction Buys</h2>
          <div className="space-y-2">
            {strongBuys.slice(0, 8).map((s) => (
              <Link key={s.symbol} to="/stock/$symbol" params={{ symbol: s.symbol }} className="flex items-center justify-between rounded-lg border border-border/40 p-3 transition hover:border-primary/40 hover:bg-muted/30">
                <div>
                  <div className="font-mono font-semibold">{s.symbol}</div>
                  <div className="text-xs text-muted-foreground">{s.name}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm">{fmtINR(s.price)}</div>
                  <Badge className="bg-emerald-500/20 text-emerald-300 text-[10px]">{s.buyProb}% Buy</Badge>
                </div>
              </Link>
            ))}
          </div>
        </Card>
        <Card className="glass-panel p-4">
          <h2 className="mb-3 font-display text-lg font-semibold text-rose-400">Risk Watchlist</h2>
          <div className="space-y-2">
            {cautions.map((s) => (
              <Link key={s.symbol} to="/stock/$symbol" params={{ symbol: s.symbol }} className="flex items-center justify-between rounded-lg border border-border/40 p-3 transition hover:border-rose-500/40 hover:bg-muted/30">
                <div>
                  <div className="font-mono font-semibold">{s.symbol}</div>
                  <div className="text-xs text-muted-foreground">Risk {s.scores.risk}/100 · Quality {s.scores.quality}</div>
                </div>
                <Badge variant="destructive" className="text-[10px]">{s.sellProb}% Sell</Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
