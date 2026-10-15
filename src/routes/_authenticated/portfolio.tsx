import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { STOCKS, findStock, fmtINR } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Briefcase } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/_authenticated/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio Tracker \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Track your Indian stock portfolio with live P&L." },
      { property: "og:title", content: "Portfolio Tracker \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Track your Indian stock portfolio with live P&L." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/portfolio" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Portfolio Tracker \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Track your Indian stock portfolio with live P&L." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/portfolio" }],
  }),
  component: PortfolioPage,
});

type Holding = { symbol: string; qty: number; avg: number };
const STORE_KEY = "dalal_portfolio";

function loadHoldings(): Holding[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); } catch { return []; }
}

function PortfolioPage() {
  const [holdings, setHoldings] = useState<Holding[]>(() => loadHoldings());
  const [sym, setSym] = useState("");
  const [qty, setQty] = useState("");
  const [avg, setAvg] = useState("");

  const persist = (h: Holding[]) => {
    setHoldings(h);
    if (typeof window !== "undefined") localStorage.setItem(STORE_KEY, JSON.stringify(h));
  };

  const rows = useMemo(() => holdings.map((h) => {
    const s = findStock(h.symbol);
    const price = s?.price ?? h.avg;
    const inv = h.qty * h.avg;
    const cur = h.qty * price;
    const pl = cur - inv;
    const plPct = (pl / inv) * 100;
    return { ...h, name: s?.name ?? h.symbol, price, inv, cur, pl, plPct };
  }), [holdings]);

  const totalInv = rows.reduce((a, r) => a + r.inv, 0);
  const totalCur = rows.reduce((a, r) => a + r.cur, 0);
  const totalPL = totalCur - totalInv;
  const totalPct = totalInv ? (totalPL / totalInv) * 100 : 0;

  const equity = useMemo(() => {
    const data: { d: string; v: number }[] = [];
    let v = totalInv;
    for (let i = 30; i >= 0; i--) {
      v = v * (1 + (Math.sin(i / 3) * 0.006 + (Math.random() - 0.48) * 0.008));
      data.push({ d: `D-${i}`, v: Math.round(v) });
    }
    data[data.length - 1].v = Math.round(totalCur);
    return data;
  }, [totalInv, totalCur]);

  const add = () => {
    const s = sym.trim().toUpperCase();
    const q = Number(qty); const a = Number(avg);
    if (!s || !q || !a) return;
    persist([...holdings, { symbol: s, qty: q, avg: a }]);
    setSym(""); setQty(""); setAvg("");
  };

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><Briefcase className="size-7 text-primary" /> Portfolio</h1>
        <p className="text-sm text-muted-foreground">Track P&L, allocation and AI risk across your holdings.</p>
      </header>

      <div className="grid gap-3 md:grid-cols-4">
        <Card className="glass-panel p-4"><div className="text-xs uppercase tracking-wider text-muted-foreground">Invested</div><div className="mt-1 font-display text-xl font-bold">{fmtINR(totalInv, 0)}</div></Card>
        <Card className="glass-panel p-4"><div className="text-xs uppercase tracking-wider text-muted-foreground">Current</div><div className="mt-1 font-display text-xl font-bold">{fmtINR(totalCur, 0)}</div></Card>
        <Card className="glass-panel p-4"><div className="text-xs uppercase tracking-wider text-muted-foreground">P&L</div><div className={`mt-1 font-display text-xl font-bold ${totalPL >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{totalPL >= 0 ? "+" : ""}{fmtINR(totalPL, 0)}</div></Card>
        <Card className="glass-panel p-4"><div className="text-xs uppercase tracking-wider text-muted-foreground">Return</div><div className={`mt-1 font-display text-xl font-bold ${totalPct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{totalPct >= 0 ? "+" : ""}{totalPct.toFixed(2)}%</div></Card>
      </div>

      <Card className="glass-panel p-4">
        <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Equity Curve (30D)</div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={equity}>
              <defs>
                <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="d" hide /><YAxis hide domain={["dataMin", "dataMax"]} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
              <Area type="monotone" dataKey="v" stroke="hsl(var(--primary))" fill="url(#pg)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="glass-panel p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Input value={sym} onChange={(e) => setSym(e.target.value)} placeholder="Symbol (e.g. SBIN)" className="w-40" />
          <Input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" type="number" className="w-28" />
          <Input value={avg} onChange={(e) => setAvg(e.target.value)} placeholder="Avg Price" type="number" className="w-32" />
          <Button onClick={add} size="sm" className="gap-1"><Plus className="size-4" /> Add Holding</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2">Symbol</th><th>Qty</th><th>Avg</th><th>LTP</th><th>Invested</th><th>Current</th><th>P&L</th><th></th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-border/40">
                  <td className="py-2.5"><Link to="/stock/$symbol" params={{ symbol: r.symbol }} className="font-mono font-semibold hover:text-primary">{r.symbol}</Link><div className="text-xs text-muted-foreground">{r.name}</div></td>
                  <td className="font-mono">{r.qty}</td>
                  <td className="font-mono">{fmtINR(r.avg)}</td>
                  <td className="font-mono">{fmtINR(r.price)}</td>
                  <td className="font-mono text-muted-foreground">{fmtINR(r.inv, 0)}</td>
                  <td className="font-mono">{fmtINR(r.cur, 0)}</td>
                  <td className={`font-mono ${r.pl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{r.pl >= 0 ? "+" : ""}{fmtINR(r.pl, 0)}<div className="text-[10px]">{r.plPct.toFixed(2)}%</div></td>
                  <td><Button size="sm" variant="ghost" onClick={() => persist(holdings.filter((_, idx) => idx !== i))}><Trash2 className="size-4 text-rose-400" /></Button></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={8} className="py-8 text-center text-sm text-muted-foreground">No holdings yet — add one above.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="glass-panel p-4">
        <div className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Sector Allocation</div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(rows.reduce<Record<string, number>>((a, r) => { const sec = findStock(r.symbol)?.sector ?? "Other"; a[sec] = (a[sec] || 0) + r.cur; return a; }, {})).map(([s, v]) => (
            <Badge key={s} variant="outline" className="text-xs">{s} · {((v / (totalCur || 1)) * 100).toFixed(1)}%</Badge>
          ))}
        </div>
      </Card>
    </div>
  );
}
