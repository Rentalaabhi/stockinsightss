import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Loader2, ExternalLink, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/sebi")({
  head: () => ({
    meta: [
      { title: "SEBI Monitor \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Latest SEBI circulars, orders and regulatory updates." },
      { property: "og:title", content: "SEBI Monitor \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Latest SEBI circulars, orders and regulatory updates." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/sebi" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "SEBI Monitor \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Latest SEBI circulars, orders and regulatory updates." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/sebi" }],
  }),
  head: () => ({
    meta: [
      { title: "SEBI Monitor — Nova Insights" },
      { name: "description", content: "Live SEBI circulars, orders and notices via Google News India." },
    ],
  }),
  component: SebiPage,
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
};

function sevOf(title: string): "High" | "Medium" | "Low" {
  const t = title.toLowerCase();
  if (/penalty|fraud|ban|debar|order|probe|raid|action|freeze/.test(t)) return "High";
  if (/circular|framework|guideline|amendment|regulation/.test(t)) return "Medium";
  return "Low";
}

const SEV: Record<string, string> = {
  High: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  Medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  Low: "bg-slate-500/20 text-slate-300 border-slate-500/40",
};

function SebiPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ts, setTs] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/public/news?kind=sebi");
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
    const t = setInterval(load, 10 * 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="space-y-6 p-6">
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Shield className="size-7 text-primary" /> SEBI Monitor
            {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          </h1>
          <p className="text-sm text-muted-foreground">Live SEBI-related circulars, orders and notices from Google News India.</p>
        </div>
        <div className="flex items-center gap-2">
          {ts && <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Updated {new Date(ts).toLocaleTimeString("en-IN")}</span>}
          <button onClick={load} className="inline-flex items-center gap-1 rounded-md border border-border/40 px-2 py-1 text-xs hover:border-primary/50">
            <RefreshCw className="size-3" /> Refresh
          </button>
        </div>
      </header>

      {err && <div className="glass rounded-xl p-3 border border-bear/40 text-xs text-bear">Feed error: {err}</div>}

      <div className="space-y-3">
        {items.map((n) => {
          const sev = sevOf(n.title);
          return (
            <Card key={n.id} className="glass-panel flex items-start justify-between gap-4 p-4">
              <div className="flex-1">
                <div className="text-xs text-muted-foreground">{new Date(n.pubDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · {n.source}</div>
                <a href={n.link} target="_blank" rel="noreferrer" className="group">
                  <h3 className="mt-1 font-display text-base font-semibold group-hover:text-primary flex items-start gap-2">
                    <span>{n.title}</span>
                    <ExternalLink className="size-3.5 mt-1 shrink-0 text-muted-foreground group-hover:text-primary" />
                  </h3>
                </a>
              </div>
              <Badge variant="outline" className={SEV[sev]}>{sev}</Badge>
            </Card>
          );
        })}
        {!items.length && !loading && <p className="py-8 text-center text-sm text-muted-foreground">No SEBI updates found.</p>}
      </div>
    </div>
  );
}
