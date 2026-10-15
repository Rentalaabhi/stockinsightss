import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Radar, TrendingUp, TrendingDown, Activity, Zap, ArrowUpDown, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/scanner")({
  head: () => ({
    meta: [
      { title: "Technical Scanner \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Find breakouts, RSI divergences, MACD crossovers and volume spikes across NSE." },
      { property: "og:title", content: "Technical Scanner \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Find breakouts, RSI divergences, MACD crossovers and volume spikes across NSE." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/scanner" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Technical Scanner \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Find breakouts, RSI divergences, MACD crossovers and volume spikes across NSE." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/scanner" }],
  }),
  head: () => ({
    meta: [
      { title: "Technical Scanner — Nova Insights" },
      { name: "description", content: "Real-time scanner for breakouts, RSI divergences, MACD crossovers, and volume spikes across NSE stocks." },
    ],
  }),
  component: ScannerPage,
});

type Signal = {
  type: "breakout" | "breakdown" | "macd_bull_cross" | "macd_bear_cross" |
        "rsi_bull_div" | "rsi_bear_div" | "volume_spike" | "oversold" | "overbought";
  strength: number;
  note: string;
};
type Row = {
  symbol: string; name?: string; price: number; changePct: number;
  rsi: number; volume: number; avgVolume: number; signals: Signal[]; score: number;
};
type Resp = { rows: Row[]; universe: string; count: number; ts: number; error?: string; live?: number; modeled?: number };

