import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Newspaper, Sparkles, Search, Loader2, ExternalLink, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/news")({
  head: () => ({
    meta: [
      { title: "Market News \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Live Indian market and SEBI news from trusted sources." },
      { property: "og:title", content: "Market News \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Live Indian market and SEBI news from trusted sources." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/news" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Market News \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Live Indian market and SEBI news from trusted sources." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/news" }],
  }),
  head: () => ({
    meta: [
      { title: "News Intelligence — Nova Insights" },
      { name: "description", content: "Live Indian market news from Google News with AI impact classification." },
    ],
  }),
  component: NewsPage,
});

type NewsItem = {
  id: string;
  title: string;
  link: string;
  source: string;
  category: string;
  time: string;
  pubDate: number;
  impact: "bullish" | "neutral" | "bearish";
  ai: string;
};

function NewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ts, setTs] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/public/news?kind=market");
      const j = (await r.json()) as { items: NewsItem[]; ts?: number; error?: string };
      setItems(j.items ?? []);
      setTs(j.ts ?? Date.now());
      setErr(j.error ?? null);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5 * 60_000);
    return () => clearInterval(t);
  }, []);

  const cats = useMemo(() => ["All", ...Array.from(new Set(items.map((n) => n.category)))], [items]);
  const filtered = items.filter((n) =>
    (cat === "All" || n.category === cat) &&
    (!q || n.title.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="space-y-6 p-6">
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Newspaper className="size-7 text-primary" /> News Intelligence
            {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          </h1>
          <p className="text-sm text-muted-foreground">Live headlines from Google News India · AI-classified impact & sector.</p>
        </div>
        <div className="flex items-center gap-2">
          {ts && <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Updated {new Date(ts).toLocaleTimeString("en-IN")}</span>}
          <button onClick={load} className="inline-flex items-center gap-1 rounded-md border border-border/40 px-2 py-1 text-xs hover:border-primary/50">
            <RefreshCw className="size-3" /> Refresh
          </button>
        </div>
      </header>

      {err && <div className="glass rounded-xl p-3 border border-bear/40 text-xs text-bear">Feed error: {err}</div>}

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search headlines…" className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-1">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1 text-xs ${cat === c ? "border-primary bg-primary/20 text-foreground" : "border-border text-muted-foreground hover:border-primary/40"}`}>{c}</button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((n) => (
          <Card key={n.id} className="glass-panel p-4">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="outline">{n.category}</Badge>
              <span className="text-muted-foreground">{n.source} · {n.time}</span>
              <Badge className={n.impact === "bullish" ? "bg-emerald-500/20 text-emerald-300" : n.impact === "neutral" ? "bg-slate-500/20 text-slate-300" : "bg-rose-500/20 text-rose-300"}>{n.impact}</Badge>
            </div>
            <a href={n.link} target="_blank" rel="noreferrer" className="group">
              <h3 className="font-display text-base font-semibold leading-snug group-hover:text-primary flex items-start gap-2">
                <span>{n.title}</span>
                <ExternalLink className="size-3.5 mt-1 shrink-0 text-muted-foreground group-hover:text-primary" />
              </h3>
            </a>
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-xs text-muted-foreground"><span className="font-semibold text-foreground">AI Insight: </span>{n.ai}</p>
            </div>
          </Card>
        ))}
        {!filtered.length && !loading && <p className="py-8 text-center text-sm text-muted-foreground">No matching news.</p>}
      </div>
    </div>
  );
}
