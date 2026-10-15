import { createFileRoute } from "@tanstack/react-router";
import { Globe2, TrendingUp, TrendingDown } from "lucide-react";
import { useLiveQuotes } from "@/lib/live-data";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/global")({
  head: () => ({
    meta: [
      { title: "Global Markets \u2014 NOVA INSIGHTS" },
      { name: "description", content: "World indices, commodities and currencies at a glance." },
      { property: "og:title", content: "Global Markets \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "World indices, commodities and currencies at a glance." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/global" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Global Markets \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "World indices, commodities and currencies at a glance." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/global" }],
  }),
  head: () => ({
    meta: [
      { title: "Global Markets & Commodities — Nova Insights" },
      { name: "description", content: "Live global indices, currencies and commodities relevant to Indian traders." },
    ],
  }),
  component: GlobalPage,
});

const GROUPS = {
  "US Indices": [
    { s: "^GSPC", n: "S&P 500" },
    { s: "^DJI", n: "Dow Jones" },
    { s: "^IXIC", n: "Nasdaq" },
    { s: "^RUT", n: "Russell 2000" },
  ],
  "Asia": [
    { s: "^N225", n: "Nikkei 225" },
    { s: "^HSI", n: "Hang Seng" },
    { s: "000001.SS", n: "Shanghai Comp" },
    { s: "^KS11", n: "KOSPI" },
  ],
  "Europe": [
    { s: "^FTSE", n: "FTSE 100" },
    { s: "^GDAXI", n: "DAX" },
    { s: "^FCHI", n: "CAC 40" },
    { s: "^STOXX50E", n: "Euro Stoxx 50" },
  ],
  "Currencies": [
    { s: "INR=X", n: "USD / INR" },
    { s: "EURINR=X", n: "EUR / INR" },
    { s: "GBPINR=X", n: "GBP / INR" },
    { s: "JPYINR=X", n: "JPY / INR" },
  ],
  "Commodities": [
    { s: "GC=F", n: "Gold (COMEX)" },
    { s: "SI=F", n: "Silver" },
    { s: "CL=F", n: "Crude WTI" },
    { s: "BZ=F", n: "Brent Crude" },
    { s: "NG=F", n: "Natural Gas" },
    { s: "HG=F", n: "Copper" },
  ],
  "Crypto": [
    { s: "BTC-USD", n: "Bitcoin" },
    { s: "ETH-USD", n: "Ethereum" },
    { s: "SOL-USD", n: "Solana" },
  ],
};

function GlobalPage() {
  const allSyms = Object.values(GROUPS).flat().map((r) => r.s);
  const { data, loading } = useLiveQuotes(allSyms, 30000);

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2">
          <Globe2 className="size-7 text-primary" /> Global Markets & Commodities
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live cross-asset quotes that move Indian equities — refreshed every 30 seconds.
        </p>
      </header>

      {Object.entries(GROUPS).map(([label, rows]) => (
        <section key={label}>
          <h2 className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-2">{label}</h2>
          <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {rows.map((r) => {
              const q = data[r.s];
              const up = (q?.changePct ?? 0) >= 0;
              return (
                <Card key={r.s} className="glass-panel p-4">
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{r.n}</div>
                  <div className="mt-1 font-mono text-xl font-bold">
                    {q ? q.price.toLocaleString("en-US", { maximumFractionDigits: 2 }) : (loading ? "…" : "—")}
                  </div>
                  {q && (
                    <div className={`mt-1 flex items-center gap-1 text-xs font-mono ${up ? "text-bull" : "text-bear"}`}>
                      {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                      {up ? "+" : ""}{q.change.toFixed(2)} ({up ? "+" : ""}{q.changePct.toFixed(2)}%)
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
