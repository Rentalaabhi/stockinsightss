import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck2, Rocket, TrendingUp, TrendingDown, Building2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/ipo")({
  head: () => ({
    meta: [
      { title: "IPO Center — Nova Insights" },
      { name: "description", content: "Upcoming, live and recently listed IPOs on NSE and BSE with GMP and subscription tracker." },
    ],
  }),
  component: IPOPage,
});

type Upcoming = {
  name: string; symbol: string; exchange: "NSE" | "BSE" | "NSE+BSE";
  open: string; close: string; listing: string;
  priceBand: string; lotSize: number; issueSize: string;
  gmp: number; subscription?: undefined;
};
type Live = {
  name: string; symbol: string; exchange: "NSE" | "BSE" | "NSE+BSE";
  open: string; close: string;
  priceBand: string; lotSize: number; issueSize: string;
  gmp: number;
  subscription: { retail: number; nii: number; qib: number; overall: number };
};
type Recent = {
  name: string; symbol: string; listedOn: string;
  issuePrice: number; listPrice: number; ltp: number;
  listGain: number; currentGain: number;
};

const UPCOMING: Upcoming[] = [
  { name: "Aequs Precision", symbol: "AEQUS", exchange: "NSE+BSE", open: "08 Jul 2026", close: "10 Jul 2026", listing: "15 Jul 2026", priceBand: "₹482 - ₹506", lotSize: 29, issueSize: "₹920 Cr", gmp: 78 },
  { name: "Sattva Realtors", symbol: "SATTVA", exchange: "NSE+BSE", open: "09 Jul 2026", close: "11 Jul 2026", listing: "16 Jul 2026", priceBand: "₹610 - ₹642", lotSize: 23, issueSize: "₹4,200 Cr", gmp: 122 },
  { name: "Zeta Bharat Semiconductor", symbol: "ZBSEMI", exchange: "NSE", open: "14 Jul 2026", close: "16 Jul 2026", listing: "21 Jul 2026", priceBand: "₹1,180 - ₹1,240", lotSize: 12, issueSize: "₹6,800 Cr", gmp: 340 },
  { name: "Fintellect Capital", symbol: "FNTLC", exchange: "NSE+BSE", open: "15 Jul 2026", close: "17 Jul 2026", listing: "22 Jul 2026", priceBand: "₹210 - ₹224", lotSize: 66, issueSize: "₹1,150 Cr", gmp: 12 },
];

const LIVE: Live[] = [
  { name: "Ola Krutrim AI", symbol: "KRUTRIM", exchange: "NSE+BSE", open: "01 Jul 2026", close: "03 Jul 2026", priceBand: "₹840 - ₹882", lotSize: 17, issueSize: "₹12,500 Cr", gmp: 214, subscription: { retail: 8.4, nii: 42.1, qib: 96.7, overall: 61.2 } },
  { name: "Godrej Aerospace", symbol: "GODAERO", exchange: "NSE+BSE", open: "02 Jul 2026", close: "04 Jul 2026", priceBand: "₹1,410 - ₹1,485", lotSize: 10, issueSize: "₹3,800 Cr", gmp: 168, subscription: { retail: 3.2, nii: 14.8, qib: 22.3, overall: 15.6 } },
];

const RECENT: Recent[] = [
  { name: "Bharat Quantum", symbol: "BQUANT", listedOn: "24 Jun 2026", issuePrice: 720, listPrice: 995, ltp: 1148, listGain: 38.19, currentGain: 59.44 },
  { name: "Adani Green Hydrogen", symbol: "AGHYDRO", listedOn: "20 Jun 2026", issuePrice: 1450, listPrice: 1642, ltp: 1512, listGain: 13.24, currentGain: 4.28 },
  { name: "Swiggy Instamart", symbol: "SWGYMART", listedOn: "17 Jun 2026", issuePrice: 512, listPrice: 481, ltp: 458, listGain: -6.05, currentGain: -10.55 },
  { name: "Reliance Retail Digital", symbol: "RRDIGI", listedOn: "12 Jun 2026", issuePrice: 890, listPrice: 1120, ltp: 1345, listGain: 25.84, currentGain: 51.12 },
];

