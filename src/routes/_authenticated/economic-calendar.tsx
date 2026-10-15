import { createFileRoute } from "@tanstack/react-router";
import { ECON_EVENTS } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarClock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/economic-calendar")({
  head: () => ({
    meta: [
      { title: "Economic Calendar \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Key Indian and global economic events that move markets." },
      { property: "og:title", content: "Economic Calendar \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Key Indian and global economic events that move markets." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/economic-calendar" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Economic Calendar \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Key Indian and global economic events that move markets." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/economic-calendar" }],
  }),
  component: EconPage,
});

const EXTRA = [
  { date: "Tue", time: "12:00", event: "India IIP YoY", importance: 2, forecast: "3.8%", previous: "3.1%" },
  { date: "Tue", time: "18:30", event: "US CPI MoM", importance: 3, forecast: "0.2%", previous: "0.2%" },
  { date: "Wed", time: "19:00", event: "FOMC Rate Decision", importance: 3, forecast: "5.50%", previous: "5.50%" },
  { date: "Thu", time: "11:30", event: "India WPI YoY", importance: 2, forecast: "2.1%", previous: "1.84%" },
];

function importanceDots(n: number) {
  return "●".repeat(n) + "○".repeat(3 - n);
}

function EconPage() {
  const all = [...ECON_EVENTS, ...EXTRA];
  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><CalendarClock className="size-7 text-primary" /> Economic Calendar</h1>
        <p className="text-sm text-muted-foreground">Global macro events with market-moving potential.</p>
      </header>

      <Card className="glass-panel p-4">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2">Date</th><th>Time</th><th>Event</th><th>Importance</th><th className="text-right">Forecast</th><th className="text-right">Previous</th></tr></thead>
          <tbody>
            {all.map((e, i) => (
              <tr key={i} className="border-b border-border/40">
                <td className="py-2.5"><Badge variant="outline">{e.date}</Badge></td>
                <td className="font-mono text-muted-foreground">{e.time}</td>
                <td className="font-medium">{e.event}</td>
                <td className={`font-mono ${e.importance === 3 ? "text-rose-400" : e.importance === 2 ? "text-amber-400" : "text-muted-foreground"}`}>{importanceDots(e.importance)}</td>
                <td className="text-right font-mono">{e.forecast}</td>
                <td className="text-right font-mono text-muted-foreground">{e.previous}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
