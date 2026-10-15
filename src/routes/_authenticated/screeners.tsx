import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { STOCKS, findStock, fmtINR, fmtCr } from "@/lib/market-data";
import { NSE_DIRECTORY_UNIQUE } from "@/lib/nse-directory";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Filter } from "lucide-react";

export const Route = createFileRoute("/_authenticated/screeners")({
  head: () => ({
    meta: [
      { title: "Stock Screener \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Screen NSE and BSE stocks by P/E, ROE and more." },
      { property: "og:title", content: "Stock Screener \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Screen NSE and BSE stocks by P/E, ROE and more." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/screeners" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Stock Screener \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Screen NSE and BSE stocks by P/E, ROE and more." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/screeners" }],
  }),
  component: ScreenersPage,
});

const PRESETS = [
  { id: "value", label: "Value Plays", desc: "Low P/E, high ROE", apply: { peMax: 20, roeMin: 15 } },
  { id: "growth", label: "Growth Champions", desc: "High growth + momentum scores", apply: { growthMin: 70, momentumMin: 65 } },
  { id: "quality", label: "Quality Compounders", desc: "Quality > 85, Risk < 35", apply: { qualityMin: 85, riskMax: 35 } },
  { id: "momentum", label: "Momentum Leaders", desc: "Momentum > 70 with positive %chg", apply: { momentumMin: 70, chgMin: 0 } },
];

function ScreenersPage() {
  const [peMax, setPeMax] = useState(100);
  const [roeMin, setRoeMin] = useState(0);
  const [qualityMin, setQualityMin] = useState(0);
  const [riskMax, setRiskMax] = useState(100);
  const [growthMin, setGrowthMin] = useState(0);
  const [momentumMin, setMomentumMin] = useState(0);
  const [chgMin, setChgMin] = useState(-100);

  type Preset = { peMax?: number; roeMin?: number; qualityMin?: number; riskMax?: number; growthMin?: number; momentumMin?: number; chgMin?: number };
  const applyPreset = (p: Preset) => {
    setPeMax(p.peMax ?? 100); setRoeMin(p.roeMin ?? 0);
    setQualityMin(p.qualityMin ?? 0); setRiskMax(p.riskMax ?? 100);
    setGrowthMin(p.growthMin ?? 0); setMomentumMin(p.momentumMin ?? 0);
    setChgMin(p.chgMin ?? -100);
  };
  const reset = () => applyPreset({});

  const universe = useMemo(() => {
    const seen = new Set<string>();
    const list: NonNullable<ReturnType<typeof findStock>>[] = [];
    for (const s of STOCKS) { seen.add(s.symbol); list.push(s); }
    for (const d of NSE_DIRECTORY_UNIQUE) {
      if (seen.has(d.symbol)) continue;
      const s = findStock(d.symbol);
      if (s) { seen.add(d.symbol); list.push(s); }
    }
    return list;
  }, []);

  const results = useMemo(() => universe.filter((s) =>
    s.pe <= peMax && s.roe >= roeMin &&
    s.scores.quality >= qualityMin && s.scores.risk <= riskMax &&
    s.scores.growth >= growthMin && s.scores.momentum >= momentumMin &&
    s.changePct >= chgMin
  ), [universe, peMax, roeMin, qualityMin, riskMax, growthMin, momentumMin, chgMin]);

  const Slide = ({ label, val, set, min = 0, max = 100, step = 1, suffix = "" }: { label: string; val: number; set: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string }) => (
    <div>
      <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="font-mono">{val}{suffix}</span></div>
      <Slider value={[val]} min={min} max={max} step={step} onValueChange={(v) => set(v[0])} className="mt-2" />
    </div>
  );

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><Filter className="size-7 text-primary" /> Screeners</h1>
        <p className="text-sm text-muted-foreground">Fundamental + AI-score filters across the NSE universe.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button key={p.id} variant="outline" size="sm" onClick={() => applyPreset(p.apply)} className="text-xs">
            {p.label} <span className="ml-2 text-[10px] text-muted-foreground">{p.desc}</span>
          </Button>
        ))}
        <Button variant="ghost" size="sm" onClick={reset} className="text-xs">Reset</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="glass-panel space-y-4 p-4">
          <Slide label="Max P/E" val={peMax} set={setPeMax} max={300} />
          <Slide label="Min ROE %" val={roeMin} set={setRoeMin} max={60} />
          <Slide label="Min Quality" val={qualityMin} set={setQualityMin} />
          <Slide label="Max Risk" val={riskMax} set={setRiskMax} />
          <Slide label="Min Growth" val={growthMin} set={setGrowthMin} />
          <Slide label="Min Momentum" val={momentumMin} set={setMomentumMin} />
          <Slide label="Min Day Chg %" val={chgMin} set={setChgMin} min={-10} max={10} step={1} suffix="%" />
        </Card>

        <Card className="glass-panel p-4">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Matches</h2><Badge variant="outline">{results.length} stocks</Badge></div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2">Symbol</th><th>Sector</th><th className="text-right">Price</th><th className="text-right">P/E</th><th className="text-right">ROE</th><th className="text-right">Mkt Cap</th><th className="text-right">AI</th></tr></thead>
              <tbody>
                {results.slice(0, 250).map((s) => (
                  <tr key={s.symbol} className="border-b border-border/40">
                    <td className="py-2.5"><Link to="/stock/$symbol" params={{ symbol: s.symbol }} className="font-mono font-semibold hover:text-primary">{s.symbol}</Link><div className="text-xs text-muted-foreground">{s.name}</div></td>
                    <td><Badge variant="outline" className="text-[10px]">{s.sector}</Badge></td>
                    <td className="text-right font-mono">{fmtINR(s.price)}</td>
                    <td className="text-right font-mono">{s.pe.toFixed(1)}</td>
                    <td className="text-right font-mono">{s.roe.toFixed(1)}%</td>
                    <td className="text-right font-mono text-muted-foreground">{fmtCr(s.marketCap)}</td>
                    <td className="text-right"><Badge variant={s.aiRating.includes("Buy") ? "default" : s.aiRating.includes("Sell") ? "destructive" : "secondary"} className="text-[10px]">{s.aiRating}</Badge></td>
                  </tr>
                ))}
                {!results.length && <tr><td colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No matches — loosen filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
