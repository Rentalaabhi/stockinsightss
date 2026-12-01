import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { INDICES, STOCKS, SECTORS, fmtCr, fmtINR } from "@/lib/market-data";
import { NSE_DIRECTORY_UNIQUE, type DirectoryEntry } from "@/lib/nse-directory";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ArrowUpRight, TrendingUp, TrendingDown, Search } from "lucide-react";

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
  const [selectedSector, setSelectedSector] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<"changePct" | "marketCap" | "volume" | "price">("changePct");

  const sectors = useMemo(() => ["All", ...Array.from(new Set(STOCKS.map((s) => s.sector)))], []);
  const selectedStocks = useMemo(
    () => selectedSector ? getSectorStocks(selectedSector) : [],
    [selectedSector],
  );
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let out = STOCKS.filter(
      (s) => (sector === "All" || s.sector === sector) &&
        (!term || s.symbol.toLowerCase().includes(term) || s.name.toLowerCase().includes(term)),
    );
    out = [...out].sort((a, b) => (b[sortKey] as number) - (a[sortKey] as number));
    return out;
  }, [q, sector, sortKey]);

  const selectedSectorData = SECTORS.find((item) => item.name === selectedSector);

  return (
    <Sheet
      open={selectedSector !== null}
      onOpenChange={(open) => {
        if (!open) setSelectedSector(null);
      }}
    >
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
              <Button
                type="button"
                variant="ghost"
                key={s.name}
                aria-label={`View ${s.name} sector stocks`}
                onClick={() => {
                  setSelectedSector(s.name);
                  setSector(getSectorFilter(s.name));
                  setQ("");
                }}
                className="h-auto w-full cursor-pointer rounded-lg border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
                style={{
                  borderColor: pos ? `rgba(16,185,129,${0.3 + intensity * 0.5})` : `rgba(244,63,94,${0.3 + intensity * 0.5})`,
                  background: pos ? `rgba(16,185,129,${0.08 + intensity * 0.2})` : `rgba(244,63,94,${0.08 + intensity * 0.2})`,
                }}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span>
                    <span className="block text-xs font-medium">{s.name}</span>
                    <span className={`mt-1 block font-mono text-sm font-bold ${pos ? "text-emerald-400" : "text-rose-400"}`}>
                      {pos ? "+" : ""}{s.change.toFixed(2)}%
                    </span>
                  </span>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </span>
              </Button>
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
    <SheetContent side="right" className="flex w-full flex-col overflow-y-auto sm:max-w-2xl">
      <SheetHeader className="pr-10">
        <SheetTitle>{selectedSector} stocks</SheetTitle>
        <SheetDescription>
          Available NSE/BSE companies grouped under this sector. Select a company to open its stock page.
        </SheetDescription>
      </SheetHeader>

      {selectedSector && selectedSectorData && (
        <div className="grid grid-cols-2 gap-2 border-y py-4">
          <div>
            <div className="text-xs text-muted-foreground">Sector move</div>
            <div className={`mt-1 font-mono font-semibold ${selectedSectorData.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {selectedSectorData.change >= 0 ? "+" : ""}{selectedSectorData.change.toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Available stocks</div>
            <div className="mt-1 font-mono font-semibold">{selectedStocks.length}</div>
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {selectedStocks.length > 0 ? (
          <div className="divide-y divide-border/60">
            {selectedStocks.map((stock) => (
              <div key={stock.symbol} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4">
                <div className="min-w-0">
                  <Link
                    to="/stock/$symbol"
                    params={{ symbol: stock.symbol }}
                    className="inline-flex max-w-full items-center gap-1 font-mono font-semibold text-primary hover:underline"
                  >
                    <span className="truncate">{stock.symbol}</span>
                    <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                  <div className="truncate text-sm text-muted-foreground">{stock.name}</div>
                  <Badge variant="outline" className="mt-2 text-[10px]">{stock.sector}</Badge>
                </div>
                <div className="text-right">
                  <Link
                    to="/stock/$symbol"
                    params={{ symbol: stock.symbol }}
                    className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    Open stock <ArrowUpRight className="size-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center">
            <p className="font-medium">No stocks from this sector are in the current market list.</p>
            <p className="mt-1 text-sm text-muted-foreground">Try another sector or use the stock search.</p>
          </div>
        )}
      </div>
    </SheetContent>
    </Sheet>
  );
}

function getSectorStocks(sectorName: string) {
  const entries = new Map<string, DirectoryEntry>(
    NSE_DIRECTORY_UNIQUE.map((entry) => [entry.symbol.toUpperCase(), entry]),
  );
  STOCKS.forEach((stock) => {
    entries.set(stock.symbol.toUpperCase(), {
      symbol: stock.symbol,
      name: stock.name,
      sector: stock.sector,
    });
  });

  return Array.from(entries.values())
    .filter((stock) => {
      if (sectorName === "Banks") return BANK_SYMBOLS.has(stock.symbol.toUpperCase());
      if (sectorName === "PSU Bank") return PSU_BANK_SYMBOLS.has(stock.symbol.toUpperCase());
      if (sectorName === "Auto") return ["Auto", "Auto Ancillary"].includes(stock.sector);
      if (sectorName === "Metals") return ["Metals", "Mining"].includes(stock.sector);
      if (sectorName === "Consumer Disc.") {
        return ["Consumer Discretionary", "Consumer", "Retail", "Apparel", "Footwear", "Consumer Durables"].includes(stock.sector);
      }
      return stock.sector === sectorName;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

const BANK_SYMBOLS = new Set([
  "HDFCBANK", "ICICIBANK", "SBIN", "AXISBANK", "KOTAKBANK", "INDUSINDBK",
  "BANKBARODA", "PNB", "CANBK", "UNIONBANK", "IDFCFIRSTB", "FEDERALBNK",
  "BANDHANBNK", "AUBANK", "RBLBANK", "YESBANK", "IDBI", "MAHABANK",
  "CENTRALBK", "UCOBANK", "INDIANB", "IOB",
]);

const PSU_BANK_SYMBOLS = new Set([
  "SBIN", "BANKBARODA", "PNB", "CANBK", "UNIONBANK", "IDBI", "MAHABANK",
  "CENTRALBK", "UCOBANK", "INDIANB", "IOB",
]);

function getSectorFilter(sectorName: string) {
  if (sectorName === "Banks" || sectorName === "PSU Bank") return "Financials";
  if (sectorName === "Consumer Disc.") return "Consumer Discretionary";
  return sectorName;
}
