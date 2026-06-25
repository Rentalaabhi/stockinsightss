import { createFileRoute } from "@tanstack/react-router";
import { SEBI_NOTICES } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";

export const Route = createFileRoute("/_authenticated/sebi")({
  component: SebiPage,
});

const EXTRA = [
  { title: "Master Circular on ESG disclosures by listed entities", date: "Nov 18", severity: "Medium" as const },
  { title: "Penalty imposed on 4 brokers for KYC lapses", date: "Nov 16", severity: "Low" as const },
  { title: "Discussion paper: Same-day settlement (T+0) expansion", date: "Nov 14", severity: "High" as const },
  { title: "Circular: Modified framework for ESG rating providers", date: "Nov 10", severity: "Medium" as const },
];

const SEV: Record<string, string> = {
  High: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  Medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  Low: "bg-slate-500/20 text-slate-300 border-slate-500/40",
};

function SebiPage() {
  const all = [...SEBI_NOTICES, ...EXTRA];
  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><Shield className="size-7 text-primary" /> SEBI Monitor</h1>
        <p className="text-sm text-muted-foreground">Latest circulars, consultation papers and enforcement notices.</p>
      </header>

      <div className="space-y-3">
        {all.map((n, i) => (
          <Card key={i} className="glass-panel flex items-start justify-between gap-4 p-4">
            <div>
              <div className="text-xs text-muted-foreground">{n.date}</div>
              <h3 className="mt-1 font-display text-base font-semibold">{n.title}</h3>
            </div>
            <Badge variant="outline" className={SEV[n.severity]}>{n.severity}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}
