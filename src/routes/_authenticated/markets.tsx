import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { INDICES, STOCKS, SECTORS, fmtCr, fmtINR } from "@/lib/market-data";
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
import { ArrowUpRight, Loader2, TrendingUp, TrendingDown, Search } from "lucide-react";

type Constituent = {
  symbol: string;
  name: string;
  exchange: "NSE" | "BSE";
  industry?: string;
  isin?: string;
  securityCode?: string;
};

type ConstituentList = {
  key: string;
  indexName: string;
  provider: "NSE Indices" | "BSE";
  sourceUrl: string;
  sourceNote: string;
  sourceAsOf: string | null;
  fetchedAt: string;
  constituents: Constituent[];
  hasConstituents: boolean;
};

const INDEX_KEYS_BY_SYMBOL: Record<string, string> = {
  NIFTY: "NIFTY50",
  SENSEX: "SENSEX",
  BANKNIFTY: "BANKNIFTY",
  FINNIFTY: "FINNIFTY",
  MIDCPNIFTY: "MIDCPNIFTY",
  INDIAVIX: "INDIAVIX",
};

const SECTOR_INDEX_KEYS: Record<string, string> = {
  IT: "NIFTY_IT",
  Banks: "BANKNIFTY",
  Auto: "NIFTY_AUTO",
  Pharma: "NIFTY_PHARMA",
  FMCG: "NIFTY_FMCG",
  Energy: "NIFTY_ENERGY",
  Metals: "NIFTY_METAL",
  Realty: "NIFTY_REALTY",
  Telecom: "NIFTY500_TELECOM",
  "Capital Goods": "NIFTY500_CAPITAL_GOODS",
  "Consumer Disc.": "NIFTY500_CONSUMER",
  "PSU Bank": "NIFTY_PSU_BANK",
};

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
  const [selectedIndex, setSelectedIndex] = useState<{ key: string; label: string } | null>(null);
  const [constituentData, setConstituentData] = useState<ConstituentList | null>(null);
  const [constituentStatus, setConstituentStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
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

  async function openConstituents(key: string, label: string) {
    setSelectedIndex({ key, label });
    setConstituentData(null);
    setConstituentStatus("loading");
    try {
      const response = await fetch(`/api/public/constituents?index=${encodeURIComponent(key)}`);
      if (!response.ok) throw new Error("Official constituent source unavailable");
      const result = await response.json() as ConstituentList;
      setConstituentData(result);
      setConstituentStatus("ready");
    } catch {
      setConstituentStatus("error");
    }
  }

  function closeConstituents(open: boolean) {
    if (!open) {
      setSelectedIndex(null);
      setConstituentStatus("idle");
    }
  }

  return (
    <Sheet
      open={selectedIndex !== null}
      onOpenChange={closeConstituents}
    >
    <div className="space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Markets</h1>
          <p className="text-sm text-muted-foreground">Live indices, sectors and constituents across NSE & BSE.</p>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
        {INDICES.map((i) => {
          const indexKey = INDEX_KEYS_BY_SYMBOL[i.symbol];
          return (
            <Button
              key={i.symbol}
              type="button"
              variant="ghost"
              aria-label={`View ${i.name} constituents`}
              onClick={() => {
                if (indexKey) void openConstituents(indexKey, i.name);
              }}
              className="glass-panel h-auto min-w-0 w-full flex-col items-start justify-start gap-0 whitespace-normal p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="text-xs uppercase tracking-wider text-muted-foreground">{i.name}</span>
              <span className="mt-1 font-display text-xl font-bold">{i.value.toLocaleString("en-IN")}</span>
              <span className={`mt-1 flex items-center gap-1 text-xs font-medium ${i.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {i.change >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                {i.change >= 0 ? "+" : ""}{i.change.toFixed(2)} ({i.changePct.toFixed(2)}%)
              </span>
            </Button>
          );
        })}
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
                aria-label={`View official ${s.name} constituents`}
                onClick={() => {
                  const indexKey = SECTOR_INDEX_KEYS[s.name];
                  if (indexKey) void openConstituents(indexKey, s.name);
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
        <SheetTitle>{constituentData?.indexName ?? selectedIndex?.label ?? "Index constituents"}</SheetTitle>
        <SheetDescription>
          Official current constituents. Select a stock to open its analysis page.
        </SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {constituentStatus === "loading" && (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading official constituents…
          </div>
        )}
        {constituentStatus === "error" && (
          <div className="py-10 text-center">
            <p className="font-medium">Official constituent data is temporarily unavailable.</p>
            <p className="mt-1 text-sm text-muted-foreground">Please try again in a moment.</p>
            {selectedIndex && (
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => void openConstituents(selectedIndex.key, selectedIndex.label)}
              >
                Retry
              </Button>
            )}
          </div>
        )}
        {constituentStatus === "ready" && constituentData && (
          constituentData.hasConstituents ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-y py-3 text-xs text-muted-foreground">
                <span>{constituentData.constituents.length} constituents · {constituentData.provider}</span>
                <span>{constituentData.sourceAsOf ? `Source as of ${constituentData.sourceAsOf}` : `Checked ${constituentData.fetchedAt}`}</span>
                <a href={constituentData.sourceUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  Official source
                </a>
              </div>
              {constituentData.sourceNote.includes("NIFTY 500 constituents filtered") && (
                <p className="mb-3 text-xs text-muted-foreground">{constituentData.sourceNote}</p>
              )}
              <div className="divide-y divide-border/60">
                {constituentData.constituents.map((stock) => (
                  <div key={`${stock.exchange}-${stock.symbol}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4">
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
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">{stock.exchange}</Badge>
                        {stock.industry && <Badge variant="outline" className="text-[10px]">{stock.industry}</Badge>}
                        {stock.securityCode && <span className="text-xs text-muted-foreground">BSE code {stock.securityCode}</span>}
                      </div>
                    </div>
                    <Link
                      to="/stock/$symbol"
                      params={{ symbol: stock.symbol }}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      Open analysis <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="py-10 text-center">
              <p className="font-medium">No stock constituents</p>
              <p className="mt-1 text-sm text-muted-foreground">{constituentData.sourceNote}</p>
            </div>
          )
        )}
      </div>
    </SheetContent>
    </Sheet>
  );
}

function getSectorFilter(sectorName: string) {
  if (sectorName === "Banks" || sectorName === "PSU Bank") return "Financials";
  if (sectorName === "Consumer Disc.") return "Consumer Discretionary";
  return sectorName;
}
