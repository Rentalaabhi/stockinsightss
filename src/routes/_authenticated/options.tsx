import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, Flame, Loader2, TrendingDown, TrendingUp } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/options")({
  head: () => ({
    meta: [
      { title: "Options Chain & Max Pain \u2014 NOVA INSIGHTS" },
      { name: "description", content: "NSE option chain with PCR, OI heatmap and max pain analysis." },
      { property: "og:title", content: "Options Chain & Max Pain \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "NSE option chain with PCR, OI heatmap and max pain analysis." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/options" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Options Chain & Max Pain \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "NSE option chain with PCR, OI heatmap and max pain analysis." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/options" }],
  }),
  head: () => ({ meta: [{ title: "Options Pain — Nova Insights" }] }),
  component: OptionsPage,
});

type Row = {
  strike: number;
  callOI: number; callChgOI: number; callIV: number; callLtp: number;
  putOI: number;  putChgOI: number;  putIV: number;  putLtp: number;
};
type ChainResp = {
  symbol: string; underlying: number; expiry: string; expiries: string[];
  rows: Row[]; ts: number; error?: string;
};

const UNIVERSE = ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY",
  "RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK", "SBIN", "TATAMOTORS", "ADANIENT"];

function maxPain(rows: Row[]) {
  let best = rows[0]?.strike ?? 0, bestVal = Infinity;
  for (const r of rows) {
    let total = 0;
    for (const x of rows) {
      total += Math.max(0, r.strike - x.strike) * x.callOI;
      total += Math.max(0, x.strike - r.strike) * x.putOI;
    }
    if (total < bestVal) { bestVal = total; best = r.strike; }
  }
  return best;
}

