import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { findStock, fmtINR } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ListChecks, Plus, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/watchlists")({
  component: WatchlistsPage,
});

const KEY = "dalal_watchlists";
type WL = { name: string; symbols: string[] };

function load(): WL[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

function WatchlistsPage() {
  const [lists, setLists] = useState<WL[]>(() => {
    const s = load();
    return s.length ? s : [
      { name: "Core Largecaps", symbols: ["RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK"] },
      { name: "High Beta", symbols: ["TATAMOTORS", "ZOMATO", "ADANIENT"] },
    ];
  });
  const [active, setActive] = useState(0);
  const [newSym, setNewSym] = useState("");
  const [newList, setNewList] = useState("");

  const save = (l: WL[]) => { setLists(l); if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(l)); };
  const add = () => {
    const s = newSym.trim().toUpperCase();
    if (!s || !lists[active]) return;
    const next = [...lists];
    if (!next[active].symbols.includes(s)) next[active].symbols.push(s);
    save(next); setNewSym("");
  };
  const remove = (sym: string) => {
    const next = [...lists];
    next[active].symbols = next[active].symbols.filter((x) => x !== sym);
    save(next);
  };
  const createList = () => {
    if (!newList.trim()) return;
    save([...lists, { name: newList.trim(), symbols: [] }]);
    setNewList(""); setActive(lists.length);
  };

  const current = lists[active];

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><ListChecks className="size-7 text-primary" /> Watchlists</h1>
        <p className="text-sm text-muted-foreground">Track curated baskets in real time.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card className="glass-panel p-4">
          <div className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Your Lists</div>
          <div className="space-y-1">
            {lists.map((l, i) => (
              <button key={i} onClick={() => setActive(i)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition ${i === active ? "bg-primary/20 text-foreground" : "hover:bg-muted/50"}`}>
                <span className="font-medium">{l.name}</span>
                <Badge variant="outline" className="text-[10px]">{l.symbols.length}</Badge>
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Input value={newList} onChange={(e) => setNewList(e.target.value)} placeholder="New list" className="h-9 text-sm" />
            <Button size="sm" onClick={createList}><Plus className="size-4" /></Button>
          </div>
        </Card>

        <Card className="glass-panel p-4">
          {current ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold">{current.name}</h2>
                <div className="flex gap-2">
                  <Input value={newSym} onChange={(e) => setNewSym(e.target.value)} placeholder="Add symbol" className="h-9 w-40 text-sm" />
                  <Button size="sm" onClick={add}>Add</Button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2">Symbol</th><th>Name</th><th className="text-right">LTP</th><th className="text-right">Chg%</th><th className="text-right">AI</th><th></th></tr></thead>
                  <tbody>
                    {current.symbols.map((sym) => {
                      const s = findStock(sym);
                      if (!s) return null;
                      return (
                        <tr key={sym} className="border-b border-border/40">
                          <td className="py-2.5"><Link to="/stock/$symbol" params={{ symbol: sym }} className="font-mono font-semibold hover:text-primary">{sym}</Link></td>
                          <td className="text-muted-foreground">{s.name}</td>
                          <td className="text-right font-mono">{fmtINR(s.price)}</td>
                          <td className={`text-right font-mono ${s.changePct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{s.changePct >= 0 ? "+" : ""}{s.changePct.toFixed(2)}%</td>
                          <td className="text-right"><Badge variant={s.aiRating.includes("Buy") ? "default" : s.aiRating.includes("Sell") ? "destructive" : "secondary"} className="text-[10px]">{s.aiRating}</Badge></td>
                          <td className="text-right"><Button size="sm" variant="ghost" onClick={() => remove(sym)}><X className="size-4" /></Button></td>
                        </tr>
                      );
                    })}
                    {!current.symbols.length && <tr><td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Empty list — add a symbol above.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          ) : <div className="py-8 text-center text-sm text-muted-foreground">Create your first watchlist.</div>}
        </Card>
      </div>
    </div>
  );
}
