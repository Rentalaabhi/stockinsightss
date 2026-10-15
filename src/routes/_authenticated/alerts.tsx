import { createFileRoute } from "@tanstack/react-router";
import { markOnboardingStep } from "@/hooks/use-ui-prefs";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Bell, Plus, Trash2 } from "lucide-react";
import { findStock } from "@/lib/market-data";

export const Route = createFileRoute("/_authenticated/alerts")({
  head: () => ({
    meta: [
      { title: "Price Alerts \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Set and manage price and indicator alerts on Indian stocks." },
      { property: "og:title", content: "Price Alerts \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Set and manage price and indicator alerts on Indian stocks." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/alerts" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Price Alerts \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Set and manage price and indicator alerts on Indian stocks." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/alerts" }],
  }),
  component: AlertsPage,
});

type Alert = { id: number; symbol: string; condition: "above" | "below"; price: number; created: string };
const KEY = "dalal_alerts";

function load(): Alert[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>(() => {
    const s = load();
    return s.length ? s : [
      { id: 1, symbol: "RELIANCE", condition: "above", price: 3000, created: "2d ago" },
      { id: 2, symbol: "TATAMOTORS", condition: "below", price: 720, created: "1d ago" },
    ];
  });
  const [sym, setSym] = useState("");
  const [price, setPrice] = useState("");
  const [cond, setCond] = useState<"above" | "below">("above");

  const persist = (a: Alert[]) => { setAlerts(a); if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(a)); };
  const add = () => {
    markOnboardingStep("alert");
    const s = sym.trim().toUpperCase(); const p = Number(price);
    if (!s || !p) return;
    persist([{ id: Date.now(), symbol: s, condition: cond, price: p, created: "just now" }, ...alerts]);
    setSym(""); setPrice("");
  };

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><Bell className="size-7 text-primary" /> Price Alerts</h1>
        <p className="text-sm text-muted-foreground">Get notified when a stock crosses your trigger.</p>
      </header>

      <Card className="glass-panel p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input value={sym} onChange={(e) => setSym(e.target.value)} placeholder="Symbol" className="w-40" />
          <select value={cond} onChange={(e) => setCond(e.target.value as "above" | "below")} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
            <option value="above">Crosses above</option>
            <option value="below">Falls below</option>
          </select>
          <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Trigger ₹" type="number" className="w-32" />
          <Button onClick={add} size="sm" className="gap-1"><Plus className="size-4" /> Add</Button>
        </div>
      </Card>

      <div className="space-y-2">
        {alerts.map((a) => {
          const s = findStock(a.symbol);
          const ltp = s?.price ?? 0;
          const triggered = a.condition === "above" ? ltp >= a.price : ltp <= a.price;
          return (
            <Card key={a.id} className="glass-panel flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <Bell className={`size-4 ${triggered ? "text-emerald-400" : "text-muted-foreground"}`} />
                <div>
                  <div className="font-mono font-semibold">{a.symbol} <span className="text-xs text-muted-foreground">{s?.name}</span></div>
                  <div className="text-xs text-muted-foreground">Trigger when LTP {a.condition} ₹{a.price} · LTP ₹{ltp.toFixed(2)} · {a.created}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={triggered ? "default" : "outline"} className={triggered ? "bg-emerald-500/20 text-emerald-300" : ""}>{triggered ? "Triggered" : "Armed"}</Badge>
                <Button size="sm" variant="ghost" onClick={() => persist(alerts.filter((x) => x.id !== a.id))}><Trash2 className="size-4 text-rose-400" /></Button>
              </div>
            </Card>
          );
        })}
        {!alerts.length && <p className="py-8 text-center text-sm text-muted-foreground">No alerts yet.</p>}
      </div>
    </div>
  );
}