function OptionsPage() {
  const [symbol, setSymbol] = useState("NIFTY");
  const [data, setData] = useState<ChainResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drill, setDrill] = useState<Row | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const r = await fetch(`/api/public/options?symbol=${symbol}&_=${Date.now()}`);
        const j = (await r.json()) as ChainResp;
        if (cancelled) return;
        if (j.error || !j.rows) { setError(j.error || "No data"); setData(null); }
        else setData(j);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    const t = setInterval(load, 60_000);
    return () => { cancelled = true; clearInterval(t); };
  }, [symbol, reloadKey]);

  const rows = data?.rows ?? [];
  const spot = data?.underlying ?? 0;
  const pcr = useMemo(() => {
    const tc = rows.reduce((s, r) => s + r.callOI, 0);
    const tp = rows.reduce((s, r) => s + r.putOI, 0);
    return tc ? +(tp / tc).toFixed(2) : 0;
  }, [rows]);
  const mp = useMemo(() => (rows.length ? maxPain(rows) : 0), [rows]);
  const supportRes = useMemo(() => {
    if (!rows.length) return { support: 0, resistance: 0 };
    const support = [...rows].sort((a, b) => b.putOI - a.putOI)[0];
    const resistance = [...rows].sort((a, b) => b.callOI - a.callOI)[0];
    return { support: support.strike, resistance: resistance.strike };
  }, [rows]);

  const chartData = rows.map((r) => ({ strike: r.strike, Call: -r.callOI, Put: r.putOI }));
  const ivData = rows.filter((r) => r.callIV > 0 || r.putIV > 0)
    .map((r) => ({ strike: r.strike, Call: r.callIV, Put: r.putIV }));

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Flame className="size-7 text-primary" /> Options Pain
            {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live NSE option chain · Max-pain · PCR · IV skew · Expiry <b>{data?.expiry ?? "—"}</b>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {UNIVERSE.map((s) => (
            <Button key={s} variant={symbol === s ? "default" : "outline"} size="sm"
              onClick={() => setSymbol(s)}
              className={symbol === s ? "bg-primary text-primary-foreground" : "bg-card/40 border-border/60"}>
              {s}
            </Button>
          ))}
        </div>
      </div>

      {error && (
        <div className="glass rounded-xl p-4 border border-bear/40 text-sm flex items-center gap-2 flex-wrap">
          <AlertTriangle className="size-4 text-bear" />
          NSE option-chain fetch failed: <span className="font-mono">{error}</span>
          <span className="text-muted-foreground">NSE occasionally rate-limits proxies.</span>
          <Button size="sm" variant="outline" className="ml-auto" onClick={() => setReloadKey((k) => k + 1)}>
            <Loader2 className={`size-3.5 mr-1 ${loading ? "animate-spin" : ""}`} /> Retry now
          </Button>
        </div>
      )}

      {!data && !error && (
        <div className="glass rounded-xl p-10 text-center text-muted-foreground text-sm">
          <Loader2 className="size-6 mx-auto animate-spin text-primary mb-2" /> Fetching live option chain from NSE…
        </div>
      )}

      {data && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Kpi label="Spot" value={spot.toLocaleString("en-IN", { maximumFractionDigits: 2 })} />
            <Kpi label="Max Pain" value={mp.toLocaleString("en-IN")} accent />
            <Kpi label="PCR (OI)" value={pcr.toString()} hint={pcr > 1 ? "Bullish bias" : "Bearish bias"} good={pcr > 1} />
            <Kpi label="Strong Support" value={supportRes.support.toLocaleString("en-IN")} good />
            <Kpi label="Strong Resistance" value={supportRes.resistance.toLocaleString("en-IN")} bad />
          </div>

          {/* OI Heatmap */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Activity className="size-4 text-primary" /> Open Interest by Strike
              </h2>
              <div className="text-xs text-muted-foreground">Calls (left, red) · Puts (right, green) · Max-pain dashed</div>
            </div>
            <div className="h-[420px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" tickFormatter={(v) => Math.abs(v / 1000).toFixed(0) + "k"} stroke="#64748b" fontSize={11} />
                  <YAxis type="category" dataKey="strike" stroke="#64748b" fontSize={11} width={80} />
                  <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }}
                    formatter={(v: number) => Math.abs(v).toLocaleString("en-IN")} />
                  <ReferenceLine y={mp} stroke="hsl(var(--accent))" strokeDasharray="4 4" label={{ value: "Max Pain", fill: "hsl(var(--accent))", fontSize: 10 }} />
                  <Bar dataKey="Call" fill="hsl(var(--bear))" radius={[4, 0, 0, 4]} />
                  <Bar dataKey="Put" fill="hsl(var(--bull))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* IV Skew */}
          <div className="grid lg:grid-cols-[1.2fr_1fr] gap-5">
            <div className="glass rounded-2xl p-5">
              <h2 className="font-display text-lg font-semibold mb-2">IV Skew (Volatility Smile)</h2>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ivData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="strike" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => v + "%"} domain={["dataMin - 1", "dataMax + 1"]} />
                    <Tooltip contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="Call" stroke="hsl(var(--bear))" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Put" stroke="hsl(var(--bull))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass rounded-2xl p-5">
              <h2 className="font-display text-lg font-semibold mb-3">AI Read</h2>
              <ul className="space-y-2.5 text-sm">
                <li className="flex gap-2"><Badge variant="outline" className="border-primary/40 text-primary">PCR</Badge>
                  <span>{pcr > 1.2 ? "Heavy put writing — bullish bias." : pcr < 0.8 ? "Heavy call writing — bearish bias." : "Balanced positioning — range expected."}</span></li>
                <li className="flex gap-2"><Badge variant="outline" className="border-accent/40 text-accent">Max Pain</Badge>
                  <span>Expiry magnet at <b>{mp.toLocaleString("en-IN")}</b> ({spot ? (((mp - spot) / spot) * 100).toFixed(2) : "0"}% from spot).</span></li>
                <li className="flex gap-2"><Badge variant="outline" className="border-bull/40 text-bull">Support</Badge>
                  <span>Highest put OI at <b>{supportRes.support.toLocaleString("en-IN")}</b>.</span></li>
                <li className="flex gap-2"><Badge variant="outline" className="border-bear/40 text-bear">Resistance</Badge>
                  <span>Highest call OI at <b>{supportRes.resistance.toLocaleString("en-IN")}</b>.</span></li>
              </ul>
            </div>
          </div>

          {/* Chain table */}
          <div className="glass rounded-2xl p-5 overflow-x-auto">
            <h2 className="font-display text-lg font-semibold mb-3">Option Chain · Expiry {data.expiry} <span className="text-xs font-normal text-muted-foreground ml-2">Click any strike to drill down</span></h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 text-right">Call OI</th>
                  <th className="py-2 text-right">Chg OI</th>
                  <th className="py-2 text-right">Call IV</th>
                  <th className="py-2 text-right">Call LTP</th>
                  <th className="py-2 text-center">Strike</th>
                  <th className="py-2 text-right">Put LTP</th>
                  <th className="py-2 text-right">Put IV</th>
                  <th className="py-2 text-right">Chg OI</th>
                  <th className="py-2 text-right">Put OI</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const step = spot > 20000 ? 100 : spot > 5000 ? 50 : spot > 1000 ? 25 : 10;
                  const atm = Math.abs(r.strike - spot) < step;
                  return (
                    <tr key={r.strike} onClick={() => setDrill(r)} className={`border-b border-border/20 ${atm ? "bg-primary/5" : ""} hover:bg-primary/10 cursor-pointer transition-colors`}>
                      <td className="py-2 pr-3 text-right font-mono text-bear/90">{r.callOI.toLocaleString("en-IN")}</td>
                      <td className={`py-2 pr-3 text-right font-mono ${r.callChgOI >= 0 ? "text-bull/80" : "text-bear/80"}`}>{r.callChgOI.toLocaleString("en-IN")}</td>
                      <td className="py-2 pr-3 text-right font-mono text-muted-foreground">{r.callIV.toFixed(2)}%</td>
                      <td className="py-2 pr-3 text-right font-mono">{r.callLtp.toFixed(2)}</td>
                      <td className={`py-2 text-center font-mono font-bold ${atm ? "text-primary" : ""}`}>{r.strike.toLocaleString("en-IN")}</td>
                      <td className="py-2 pl-3 text-right font-mono">{r.putLtp.toFixed(2)}</td>
                      <td className="py-2 pl-3 text-right font-mono text-muted-foreground">{r.putIV.toFixed(2)}%</td>
                      <td className={`py-2 pl-3 text-right font-mono ${r.putChgOI >= 0 ? "text-bull/80" : "text-bear/80"}`}>{r.putChgOI.toLocaleString("en-IN")}</td>
                      <td className="py-2 pl-3 text-right font-mono text-bull/90">{r.putOI.toLocaleString("en-IN")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <StrikeDrawer row={drill} spot={spot} rows={rows} onClose={() => setDrill(null)} />
    </div>
  );
}

