import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { X, Plus, GitCompare } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { findStock, generateCandles, STOCKS, fmtCr } from "@/lib/market-data";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/compare")({
  head: () => ({
    meta: [
      { title: "Compare Stocks \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Compare NSE and BSE stocks side by side on price and fundamentals." },
      { property: "og:title", content: "Compare Stocks \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Compare NSE and BSE stocks side by side on price and fundamentals." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/compare" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Compare Stocks \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Compare NSE and BSE stocks side by side on price and fundamentals." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/compare" }],
  }),
  head: () => ({ meta: [{ title: "Compare Stocks — Nova Insights" }] }),
  component: ComparePage,
});

const COLORS = ["#38bdf8", "#34d399", "#f59e0b", "#f472b6"];
type SearchHit = { symbol: string; name: string; exchange: string; type: string };

function normalizeSymbol(symbol: string) {
  return symbol.toUpperCase().replace(/\.(NS|BO)$/, "");
}

function ComparePage() {
  const [symbols, setSymbols] = useState<string[]>(["RELIANCE", "TCS", "HDFCBANK"]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<SearchHit[]>([]);

  const stocks = useMemo(() => symbols.map((s) => {
    const stock = findStock(s);
    return stock && names[s] ? { ...stock, name: names[s] } : stock;
  }).filter(Boolean) as NonNullable<ReturnType<typeof findStock>>[], [symbols, names]);

  // Normalized (rebased to 100) 180-day series
  const chartData = useMemo(() => {
    if (stocks.length === 0) return [];
    const series = stocks.map((s) => {
      const candles = generateCandles(s.symbol, 180, s.price);
      const base = candles[0].c;
      return candles.map((c) => ({ t: c.t, value: (c.c / base) * 100 }));
    });
    const len = Math.min(...series.map((s) => s.length));
    const rows: Record<string, number | string>[] = [];
    for (let i = 0; i < len; i++) {
      const row: Record<string, number | string> = { date: new Date(series[0][i].t).toLocaleDateString("en-IN", { month: "short", day: "numeric" }) };
      stocks.forEach((s, j) => { row[s.symbol] = +series[j][i].value.toFixed(2); });
      rows.push(row);
    }
    return rows;
  }, [stocks]);

  useEffect(() => {
    const t = q.trim().toLowerCase();
    if (!t) { setSuggestions([]); return; }
    let cancelled = false;
    fetch(`/api/public/search?q=${encodeURIComponent(t)}`)
      .then((r) => r.json())
      .then((j: { hits?: SearchHit[] }) => {
        if (cancelled) return;
        const hits = (j.hits ?? [])
          .filter((s) => !symbols.includes(normalizeSymbol(s.symbol)))
          .slice(0, 8);
        setSuggestions(hits);
      })
      .catch(() => { if (!cancelled) setSuggestions([]); });
    return () => { cancelled = true; };
  }, [q, symbols]);

  const addSymbol = (sym: string, name?: string) => {
    const clean = normalizeSymbol(sym);
    if (symbols.includes(clean) || symbols.length >= 4) return;
    if (name) setNames((prev) => ({ ...prev, [clean]: name }));
    setSymbols([...symbols, clean]);
    setQ("");
  };
  const removeSymbol = (sym: string) => setSymbols(symbols.filter((s) => s !== sym));

  const metrics: { key: keyof NonNullable<ReturnType<typeof findStock>>; label: string; format?: (v: number) => string; better?: "high" | "low" }[] = [
    { key: "price", label: "Price", format: (v) => `₹${v.toFixed(2)}` },
    { key: "changePct", label: "Day Change %", format: (v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`, better: "high" },
    { key: "marketCap", label: "Market Cap", format: (v) => fmtCr(v), better: "high" },
    { key: "pe", label: "P/E", format: (v) => v.toFixed(2), better: "low" },
    { key: "pb", label: "P/B", format: (v) => v.toFixed(2), better: "low" },
    { key: "roe", label: "ROE %", format: (v) => v.toFixed(2) + "%", better: "high" },
    { key: "roce", label: "ROCE %", format: (v) => v.toFixed(2) + "%", better: "high" },
    { key: "divYield", label: "Div Yield %", format: (v) => v.toFixed(2) + "%", better: "high" },
    { key: "debtEquity", label: "Debt/Equity", format: (v) => v.toFixed(2), better: "low" },
    { key: "eps", label: "EPS", format: (v) => v.toFixed(2), better: "high" },
    { key: "high52", label: "52W High", format: (v) => `₹${v.toFixed(2)}` },
    { key: "low52", label: "52W Low", format: (v) => `₹${v.toFixed(2)}` },
  ];

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <GitCompare className="size-7 text-primary" /> Compare Stocks
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Side-by-side fundamentals, performance & AI scores. Add up to 4 tickers.</p>
        </div>
      </div>

      {/* Selected chips + search */}
      <div className="glass rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {stocks.map((s, i) => (
            <Badge key={s.symbol} variant="outline" className="px-3 py-1.5 text-sm gap-2" style={{ borderColor: COLORS[i] }}>
              <span className="size-2 rounded-full" style={{ background: COLORS[i] }} />
              <span className="font-mono font-bold">{s.symbol}</span>
              <span className="text-muted-foreground">{s.name}</span>
              <button onClick={() => removeSymbol(s.symbol)} className="ml-1 text-muted-foreground hover:text-foreground">
                <X className="size-3.5" />
              </button>
            </Badge>
          ))}
          {symbols.length < 4 && (
            <div className="relative">
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Add ticker (e.g. INFY)…"
                className="h-9 w-56 bg-card/40 border-border/60"
              />
              {suggestions.length > 0 && (
                <div className="absolute top-10 left-0 right-0 z-10 glass-strong rounded-lg border border-border/60 overflow-hidden">
                  {suggestions.map((s) => (
                    <button key={`${s.exchange}-${s.symbol}`} onClick={() => addSymbol(s.symbol, s.name)}
                      className="w-full flex items-center justify-between px-3 py-2 hover:bg-primary/10 text-left text-sm">
                      <span className="font-mono font-semibold">{normalizeSymbol(s.symbol)}</span>
                      <span className="text-xs text-muted-foreground truncate ml-2">{s.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {symbols.length === 0 && (
            <Button variant="outline" onClick={() => setSymbols(STOCKS.slice(0, 3).map((s) => s.symbol))}>
              <Plus className="size-4 mr-1" /> Load preset
            </Button>
          )}
        </div>
      </div>

      {stocks.length > 0 && (
        <>
          {/* Normalized performance chart */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold">Normalized Performance (rebased to 100)</h2>
              <span className="text-xs text-muted-foreground">Last 180 sessions</span>
            </div>
            <div className="h-[360px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} minTickGap={50} />
                  <YAxis stroke="#64748b" fontSize={11} domain={["dataMin - 5", "dataMax + 5"]} />
                  <Tooltip
                    contentStyle={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 12 }}
                    labelStyle={{ color: "#94a3b8" }}
                  />
                  <Legend />
                  {stocks.map((s, i) => (
                    <Line key={s.symbol} type="monotone" dataKey={s.symbol} stroke={COLORS[i]} strokeWidth={2} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Metrics table */}
          <div className="glass rounded-2xl p-5 overflow-x-auto">
            <h2 className="font-display text-lg font-semibold mb-3">Key Metrics</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 pr-4">Metric</th>
                  {stocks.map((s, i) => (
                    <th key={s.symbol} className="py-3 px-4 text-right">
                      <span className="font-mono font-bold" style={{ color: COLORS[i] }}>{s.symbol}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {metrics.map((m) => {
                  const values = stocks.map((s) => Number(s[m.key]));
                  const best = m.better === "high" ? Math.max(...values) : m.better === "low" ? Math.min(...values) : null;
                  return (
                    <tr key={m.label} className="border-b border-border/20 hover:bg-card/30">
                      <td className="py-2.5 pr-4 text-muted-foreground">{m.label}</td>
                      {stocks.map((s, i) => {
                        const v = Number(s[m.key]);
                        const isBest = best !== null && v === best && stocks.length > 1;
                        return (
                          <td key={s.symbol} className={`py-2.5 px-4 text-right font-mono ${isBest ? "text-bull font-semibold" : ""}`}>
                            {m.format ? m.format(v) : v}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                <tr className="border-b border-border/20">
                  <td className="py-2.5 pr-4 text-muted-foreground">AI Rating</td>
                  {stocks.map((s, i) => (
                    <td key={s.symbol} className="py-2.5 px-4 text-right">
                      <Badge variant="outline" className="font-semibold" style={{ color: COLORS[i], borderColor: COLORS[i] }}>
                        {s.aiRating}
                      </Badge>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-muted-foreground">Sector</td>
                  {stocks.map((s) => (
                    <td key={s.symbol} className="py-2.5 px-4 text-right text-xs text-muted-foreground">{s.sector}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* AI Scorecard comparison */}
          <div className="glass rounded-2xl p-5">
            <h2 className="font-display text-lg font-semibold mb-3">AI Scorecard</h2>
            <div className="grid gap-3" style={{ gridTemplateColumns: `160px repeat(${stocks.length}, 1fr)` }}>
              <div />
              {stocks.map((s, i) => (
                <div key={s.symbol} className="text-center font-mono font-bold text-sm" style={{ color: COLORS[i] }}>{s.symbol}</div>
              ))}
              {(["financialHealth", "valuation", "growth", "momentum", "quality"] as const).map((k) => (
                <Bar key={k} label={k} stocks={stocks} keyName={k} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Bar({ label, stocks, keyName }: { label: string; stocks: NonNullable<ReturnType<typeof findStock>>[]; keyName: keyof NonNullable<ReturnType<typeof findStock>>["scores"] }) {
  return (
    <>
      <div className="text-xs text-muted-foreground capitalize self-center">{label.replace(/([A-Z])/g, " $1")}</div>
      {stocks.map((s, i) => {
        const v = s.scores[keyName];
        return (
          <div key={s.symbol} className="space-y-1">
            <div className="h-2 rounded-full bg-card/60 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${v}%`, background: COLORS[i] }} />
            </div>
            <div className="text-[10px] text-right font-mono text-muted-foreground">{v}/100</div>
          </div>
        );
      })}
    </>
  );
}
