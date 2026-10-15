import { createFileRoute, Link } from "@tanstack/react-router";
import { markOnboardingStep } from "@/hooks/use-ui-prefs";
import { useMemo, useState } from "react";
import { findStock, fmtINR } from "@/lib/market-data";
import { NSE_DIRECTORY_UNIQUE } from "@/lib/nse-directory";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ListChecks, Plus, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/watchlists")({
  head: () => ({
    meta: [
      { title: "Watchlists \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Build live watchlists of NSE and BSE stocks." },
      { property: "og:title", content: "Watchlists \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Build live watchlists of NSE and BSE stocks." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/watchlists" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Watchlists \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Build live watchlists of NSE and BSE stocks." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/watchlists" }],
  }),
  component: WatchlistsPage,
});

const KEY = "dalal_watchlists";
type WL = { name: string; symbols: string[] };

function load(): WL[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

function WatchlistsPage() {
  const [lists, setLists] = useState<WL[]>(() => load());
  const [active, setActive] = useState(0);
  const [newSym, setNewSym] = useState("");
  const [newList, setNewList] = useState("");

  const suggestions = useMemo(() => {
    const q = newSym.trim().toLowerCase();
    if (!q) return [];
    const taken = new Set(lists[active]?.symbols ?? []);
    return NSE_DIRECTORY_UNIQUE
      .filter((d) => !taken.has(d.symbol))
      .filter((d) => d.symbol.toLowerCase().includes(q) || d.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [newSym, lists, active]);

  const save = (l: WL[]) => { setLists(l); if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(l)); };
  const addSym = (raw: string) => {
    markOnboardingStep("watchlist");
    const s = raw.trim().toUpperCase();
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
    const next = [...lists, { name: newList.trim(), symbols: [] }];
    save(next); setNewList(""); setActive(next.length - 1);
  };

  const current = lists[active];

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><ListChecks className="size-7 text-primary" /> Watchlists</h1>
        <p className="text-sm text-muted-foreground">Track curated baskets from the live NSE / BSE universe.</p>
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
            {!lists.length && <div className="px-3 py-2 text-xs text-muted-foreground">Create your first watchlist below.</div>}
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
                <div className="relative flex gap-2">
                  <Input
                    value={newSym}
                    onChange={(e) => setNewSym(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addSym(newSym); }}
                    placeholder="Search NSE / BSE symbol or name…"
                    className="h-9 w-64 text-sm"
                  />
                  <Button size="sm" onClick={() => addSym(newSym)}>Add</Button>
                  {suggestions.length > 0 && (
                    <div className="absolute top-10 left-0 z-20 w-64 overflow-hidden rounded-lg border border-border/60 bg-card shadow-lg">
                      {suggestions.map((s) => (
                        <button
                          key={s.symbol}
                          onClick={() => addSym(s.symbol)}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-primary/10"
                        >
                          <span className="font-mono font-semibold">{s.symbol}</span>
                          <span className="ml-2 truncate text-xs text-muted-foreground">{s.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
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
                    {!current.symbols.length && <tr><td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">Empty list — search a symbol above to add.</td></tr>}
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
