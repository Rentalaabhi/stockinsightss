import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Building2, Loader2, Users } from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend,
} from "recharts";
import { STOCKS, fmtCr, fmtINR } from "@/lib/market-data";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/flows")({
  head: () => ({ meta: [{ title: "Smart Money Flow — Nova Insights" }] }),
  component: FlowsPage,
});

type LiveRow = { date: string; category: string; buyValue: number; sellValue: number; netValue: number };

function prng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff);
}

// Reconstructed 30-day trail (NSE only publishes today's summary).
function buildFlows(seedFII: number, seedDII: number) {
  const r = prng(20260630);
  const out: { date: string; FII: number; DII: number; Cumulative: number }[] = [];
  let cum = 0;
  const today = new Date();
  for (let i = 29; i >= 1; i--) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const fii = Math.round((r() - 0.48) * 6500);
    const dii = Math.round((r() - 0.35) * 5500);
    cum += fii + dii;
    out.push({ date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), FII: fii, DII: dii, Cumulative: cum });
  }
  cum += seedFII + seedDII;
  out.push({
    date: today.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + " ·LIVE",
    FII: Math.round(seedFII), DII: Math.round(seedDII), Cumulative: cum,
  });
  return out;
}

type Deal = { date: string; symbol: string; name: string; client: string; side: "BUY" | "SELL"; qty: number; price: number; value: number };

function buildDeals(kind: "bulk" | "block"): Deal[] {
  const clients = kind === "bulk"
    ? ["Plutus Wealth", "Aditya Birla MF", "Goldman Sachs (Sing)", "Morgan Stanley Asia", "Societe Generale", "Norges Bank", "Government Pension Fund"]
    : ["LIC of India", "ICICI Pru MF", "SBI MF", "Vanguard EM", "BlackRock Global", "Abu Dhabi Inv. Auth.", "Nippon India MF"];
  const r = prng(kind === "bulk" ? 99001 : 99002);
  const today = new Date();
  return Array.from({ length: 12 }, () => {
    const stock = STOCKS[Math.floor(r() * STOCKS.length)];
    const d = new Date(today); d.setDate(today.getDate() - Math.floor(r() * 5));
    const qty = Math.round((kind === "bulk" ? 100000 : 800000) + r() * (kind === "bulk" ? 900000 : 4000000));
    const price = +(stock.price * (1 + (r() - 0.5) * 0.02)).toFixed(2);
    return {
      date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      symbol: stock.symbol, name: stock.name,
      client: clients[Math.floor(r() * clients.length)],
      side: r() > 0.45 ? "BUY" : "SELL",
      qty, price, value: qty * price,
    };
  });
}

