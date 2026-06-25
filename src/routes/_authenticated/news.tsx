import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { NEWS } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Newspaper, Sparkles, Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/news")({
  component: NewsPage,
});

const EXTRA = [
  { id: 8, title: "GST collections cross ₹1.85L cr in November, up 8.5% YoY", source: "Ministry of Finance", category: "Macro", time: "6 hr ago", impact: "bullish" as const, ai: "Improving tax buoyancy supports fiscal math; positive for consumption and capex themes." },
  { id: 9, title: "Auto sales: SUV segment grows 18% in October", source: "SIAM", category: "Auto", time: "8 hr ago", impact: "bullish" as const, ai: "Sustained premiumisation aids margin mix at M&M, TATAMOTORS and MARUTI." },
  { id: 10, title: "Crude oil slips below $72/bbl on demand concerns", source: "Reuters", category: "Commodities", time: "9 hr ago", impact: "bullish" as const, ai: "Tailwind for OMCs (BPCL/HPCL/IOC) and paints; mild headwind for upstream ONGC." },
];

function NewsPage() {
  const all = useMemo(() => [...NEWS, ...EXTRA], []);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = useMemo(() => ["All", ...Array.from(new Set(all.map((n) => n.category)))], [all]);
  const filtered = all.filter((n) =>
    (cat === "All" || n.category === cat) &&
    (!q || n.title.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><Newspaper className="size-7 text-primary" /> News Intelligence</h1>
        <p className="text-sm text-muted-foreground">AI-classified market news with impact tags and sector implications.</p>
      </header>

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
              <Badge className={n.impact === "bullish" ? "bg-emerald-500/20 text-emerald-300" : n.impact === "bearish" ? "bg-rose-500/20 text-rose-300" : "bg-slate-500/20 text-slate-300"}>{n.impact}</Badge>
            </div>
            <h3 className="font-display text-base font-semibold leading-snug">{n.title}</h3>
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-xs text-muted-foreground"><span className="font-semibold text-foreground">AI Insight: </span>{n.ai}</p>
            </div>
          </Card>
        ))}
        {!filtered.length && <p className="py-8 text-center text-sm text-muted-foreground">No matching news.</p>}
      </div>
    </div>
  );
}
