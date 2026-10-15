import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { INDICES, STOCKS, SECTORS, fmtCr, fmtINR } from "@/lib/market-data";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/markets")({
  head: () => ({
    meta: [
      { title: "Markets Overview \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Live NSE and BSE indices, gainers, losers and market breadth." },
      { property: "og:title", content: "Markets Overview \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Live NSE and BSE indices, gainers, losers and market breadth." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/markets" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Markets Overview \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Live NSE and BSE indices, gainers, losers and market breadth." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/markets" }],
  }),
  component: MarketsPage,
});

function MarketsPage() {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState<string>("All");
  const [sortKey, setSortKey] = useState<"changePct" | "marketCap" | "volume" | "price">("changePct");

  const sectors = useMemo(() => ["All", ...Array.from(new Set(STOCKS.map((s) => s.sector)))], []);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let out = STOCKS.filter(
      (s) => (sector === "All" || s.sector === sector) &&
        (!term || s.symbol.toLowerCase().includes(term) || s.name.toLowerCase().includes(term)),
    );
    out = [...out].sort((a, b) => (b[sortKey] as number) - (a[sortKey] as number));
    return out;
  }, [q, sector, sortKey]);

  return (
    <div className="space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Markets</h1>
          <p className="text-sm text-muted-foreground">Live indices, sectors and constituents across NSE & BSE.</p>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
        {INDICES.map((i) => (
          <Card key={i.symbol} className="glass-panel p-4">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">{i.name}</div>
            <div className="mt-1 font-display text-xl font-bold">{i.value.toLocaleString("en-IN")}</div>
            <div className={`mt-1 flex items-center gap-1 text-xs font-medium ${i.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {i.change >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
              {i.change >= 0 ? "+" : ""}{i.change.toFixed(2)} ({i.changePct.toFixed(2)}%)
            </div>
          </Card>
        ))}
      </div>

      <Card className="glass-panel p-4">
        <div className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Sector Heatmap</div>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {SECTORS.map((s) => {
            const pos = s.change >= 0;
            const intensity = Math.min(Math.abs(s.change) / 2.5, 1);
            return (
              <div
                key={s.name}
                className="rounded-lg border p-3"
                style={{
                  borderColor: pos ? `rgba(16,185,129,${0.3 + intensity * 0.5})` : `rgba(244,63,94,${0.3 + intensity * 0.5})`,
                  background: pos ? `rgba(16,185,129,${0.08 + intensity * 0.2})` : `rgba(244,63,94,${0.08 + intensity * 0.2})`,
                }}
              >
                <div className="text-xs font-medium">{s.name}</div>
                <div className={`mt-1 font-mono text-sm font-bold ${pos ? "text-emerald-400" : "text-rose-400"}`}>
                  {pos ? "+" : ""}{s.change.toFixed(2)}%
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="glass-panel p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stocks…" className="pl-9" />
          </div>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {sectors.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as typeof sortKey)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="changePct">% Change</option>
            <option value="marketCap">Market Cap</option>
            <option value="volume">Volume</option>
            <option value="price">Price</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-2">Symbol</th>
                <th>Name</th>
                <th>Sector</th>
                <th className="text-right">Price</th>
                <th className="text-right">Chg %</th>
                <th className="text-right">Mkt Cap</th>
                <th className="text-right">P/E</th>
                <th className="text-right">AI</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.symbol} className="border-b border-border/40 transition hover:bg-muted/30">
                  <td className="py-2.5 font-mono font-semibold">
                    <Link to="/stock/$symbol" params={{ symbol: s.symbol }} className="hover:text-primary">{s.symbol}</Link>
                  </td>
                  <td className="text-muted-foreground">{s.name}</td>
                  <td><Badge variant="outline" className="text-[10px]">{s.sector}</Badge></td>
                  <td className="text-right font-mono">{fmtINR(s.price)}</td>
                  <td className={`text-right font-mono ${s.changePct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {s.changePct >= 0 ? "+" : ""}{s.changePct.toFixed(2)}%
                  </td>
                  <td className="text-right font-mono text-muted-foreground">{fmtCr(s.marketCap)}</td>
                  <td className="text-right font-mono text-muted-foreground">{s.pe.toFixed(1)}</td>
                  <td className="text-right">
                    <Badge className="text-[10px]" variant={s.aiRating.includes("Buy") ? "default" : s.aiRating.includes("Sell") ? "destructive" : "secondary"}>
                      {s.aiRating}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