function IPOPage() {
  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2">
          <Rocket className="size-7 text-primary" /> IPO Center
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track upcoming issues, live subscription and post-listing performance across NSE & BSE.
        </p>
      </header>

      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3 flex items-center gap-2">
          <span className="size-2 rounded-full bg-bull animate-pulse" /> Currently Open
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {LIVE.map((l) => (
            <Card key={l.symbol} className="glass-panel p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-lg font-bold flex items-center gap-2">
                    <Building2 className="size-4 text-primary" /> {l.name}
                  </div>
                  <div className="text-xs text-muted-foreground font-mono">{l.symbol} · {l.exchange}</div>
                </div>
                <Badge className="bg-bull/20 text-bull border-bull/30">GMP ₹{l.gmp}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <MicroStat label="Band" value={l.priceBand} />
                <MicroStat label="Lot" value={String(l.lotSize)} />
                <MicroStat label="Size" value={l.issueSize} />
              </div>
              <div className="space-y-2">
                {(["retail", "nii", "qib", "overall"] as const).map((k) => (
                  <div key={k}>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="uppercase tracking-wider text-muted-foreground">{k === "nii" ? "HNI/NII" : k}</span>
                      <span className="font-mono font-semibold">{l.subscription[k].toFixed(2)}x</span>
                    </div>
                    <Progress value={Math.min(100, l.subscription[k] * 5)} className="h-1.5" />
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-muted-foreground">Closes {l.close}</div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3 flex items-center gap-2">
          <CalendarCheck2 className="size-4" /> Upcoming
        </h2>
        <div className="glass-panel rounded-2xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="p-3">Company</th>
                <th>Dates</th>
                <th>Price Band</th>
                <th>Lot</th>
                <th>Size</th>
                <th className="text-right pr-4">GMP</th>
              </tr>
            </thead>
            <tbody>
              {UPCOMING.map((u) => (
                <tr key={u.symbol} className="border-b border-border/20 hover:bg-muted/20">
                  <td className="p-3">
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-xs text-muted-foreground font-mono">{u.symbol} · {u.exchange}</div>
                  </td>
                  <td className="text-xs">
                    <div>Open {u.open}</div>
                    <div className="text-muted-foreground">Close {u.close}</div>
                    <div className="text-muted-foreground">List {u.listing}</div>
                  </td>
                  <td className="font-mono text-xs">{u.priceBand}</td>
                  <td className="font-mono text-xs">{u.lotSize}</td>
                  <td className="font-mono text-xs">{u.issueSize}</td>
                  <td className="text-right pr-4 font-mono font-semibold text-bull">₹{u.gmp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Recently Listed</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {RECENT.map((r) => {
            const upCur = r.currentGain >= 0;
            return (
              <Card key={r.symbol} className="glass-panel p-4">
                <div className="font-semibold truncate">{r.name}</div>
                <div className="text-xs text-muted-foreground font-mono mb-3">{r.symbol} · {r.listedOn}</div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Issue → List</span>
                  <span className={`font-mono ${r.listGain >= 0 ? "text-bull" : "text-bear"}`}>{r.listGain >= 0 ? "+" : ""}{r.listGain.toFixed(2)}%</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-muted-foreground">Issue → LTP</span>
                  <span className={`font-mono font-bold ${upCur ? "text-bull" : "text-bear"} flex items-center gap-1`}>
                    {upCur ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                    {upCur ? "+" : ""}{r.currentGain.toFixed(2)}%
                  </span>
                </div>
                <div className="mt-3 text-[11px] font-mono text-muted-foreground flex justify-between">
                  <span>₹{r.issuePrice}</span>
                  <span>→ ₹{r.listPrice}</span>
                  <span>→ <b className="text-foreground">₹{r.ltp}</b></span>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function MicroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-lg p-2">
      <div className="text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="font-mono text-xs font-semibold mt-0.5">{value}</div>
    </div>
  );
}
