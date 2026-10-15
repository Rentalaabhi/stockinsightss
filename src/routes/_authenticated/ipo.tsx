import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarCheck2, Rocket, Building2, Loader2, AlertTriangle, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/ipo")({
  head: () => ({
    meta: [
      { title: "Live IPO Center \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Current and upcoming NSE IPOs with price bands, lot sizes and subscription." },
      { property: "og:title", content: "Live IPO Center \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Current and upcoming NSE IPOs with price bands, lot sizes and subscription." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/ipo" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Live IPO Center \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Current and upcoming NSE IPOs with price bands, lot sizes and subscription." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/ipo" }],
  }),
  head: () => ({
    meta: [
      { title: "IPO Center — Nova Insights" },
      { name: "description", content: "Live upcoming, current and recently listed IPOs on NSE and BSE." },
    ],
  }),
  component: IPOPage,
});

type IpoRaw = {
  symbol?: string;
  companyName?: string;
  series?: string;
  status?: string;
  issueStartDate?: string;
  issueEndDate?: string;
  bidStartDate?: string;
  bidEndDate?: string;
  listingDate?: string;
  isBse?: string;
  isNse?: string;
  issueSize?: string;
  issuePrice?: string;
  lotSize?: number | string;
  sharesOffered?: string;
  sharesBid?: string;
  subscribedTimes?: string;
  category?: "MAINBOARD" | "SME";
};

type IpoResp = { current: IpoRaw[]; upcoming: IpoRaw[]; past: IpoRaw[]; ts?: number; error?: string };