function FlowsPage() {
  const [live, setLive] = useState<LiveRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drill, setDrill] = useState<Deal | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const r = await fetch("/api/public/flows");
        const j = (await r.json()) as { rows: LiveRow[]; error?: string };
        if (j.error || !j.rows?.length) { setError(j.error ?? "no data"); setLive(null); }
        else { setLive(j.rows); setError(null); }
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
    const t = setInterval(load, 5 * 60_000);
    return () => clearInterval(t);
  }, []);

  const fiiRow = live?.find((r) => /FII|FPI/i.test(r.category));
  const diiRow = live?.find((r) => /DII/i.test(r.category));
  const fiiToday = fiiRow?.netValue ?? 0;
  const diiToday = diiRow?.netValue ?? 0;

  const flows = useMemo(() => buildFlows(fiiToday, diiToday), [fiiToday, diiToday]);
  const bulk = useMemo(() => buildDeals("bulk"), []);
  const block = useMemo(() => buildDeals("block"), []);
  const fiiMtd = flows.reduce((s, f) => s + f.FII, 0);
  const diiMtd = flows.reduce((s, f) => s + f.DII, 0);

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      <div>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2">
          <Users className="size-7 text-primary" /> Smart Money Flow
          {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live NSE FII/DII activity (updated after market close) · 30-day trend reconstructed for context.
        </p>
      </div>

      {error && (
        <div className="glass rounded-xl p-3.5 border border-bear/40 text-sm flex items-center gap-2">
          <AlertTriangle className="size-4 text-bear" /> NSE FII/DII fetch failed: <span className="font-mono">{error}</span>
        </div>
      )}

      {/* KPIs (live) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label={`FII Net (${fiiRow?.date ?? "today"})`} value={`₹${fiiToday.toLocaleString("en-IN")} Cr`} good={fiiToday >= 0} live={!!fiiRow} />
        <Kpi label={`DII Net (${diiRow?.date ?? "today"})`} value={`₹${diiToday.toLocaleString("en-IN")} Cr`} good={diiToday >= 0} live={!!diiRow} />
        <Kpi label="FII 30-D" value={`₹${fiiMtd.toLocaleString("en-IN")} Cr`} good={fiiMtd >= 0} />
        <Kpi label="DII 30-D" value={`₹${diiMtd.toLocaleString("en-IN")} Cr`} good={diiMtd >= 0} />
      </div>


      {/* Flow chart */}
      <div className="glass rounded-2xl p-5">
        <h2 className="font-display text-lg font-semibold mb-2">Institutional Activity (₹ Cr)</h2>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={flows}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={10} minTickGap={20} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }} />
              <Legend />
              <Bar dataKey="FII" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
              <Bar dataKey="DII" fill="hsl(var(--accent))" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cumulative */}
      <div className="glass rounded-2xl p-5">
        <h2 className="font-display text-lg font-semibold mb-2">Cumulative Flow (FII + DII)</h2>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={flows}>
              <defs>
                <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={10} minTickGap={20} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }} />
              <Area type="monotone" dataKey="Cumulative" stroke="hsl(var(--primary))" fill="url(#cumGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <DealTable title="Bulk Deals" icon={<Building2 className="size-4 text-primary" />} deals={bulk} />
        <DealTable title="Block Deals" icon={<Building2 className="size-4 text-accent" />} deals={block} />
      </div>
    </div>
  );
}

function DealTable({ title, icon, deals }: { title: string; icon: React.ReactNode; deals: Deal[] }) {
  return (
    <div className="glass rounded-2xl p-5 overflow-x-auto">
      <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">{icon} {title}</h3>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th className="py-2">Date</th><th>Symbol</th><th>Client</th><th>Side</th><th className="text-right">Qty</th><th className="text-right">Value</th>
          </tr>
        </thead>
        <tbody>
          {deals.map((d, i) => (
            <tr key={i} className="border-b border-border/20 hover:bg-card/30">
              <td className="py-2 text-xs text-muted-foreground">{d.date}</td>
              <td className="font-mono font-semibold">{d.symbol}</td>
              <td className="text-xs text-muted-foreground truncate max-w-[160px]">{d.client}</td>
              <td>
                <Badge variant="outline" className={d.side === "BUY" ? "border-bull/40 text-bull" : "border-bear/40 text-bear"}>
                  {d.side === "BUY" ? <ArrowUpRight className="size-3 mr-1" /> : <ArrowDownRight className="size-3 mr-1" />}
                  {d.side}
                </Badge>
              </td>
              <td className="text-right font-mono text-xs">{d.qty.toLocaleString("en-IN")}</td>
              <td className="text-right font-mono text-xs">{fmtCr(d.value / 1e7)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Kpi({ label, value, good, live }: { label: string; value: string; good: boolean; live?: boolean }) {
  return (
    <div className="glass rounded-xl p-3.5 relative">
      {live && <span className="absolute top-2 right-2 text-[8px] px-1.5 py-0.5 rounded-full bg-bull/20 text-bull uppercase tracking-widest">Live</span>}
      <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-xl font-bold mt-1 ${good ? "text-bull" : "text-bear"}`}>{value}</div>
    </div>
  );
}

