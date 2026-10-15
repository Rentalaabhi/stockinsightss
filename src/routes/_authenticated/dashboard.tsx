import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity, ArrowRight, Brain, Newspaper, TrendingDown, TrendingUp, Zap, Calendar, Shield,
} from "lucide-react";
import { MarketTicker } from "@/components/MarketTicker";
import { OnboardingChecklist } from "@/components/OnboardingChecklist";
import { DashboardCustomizer } from "@/components/DashboardCustomizer";
import { useDashboardLayout } from "@/hooks/use-ui-prefs";
import {
  INDICES, SECTORS, NEWS, ECON_EVENTS, CORPORATE_ACTIONS, SEBI_NOTICES,
  topGainers, topLosers, trending, generateCandles, fmtINR, fmtCr,
} from "@/lib/market-data";
import {
  Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar, Cell,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Market Dashboard \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Your live Indian market dashboard with indices, movers and AI picks." },
      { property: "og:title", content: "Market Dashboard \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Your live Indian market dashboard with indices, movers and AI picks." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/dashboard" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Market Dashboard \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Your live Indian market dashboard with indices, movers and AI picks." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/dashboard" }],
  }),
  head: () => ({ meta: [{ title: "Dashboard — Nova Insights" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { visible, toggle, reset, ready } = useDashboardLayout();
  const niftyCandles = generateCandles("NIFTY", 90, 24600).map((c) => ({
    t: c.t, price: c.c,
  }));
  const advances = 1612, declines = 1184, unchanged = 84;
  const total = advances + declines + unchanged;
  const topPick = topGainers(1)[0];
  const topPickSym = topPick?.symbol ?? "RELIANCE";
  const topPickName = topPick?.name ?? "Reliance Industries";

  return (
    <div className="flex flex-col">
      <MarketTicker />
      <div className="p-4 md:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold">Market Dashboard</h1>
          <DashboardCustomizer visible={visible} toggle={toggle} reset={reset} />
        </div>

        <OnboardingChecklist />

        {/* indices */}
        {ready && visible.indices && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {INDICES.map((i) => {
            const up = i.changePct >= 0;
            return (
              <div key={i.symbol} className="glass rounded-xl p-3.5">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{i.name}</div>
                <div className="mt-1.5 font-mono text-lg font-semibold">{i.value.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</div>
                <div className={`mt-0.5 inline-flex items-center gap-1 text-xs font-mono ${up ? "text-bull" : "text-bear"}`}>
                  {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                  {up ? "+" : ""}{i.change.toFixed(2)} ({i.changePct.toFixed(2)}%)
                </div>
              </div>
            );
          })}
        </div>
        )}

        {/* main grid */}
        {ready && (visible.chart || visible.pulse) && (
        <div className="grid lg:grid-cols-3 gap-5">
          {/* NIFTY chart */}
          {visible.chart && (
          <div className="lg:col-span-2 glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">NIFTY 50 • 90D</div>
                <div className="flex items-baseline gap-3 mt-1">
                  <h2 className="font-display text-3xl font-bold font-mono">24,862.45</h2>
                  <span className="text-bull font-mono text-sm">+142.30 (+0.58%)</span>
                </div>
              </div>
              <div className="flex gap-1.5">
                {["1D","1W","1M","3M","6M","1Y","5Y"].map((tf, idx) => (
                  <button key={tf} className={`px-2.5 py-1 rounded-md text-xs font-medium border ${idx === 3 ? "bg-primary/15 border-primary/40 text-primary" : "border-border/40 text-muted-foreground hover:text-foreground"}`}>
                    {tf}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={niftyCandles}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.72 0.19 235)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="oklch(0.72 0.19 235)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                    stroke="oklch(0.55 0.03 250 / 60%)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis domain={["dataMin - 100", "dataMax + 100"]} stroke="oklch(0.55 0.03 250 / 60%)" fontSize={11} tickLine={false} axisLine={false} width={55} />
                  <Tooltip
                    contentStyle={{ background: "oklch(0.20 0.025 260 / 0.95)", border: "1px solid oklch(0.55 0.05 240 / 0.3)", borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(t) => new Date(t as number).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    formatter={(v: number) => [v.toFixed(2), "NIFTY"]}
                  />
                  <Area type="monotone" dataKey="price" stroke="oklch(0.72 0.19 235)" strokeWidth={2} fill="url(#g1)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          )}

          {/* AI summary */}
          {visible.pulse && (
          <div className="glass-strong rounded-2xl p-5 border-primary/30 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 size-40 rounded-full bg-primary/15 blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-2">
                <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow-primary">
                  <Brain className="size-4 text-primary-foreground" />
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.18em] text-primary">AI Market Pulse</div>
                  <div className="font-semibold">Mid-session brief</div>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-foreground/90">
                Breadth firmly positive — <span className="text-bull font-semibold">1,612 advances</span> vs 1,184 declines.
                Financials and Auto leading on FII inflows. Metals & FMCG drifting on global cues.
                Volatility cooling: INDIA VIX <span className="text-bull">-2.75%</span>.
                Net bias for the close: <span className="text-bull font-semibold">moderately bullish</span>.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[{ l: "Trend", v: "Bullish", c: "text-bull" }, { l: "Momentum", v: "Strong", c: "text-bull" }, { l: "Risk", v: "Low-Med", c: "text-accent" }].map((m) => (
                  <div key={m.l} className="rounded-lg bg-card/50 border border-border/40 p-2 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.l}</div>
                    <div className={`text-sm font-semibold ${m.c}`}>{m.v}</div>
                  </div>
                ))}
              </div>
              <Link to="/stock/$symbol" params={{ symbol: topPickSym }}
                className="mt-4 flex items-center justify-center gap-1.5 w-full h-10 rounded-lg bg-accent text-accent-foreground hover:bg-accent/90 font-medium text-sm glow-emerald">
                Explore top AI pick · {topPickName} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
          )}
        </div>
        )}

        {/* movers, breadth */}
        {ready && visible.movers && (
        <div className="grid lg:grid-cols-4 gap-5">
          <MoversList title="Top Gainers" icon={<TrendingUp className="size-4 text-bull" />} rows={topGainers(5)} />
          <MoversList title="Top Losers" icon={<TrendingDown className="size-4 text-bear" />} rows={topLosers(5)} />
          <MoversList title="Trending" icon={<Zap className="size-4 text-accent" />} rows={trending(5)} />
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="size-4 text-primary" />
              <h3 className="font-semibold">Market Breadth</h3>
            </div>
            <div className="space-y-3">
              <BreadthBar label="Advances" value={advances} total={total} color="bull" />
              <BreadthBar label="Declines" value={declines} total={total} color="bear" />
              <BreadthBar label="Unchanged" value={unchanged} total={total} color="neutral" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Mini label="A/D Ratio" value="1.36" up />
              <Mini label="52W High" value="184" up />
              <Mini label="52W Low" value="42" />
              <Mini label="PCR" value="0.92" />
            </div>
          </div>
        </div>
        )}

        {/* sectors heatmap + news */}
        {ready && (visible.sectors || visible.news) && (
        <div className="grid lg:grid-cols-3 gap-5">
          {visible.sectors && (
          <div className="lg:col-span-2 glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Sector Heatmap</h3>
              <span className="text-xs text-muted-foreground">% change today</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={SECTORS}>
                  <XAxis dataKey="name" stroke="oklch(0.55 0.03 250 / 60%)" fontSize={10} angle={-25} textAnchor="end" height={60} tickLine={false} axisLine={false} />
                  <YAxis stroke="oklch(0.55 0.03 250 / 60%)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "oklch(0.20 0.025 260 / 0.95)", border: "1px solid oklch(0.55 0.05 240 / 0.3)", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="change" radius={[6, 6, 0, 0]}>
                    {SECTORS.map((s, i) => (
                      <Cell key={i} fill={s.change >= 0 ? "oklch(0.78 0.20 160)" : "oklch(0.68 0.24 22)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          )}

          {visible.news && (
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2"><Newspaper className="size-4 text-primary" /><h3 className="font-semibold">Live News</h3></div>
              <span className="text-xs text-muted-foreground">{NEWS.length} updates</span>
            </div>
            <ul className="space-y-3 max-h-72 overflow-auto pr-1">
              {NEWS.map((n) => (
                <li key={n.id} className="border-b border-border/30 pb-3 last:border-0">
                  <div className="flex items-center gap-2 text-[10px] mb-1">
                    <span className={`px-1.5 py-0.5 rounded font-medium ${
                      (n.impact as string) === "bullish" ? "bg-bull/15 text-bull" :
                      (n.impact as string) === "bearish" ? "bg-bear/15 text-bear" : "bg-muted text-muted-foreground"
                    }`}>{n.category}</span>
                    <span className="text-muted-foreground">{n.time}</span>
                  </div>
                  <div className="text-sm font-medium leading-snug">{n.title}</div>
                </li>
              ))}
            </ul>
          </div>
          )}
        </div>
        )}

        {/* corporate + economic + sebi */}
        {ready && visible.calendars && (
        <div className="grid md:grid-cols-3 gap-5">
          <Panel title="Corporate Actions" icon={<Calendar className="size-4 text-accent" />}>
            <ul className="divide-y divide-border/30">
              {CORPORATE_ACTIONS.map((c, i) => (
                <li key={i} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-sm font-semibold">{c.symbol}</div>
                    <div className="text-xs text-muted-foreground">{c.type} • {c.value}</div>
                  </div>
                  <div className="text-xs font-mono text-foreground/80">{c.exDate}</div>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Economic Calendar" icon={<Calendar className="size-4 text-primary" />}>
            <ul className="divide-y divide-border/30">
              {ECON_EVENTS.map((e, i) => (
                <li key={i} className="py-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">{e.event}</div>
                    <div className="flex">{Array.from({ length: e.importance }).map((_, k) => (
                      <span key={k} className="size-1.5 rounded-full bg-accent mr-0.5" />
                    ))}</div>
                  </div>
                  <div className="text-xs text-muted-foreground flex gap-3 mt-0.5">
                    <span>{e.date} {e.time}</span>
                    <span>Forecast: <span className="text-foreground">{e.forecast}</span></span>
                    <span>Prev: {e.previous}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="SEBI Monitor" icon={<Shield className="size-4 text-bear" />}>
            <ul className="divide-y divide-border/30">
              {SEBI_NOTICES.map((s, i) => (
                <li key={i} className="py-2.5">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                      s.severity === "High" ? "bg-bear/15 text-bear" :
                      s.severity === "Medium" ? "bg-accent/15 text-accent" : "bg-muted text-muted-foreground"
                    }`}>{s.severity}</span>
                    <span className="text-xs text-muted-foreground">{s.date}</span>
                  </div>
                  <div className="text-sm leading-snug">{s.title}</div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        )}
      </div>
    </div>
  );
}

function MoversList({ title, icon, rows }: { title: string; icon: React.ReactNode; rows: ReturnType<typeof topGainers> }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">{icon}<h3 className="font-semibold">{title}</h3></div>
      <ul className="space-y-2.5">
        {rows.map((s) => (
          <li key={s.symbol}>
            <Link to="/stock/$symbol" params={{ symbol: s.symbol }} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-card/60">
              <div>
                <div className="font-mono text-sm font-semibold">{s.symbol}</div>
                <div className="text-[11px] text-muted-foreground truncate max-w-[130px]">{fmtCr(s.marketCap)}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-sm">{fmtINR(s.price)}</div>
                <div className={`text-xs font-mono ${s.changePct >= 0 ? "text-bull" : "text-bear"}`}>
                  {s.changePct >= 0 ? "+" : ""}{s.changePct.toFixed(2)}%
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BreadthBar({ label, value, total, color }: { label: string; value: number; total: number; color: "bull" | "bear" | "neutral" }) {
  const pct = (value / total) * 100;
  const bg = color === "bull" ? "bg-bull" : color === "bear" ? "bg-bear" : "bg-muted-foreground";
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-card/80 overflow-hidden">
        <div className={`h-full ${bg}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Mini({ label, value, up }: { label: string; value: string; up?: boolean }) {
  return (
    <div className="rounded-lg bg-card/50 border border-border/40 p-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-sm font-mono font-semibold ${up ? "text-bull" : ""}`}>{value}</div>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-2">{icon}<h3 className="font-semibold">{title}</h3></div>
      {children}
    </div>
  );
}
