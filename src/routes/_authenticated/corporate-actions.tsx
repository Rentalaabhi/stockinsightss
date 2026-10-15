import { createFileRoute, Link } from "@tanstack/react-router";
import { CORPORATE_ACTIONS } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarClock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/corporate-actions")({
  head: () => ({
    meta: [
      { title: "Corporate Actions \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Dividends, splits, bonuses and buybacks across Indian listed companies." },
      { property: "og:title", content: "Corporate Actions \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Dividends, splits, bonuses and buybacks across Indian listed companies." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/corporate-actions" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Corporate Actions \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Dividends, splits, bonuses and buybacks across Indian listed companies." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/corporate-actions" }],
  }),
  component: CAPage,
});

const EXTRA = [
  { symbol: "RELIANCE", type: "Dividend", value: "₹10/share", exDate: "Jan 8" },
  { symbol: "ICICIBANK", type: "Dividend", value: "₹8/share", exDate: "Jan 12" },
  { symbol: "WIPRO", type: "Buyback", value: "₹445/share", exDate: "Jan 20" },
  { symbol: "SBIN", type: "AGM", value: "Annual Mtg", exDate: "Feb 4" },
  { symbol: "LT", type: "Dividend", value: "₹28/share", exDate: "Feb 10" },
];

function CAPage() {
  const all = [...CORPORATE_ACTIONS, ...EXTRA];
  const groups = all.reduce<Record<string, typeof all>>((a, c) => { (a[c.type] ||= []).push(c); return a; }, {});

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><CalendarClock className="size-7 text-primary" /> Corporate Actions</h1>
        <p className="text-sm text-muted-foreground">Upcoming dividends, splits, bonuses, buybacks and AGMs.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(groups).map(([type, items]) => (
          <Card key={type} className="glass-panel p-4">
            <h2 className="mb-3 font-display text-lg font-semibold">{type}</h2>
            <div className="space-y-2">
              {items.map((c, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-border/40 p-3">
                  <div>
                    <Link to="/stock/$symbol" params={{ symbol: c.symbol }} className="font-mono font-semibold hover:text-primary">{c.symbol}</Link>
                    <div className="text-xs text-muted-foreground">{c.value}</div>
                  </div>
                  <Badge variant="outline">{c.exDate}</Badge>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