const SIGNAL_META: Record<Signal["type"], { label: string; className: string; bullish: boolean }> = {
  breakout:         { label: "Breakout",       className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", bullish: true },
  breakdown:        { label: "Breakdown",      className: "bg-red-500/15 text-red-400 border-red-500/30",             bullish: false },
  macd_bull_cross:  { label: "MACD ↑",         className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", bullish: true },
  macd_bear_cross:  { label: "MACD ↓",         className: "bg-red-500/15 text-red-400 border-red-500/30",             bullish: false },
  rsi_bull_div:     { label: "Bull Divergence",className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", bullish: true },
  rsi_bear_div:     { label: "Bear Divergence",className: "bg-red-500/15 text-red-400 border-red-500/30",             bullish: false },
  volume_spike:     { label: "Vol Spike",      className: "bg-amber-500/15 text-amber-400 border-amber-500/30",       bullish: true },
  oversold:         { label: "Oversold",       className: "bg-sky-500/15 text-sky-400 border-sky-500/30",             bullish: true },
  overbought:       { label: "Overbought",     className: "bg-purple-500/15 text-purple-400 border-purple-500/30",    bullish: false },
};

type FilterKey = "all" | "bullish" | "bearish" | Signal["type"];

function ScannerPage() {
  const [universe, setUniverse] = useState<"nifty50" | "all">("nifty50");
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<"score" | "changePct" | "rsi" | "volRatio">("score");

  const load = () => {
    setLoading(true);
    setError(null);
    fetch(`/api/public/scanner?universe=${universe}&_=${Date.now()}`)
      .then((r) => r.json())
      .then((j: Resp) => { setData(j); if (j.error) setError(j.error); })
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [universe]);

  const rows = useMemo(() => {
    if (!data?.rows) return [];
    let filtered = data.rows;
    if (filter === "bullish") filtered = filtered.filter((r) => r.signals.some((s) => SIGNAL_META[s.type].bullish));
    else if (filter === "bearish") filtered = filtered.filter((r) => r.signals.some((s) => !SIGNAL_META[s.type].bullish));
    else if (filter !== "all") filtered = filtered.filter((r) => r.signals.some((s) => s.type === filter));
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sort === "score") return b.score - a.score;
      if (sort === "changePct") return b.changePct - a.changePct;
      if (sort === "rsi") return b.rsi - a.rsi;
      const ar = a.avgVolume ? a.volume / a.avgVolume : 0;
      const br = b.avgVolume ? b.volume / b.avgVolume : 0;
      return br - ar;
    });
    return sorted;
  }, [data, filter, sort]);

  const counts = useMemo(() => {
    const c = { bullish: 0, bearish: 0, breakout: 0, breakdown: 0, volume_spike: 0, rsi_bull_div: 0, rsi_bear_div: 0, macd_bull_cross: 0, macd_bear_cross: 0 };
    if (!data?.rows) return c;
    for (const r of data.rows) {
      let hasBull = false, hasBear = false;
      for (const s of r.signals) {
        if (SIGNAL_META[s.type].bullish) hasBull = true; else hasBear = true;
        // @ts-expect-error index
        if (c[s.type] !== undefined) c[s.type]++;
      }
      if (hasBull) c.bullish++;
      if (hasBear) c.bearish++;
    }
    return c;
  }, [data]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Radar className="size-5 text-primary" />
            <h1 className="font-display text-2xl font-bold tracking-tight">Technical Scanner</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Breakouts · RSI divergences · MACD crossovers · Volume spikes — ranked by signal strength.
          </p>
          {data && !loading && (
            <div className="mt-1.5 flex items-center gap-2 text-[11px]">
              {(data.live ?? 0) > 0 && (
                <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  {data.live} live quotes
                </Badge>
              )}
              {(data.modeled ?? 0) > 0 && (
                <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-400" title="Upstream rate-limited; these use Nova's market model">
                  {data.modeled} modeled (feed throttled)
                </Badge>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Select value={universe} onValueChange={(v) => setUniverse(v as "nifty50" | "all")}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="nifty50">NIFTY 50 (fast)</SelectItem>
              <SelectItem value="all">All tracked NSE (~220)</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="py-3 text-sm text-red-400">Scanner error: {error}</CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={TrendingUp} label="Bullish setups" value={counts.bullish} tint="emerald" />
        <StatCard icon={TrendingDown} label="Bearish setups" value={counts.bearish} tint="red" />
        <StatCard icon={Zap} label="Breakouts" value={counts.breakout} tint="amber" />
        <StatCard icon={Activity} label="Volume spikes" value={counts.volume_spike} tint="sky" />
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "bullish", "bearish", "breakout", "breakdown", "macd_bull_cross", "macd_bear_cross", "rsi_bull_div", "rsi_bear_div", "volume_spike", "oversold", "overbought"] as FilterKey[]).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} className="h-7 text-xs">
            {f === "all" ? "All" : f === "bullish" ? "Bullish" : f === "bearish" ? "Bearish" : SIGNAL_META[f as Signal["type"]].label}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              Results <span className="text-muted-foreground font-normal">({rows.length})</span>
            </CardTitle>
            <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
              <SelectTrigger className="w-[160px] h-8 text-xs"><ArrowUpDown className="size-3 mr-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="score">Signal strength</SelectItem>
                <SelectItem value="changePct">% change today</SelectItem>
                <SelectItem value="rsi">RSI</SelectItem>
                <SelectItem value="volRatio">Volume ratio</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading && !data ? (
            <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : rows.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">No signals matching this filter. Try another category or rescan.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Stock</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Chg %</TableHead>
                    <TableHead className="text-right">RSI</TableHead>
                    <TableHead className="text-right">Vol×</TableHead>
                    <TableHead>Signals</TableHead>
                    <TableHead className="text-right">Score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => {
                    const volRatio = r.avgVolume ? r.volume / r.avgVolume : 0;
                    return (
                      <TableRow key={r.symbol} className="hover:bg-muted/30">
                        <TableCell>
                          <Link to="/stock/$symbol" params={{ symbol: r.symbol }} className="font-medium hover:text-primary">
                            {r.symbol}
                          </Link>
                          {r.name && <div className="text-[11px] text-muted-foreground line-clamp-1">{r.name}</div>}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">₹{r.price.toFixed(2)}</TableCell>
                        <TableCell className={`text-right tabular-nums ${r.changePct >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {r.changePct >= 0 ? "+" : ""}{r.changePct.toFixed(2)}%
                        </TableCell>
                        <TableCell className={`text-right tabular-nums ${r.rsi >= 70 ? "text-purple-400" : r.rsi <= 30 ? "text-sky-400" : ""}`}>
                          {r.rsi.toFixed(1)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{volRatio ? `${volRatio.toFixed(1)}×` : "—"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {r.signals.map((s, i) => (
                              <Badge key={i} variant="outline" className={`text-[10px] ${SIGNAL_META[s.type].className}`} title={s.note}>
                                {SIGNAL_META[s.type].label}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-semibold">{Math.round(r.score)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-[11px] text-muted-foreground">
        Data cached 10 min. Full NSE (~2000 stocks) scanning is throttled by upstream rate limits — the tracked universe covers ~220 of the most active names.
      </p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tint }: { icon: typeof TrendingUp; label: string; value: number; tint: "emerald" | "red" | "amber" | "sky" }) {
  const tone = {
    emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    red: "text-red-400 bg-red-500/10 border-red-500/30",
    amber: "text-amber-400 bg-amber-500/10 border-amber-500/30",
    sky: "text-sky-400 bg-sky-500/10 border-sky-500/30",
  }[tint];
  return (
    <Card className={`border ${tone}`}>
      <CardContent className="flex items-center gap-3 py-4">
        <Icon className="size-5" />
        <div>
          <div className="text-2xl font-bold tabular-nums">{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
  );
}