function fmtDate(s?: string) {
  if (!s || s === "-") return "—";
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function parseBand(s?: string): { lo: number; hi: number } {
  if (!s) return { lo: 0, hi: 0 };
  const nums = (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!nums.length) return { lo: 0, hi: 0 };
  return { lo: Math.min(...nums), hi: Math.max(...nums) };
}

function exchange(r: IpoRaw) {
  const nse = r.isNse === "Yes" || r.isNse === "yes" || r.isNse === "1";
  const bse = r.isBse === "Yes" || r.isBse === "yes" || r.isBse === "1";
  if (nse && bse) return "NSE + BSE";
  if (nse) return "NSE";
  if (bse) return "BSE";
  return r.category === "SME" ? "SME" : "—";
}

function fmtCr(sharesStr?: string, priceHi?: number) {
  const sh = sharesStr ? Number(sharesStr) : 0;
  if (!sh) return "—";
  if (priceHi) {
    const cr = (sh * priceHi) / 1e7;
    return `₹${cr.toFixed(1)} Cr`;
  }
  return `${sh.toLocaleString("en-IN")} sh`;
}


function IPOPage() {
  const [data, setData] = useState<IpoResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const r = await fetch("/api/public/ipo");
        const j = (await r.json()) as IpoResp;
        setData(j);
        setErr(j.error ?? null);
      } catch (e) {
        setErr((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
    const t = setInterval(load, 10 * 60_000);
    return () => clearInterval(t);
  }, []);

  const current = data?.current ?? [];
  const upcoming = data?.upcoming ?? [];
  const past = (data?.past ?? []).slice(0, 8);

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Rocket className="size-7 text-primary" /> IPO Center
            {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live data from NSE India — currently open, upcoming and recently concluded issues.
          </p>
        </div>
        {data?.ts && (
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Updated {new Date(data.ts).toLocaleTimeString("en-IN")}
          </span>
        )}
      </header>

      {err && (
        <div className="glass rounded-xl p-3.5 border border-bear/40 text-sm flex items-center gap-2">
          <AlertTriangle className="size-4 text-bear" /> NSE IPO feed error: <span className="font-mono">{err}</span>
        </div>
      )}

      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3 flex items-center gap-2">
          <span className="size-2 rounded-full bg-bull animate-pulse" /> Currently Open ({current.length})
        </h2>
        {current.length === 0 && !loading ? (
          <Card className="glass-panel p-6 text-sm text-muted-foreground text-center">
            No IPO currently open for subscription.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {current.map((l, i) => {
              const { hi: upper } = parseBand(l.issuePrice);
              const lot = typeof l.lotSize === "string" ? parseFloat(l.lotSize) : (l.lotSize ?? 0);
              const minInv = upper && lot ? Math.round(upper * lot) : 0;
              const subs = l.subscribedTimes ? `${Number(l.subscribedTimes).toFixed(2)}x` : null;
              return (
              <Card key={l.symbol ?? i} className="glass-panel p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold flex items-center gap-2">
                      <Building2 className="size-4 text-primary shrink-0" />
                      <span className="truncate">{l.companyName ?? l.symbol}</span>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {l.symbol} · {exchange(l)}{l.series ? ` · ${l.series}` : ""}{l.status ? ` · ${l.status}` : ""}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge className="bg-bull/20 text-bull border-bull/30">LIVE</Badge>
                    {subs && <span className="text-[10px] font-mono text-bull">{subs} subscribed</span>}
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <MicroStat label="Price Band" value={l.issuePrice ? l.issuePrice.replace(/Rs\.?/gi, "₹") : "TBA"} />
                  <MicroStat label="Lot Size" value={lot ? String(lot) : "TBA"} />
                  <MicroStat label="Min Invest" value={minInv ? `₹${minInv.toLocaleString("en-IN")}` : "TBA"} />
                  <MicroStat label="Issue Size" value={fmtCr(l.issueSize, upper)} />
                </div>
                {(l.sharesOffered || l.sharesBid) && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <MicroStat label="Shares Offered" value={l.sharesOffered ? Number(l.sharesOffered).toLocaleString("en-IN") : "—"} />
                    <MicroStat label="Shares Bid" value={l.sharesBid ? Number(l.sharesBid).toLocaleString("en-IN") : "—"} />
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2 text-[11px] text-muted-foreground">
                  <div><span className="uppercase tracking-widest text-[9px]">Opens</span><br /><span className="text-foreground font-mono">{fmtDate(l.issueStartDate ?? l.bidStartDate)}</span></div>
                  <div><span className="uppercase tracking-widest text-[9px]">Closes</span><br /><span className="text-foreground font-mono">{fmtDate(l.issueEndDate ?? l.bidEndDate)}</span></div>
                  <div><span className="uppercase tracking-widest text-[9px]">Lists</span><br /><span className="text-foreground font-mono">{fmtDate(l.listingDate)}</span></div>
                </div>
                {!l.issuePrice && (
                  <div className="text-[10px] text-muted-foreground italic">
                    Band / lot not published in NSE JSON feed for this {l.category === "SME" ? "SME " : ""}issue — see NSE page for full RHP.
                  </div>
                )}
                {l.symbol && (
                  <a
                    href={`https://www.nseindia.com/market-data/all-upcoming-issues-ipo`}
                    target="_blank" rel="noreferrer"
                    className="flex items-center gap-1 text-[11px] text-primary hover:underline pt-1"
                  >
                    Apply / details on NSE <ExternalLink className="size-3" />
                  </a>
                )}
              </Card>
              );
            })}
          </div>
        )}

      </section>

      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3 flex items-center gap-2">
          <CalendarCheck2 className="size-4" /> Upcoming ({upcoming.length})
        </h2>
        {upcoming.length === 0 && !loading ? (
          <Card className="glass-panel p-6 text-sm text-muted-foreground text-center">
            No upcoming mainboard IPO announcements on NSE right now.
          </Card>
        ) : (
          <div className="glass-panel rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="p-3">Company</th>
                  <th>Exchange</th>
                  <th>Open</th>
                  <th>Close</th>
                  <th>Price Band</th>
                  <th>Lot</th>
                  <th className="text-right pr-4">Shares Offered</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((u, i) => (
                  <tr key={u.symbol ?? i} className="border-b border-border/20 hover:bg-muted/20">
                    <td className="p-3">
                      <div className="font-semibold">{u.companyName ?? u.symbol}</div>
                      <div className="text-xs text-muted-foreground font-mono">{u.symbol}</div>
                    </td>
                    <td className="text-xs">{exchange(u)}</td>
                    <td className="text-xs font-mono">{fmtDate(u.issueStartDate ?? u.bidStartDate)}</td>
                    <td className="text-xs font-mono">{fmtDate(u.issueEndDate ?? u.bidEndDate)}</td>
                    <td className="font-mono text-xs">{u.issuePrice ? `₹${u.issuePrice}` : "—"}</td>
                    <td className="font-mono text-xs">{u.lotSize ?? "—"}</td>
                    <td className="text-right pr-4 font-mono text-xs">{u.issueSize ? Number(u.issueSize).toLocaleString("en-IN") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Recently Concluded</h2>
        {past.length === 0 && !loading ? (
          <Card className="glass-panel p-6 text-sm text-muted-foreground text-center">
            No recent listings data available.
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {past.map((r, i) => (
              <Card key={r.symbol ?? i} className="glass-panel p-4">
                <div className="font-semibold truncate">{r.companyName ?? r.symbol}</div>
                <div className="text-xs text-muted-foreground font-mono mb-3">
                  {r.symbol} · Listed {fmtDate(r.listingDate)}
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Issue Price</span>
                  <span className="font-mono">{r.issuePrice ? `₹${r.issuePrice}` : "—"}</span>
                </div>
                <div className="flex justify-between text-xs mt-1">
                  <span className="text-muted-foreground">Shares</span>
                  <span className="font-mono">{r.issueSize ? Number(r.issueSize).toLocaleString("en-IN") : "—"}</span>
                </div>
                {r.symbol && (
                  <a
                    href={`https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(r.symbol)}`}
                    target="_blank" rel="noreferrer"
                    className="mt-3 flex items-center gap-1 text-[11px] text-primary hover:underline"
                  >
                    View on NSE <ExternalLink className="size-3" />
                  </a>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <p className="text-[11px] text-muted-foreground text-center">
        Source: NSE India public IPO feed · Refreshes every 10 minutes.
      </p>
    </div>
  );
}

function MicroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-lg p-2">
      <div className="text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="font-mono text-xs font-semibold mt-0.5 truncate">{value}</div>
    </div>
  );
}