function StrikeDrawer({ row, spot, rows, onClose }: { row: Row | null; spot: number; rows: Row[]; onClose: () => void }) {
  const totalCallOI = rows.reduce((s, r) => s + r.callOI, 0);
  const totalPutOI = rows.reduce((s, r) => s + r.putOI, 0);
  if (!row) return (
    <Sheet open={false} onOpenChange={() => onClose()}><SheetContent /></Sheet>
  );
  const strikePCR = row.callOI ? +(row.putOI / row.callOI).toFixed(2) : 0;
  const callShare = totalCallOI ? (row.callOI / totalCallOI) * 100 : 0;
  const putShare = totalPutOI ? (row.putOI / totalPutOI) * 100 : 0;
  const moneyness = row.strike < spot ? "ITM Call · OTM Put" : row.strike > spot ? "OTM Call · ITM Put" : "ATM";
  const distPct = spot ? (((row.strike - spot) / spot) * 100).toFixed(2) : "0";
  // Max-pain contribution if this strike were the expiry settlement.
  const pain = rows.reduce((sum, r) => sum + Math.max(0, row.strike - r.strike) * r.callOI + Math.max(0, r.strike - row.strike) * r.putOI, 0);
  const bias = row.callChgOI > row.putChgOI ? "Call writing dominant — bearish" : row.putChgOI > row.callChgOI ? "Put writing dominant — bullish" : "Balanced positioning";

  return (
    <Sheet open onOpenChange={() => onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">Strike {row.strike.toLocaleString("en-IN")}</SheetTitle>
          <SheetDescription>{moneyness} · {distPct}% from spot ₹{spot.toLocaleString("en-IN")}</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Strike PCR" value={strikePCR.toString()} tone={strikePCR > 1 ? "bull" : "bear"} />
            <Stat label="Pain @ Strike" value={(pain / 1e5).toFixed(1) + "L"} />
            <Stat label="Call LTP" value={"₹" + row.callLtp.toFixed(2)} tone="bear" />
            <Stat label="Put LTP" value={"₹" + row.putLtp.toFixed(2)} tone="bull" />
          </div>

          <div>
            <div className="text-xs uppercase tracking-[0.15em] text-muted-foreground mb-2">Open Interest Share</div>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-bear">Call OI · {row.callOI.toLocaleString("en-IN")}</span><span className="font-mono">{callShare.toFixed(1)}%</span></div>
                <Progress value={callShare} className="h-2 [&>div]:bg-bear" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1"><span className="text-bull">Put OI · {row.putOI.toLocaleString("en-IN")}</span><span className="font-mono">{putShare.toFixed(1)}%</span></div>
                <Progress value={putShare} className="h-2 [&>div]:bg-bull" />
              </div>
            </div>
          </div>

          <div className="glass rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Call Chg OI</span><span className={`font-mono ${row.callChgOI >= 0 ? "text-bull" : "text-bear"}`}>{row.callChgOI.toLocaleString("en-IN")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Put Chg OI</span><span className={`font-mono ${row.putChgOI >= 0 ? "text-bull" : "text-bear"}`}>{row.putChgOI.toLocaleString("en-IN")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Call IV</span><span className="font-mono">{row.callIV.toFixed(2)}%</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Put IV</span><span className="font-mono">{row.putIV.toFixed(2)}%</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">IV Skew</span><span className={`font-mono ${row.putIV > row.callIV ? "text-bull" : "text-bear"}`}>{(row.putIV - row.callIV).toFixed(2)}%</span></div>
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <div className="text-[10px] uppercase tracking-[0.15em] text-primary mb-1">AI Read</div>
            <div className="text-sm">{bias}. Strike sits {Math.abs(+distPct).toFixed(2)}% {row.strike > spot ? "above" : "below"} spot with a strike PCR of <b>{strikePCR}</b>.</div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "bull" | "bear" }) {
  const color = tone === "bull" ? "text-bull" : tone === "bear" ? "text-bear" : "text-foreground";
  return (
    <div className="glass rounded-xl p-3">
      <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-lg font-bold mt-1 ${color}`}>{value}</div>
    </div>
  );
}

function Kpi({ label, value, hint, accent, good, bad }: { label: string; value: string; hint?: string; accent?: boolean; good?: boolean; bad?: boolean }) {
  const color = accent ? "text-accent" : good ? "text-bull" : bad ? "text-bear" : "text-foreground";
  return (
    <div className="glass rounded-xl p-3.5">
      <div className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-xl font-bold mt-1 ${color}`}>{value}</div>
      {hint && <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
        {good ? <TrendingUp className="size-3 text-bull" /> : <TrendingDown className="size-3 text-bear" />} {hint}
      </div>}
    </div>
  );
}
