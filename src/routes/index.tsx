import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity, ArrowRight, BarChart3, Brain, Flame, LineChart, Shield, Sparkles,
  TrendingDown, TrendingUp, Zap,
} from "lucide-react";
import { MarketTicker } from "@/components/MarketTicker";
import { INDICES, SECTORS, topGainers, topLosers, trending, NEWS, fmtINR } from "@/lib/market-data";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dalal.ai — AI-Powered Indian Stock Market Terminal" },
      { name: "description", content: "Institutional-grade AI research, real-time charts, multi-horizon forecasts and explainable analytics for NSE & BSE." },
      { property: "og:title", content: "Dalal.ai — AI Indian Stock Market Terminal" },
      { property: "og:description", content: "Bloomberg-grade AI intelligence for Indian markets." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const gainers = topGainers(5);
  const losers = topLosers(5);
  const trend = trending(6);

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      {/* nav */}
      <nav className="sticky top-0 z-40 backdrop-blur-xl bg-background/60 border-b border-border/40">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-6 h-16">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow-primary">
              <Sparkles className="size-4 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">
              DALAL<span className="text-primary">.ai</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#markets" className="hover:text-foreground">Markets</a>
            <a href="#ai" className="hover:text-foreground">AI Engine</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
            <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 glow-primary">
              <Link to="/dashboard">Launch Terminal <ArrowRight className="ml-1.5 size-4" /></Link>
            </Button>
          </div>
        </div>
      </nav>

      <MarketTicker />

      {/* hero */}
      <section className="relative grid-bg">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-background pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-6 pt-20 pb-24">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs glass border border-primary/30 mb-6">
              <span className="size-1.5 rounded-full bg-accent animate-pulse-dot" />
              <span className="text-foreground/90">Live • NSE & BSE • AI engine v3.2</span>
            </div>
            <h1 className="font-display text-5xl md:text-7xl font-bold leading-[1.05] tracking-tight">
              The Indian markets,
              <br />
              <span className="bg-gradient-to-r from-primary via-neon to-accent bg-clip-text text-transparent">
                rewired by AI.
              </span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-2xl">
              Institutional-grade research, multi-horizon forecasts, explainable AI ratings
              and lightning-fast charting — every NSE & BSE listing, in one terminal.
            </p>
            <div className="mt-9 flex flex-wrap gap-3 justify-center">
              <Button asChild size="lg" className="h-12 px-6 bg-primary text-primary-foreground hover:bg-primary/90 glow-primary">
                <Link to="/dashboard">Launch Terminal <ArrowRight className="ml-2 size-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 border-border/60 bg-card/40 backdrop-blur-md hover:bg-card/70">
                <Link to="/stock/$symbol" params={{ symbol: "RELIANCE" }}>See a live stock page</Link>
              </Button>
            </div>

            {/* indices strip */}
            <div className="mt-14 w-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {INDICES.map((i) => {
                const up = i.changePct >= 0;
                return (
                  <div key={i.symbol} className="glass rounded-xl p-4 text-left transition hover:border-primary/40">
                    <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{i.name}</div>
                    <div className="mt-2 font-mono text-lg font-semibold">{i.value.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</div>
                    <div className={`mt-1 inline-flex items-center gap-1 text-xs font-mono ${up ? "text-bull" : "text-bear"}`}>
                      {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                      {up ? "+" : ""}{i.change.toFixed(2)} ({i.changePct.toFixed(2)}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* AI summary banner */}
      <section id="ai" className="mx-auto max-w-7xl px-6">
        <div className="glass-strong rounded-2xl p-6 md:p-8 border-primary/30 glow-primary/0 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 size-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative grid md:grid-cols-[auto_1fr_auto] gap-6 items-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent glow-primary animate-float">
              <Brain className="size-6 text-primary-foreground" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-primary">AI Market Pulse</div>
              <p className="mt-1 text-foreground text-base md:text-lg">
                Breadth is <span className="text-bull font-semibold">positive</span> with 1,612 advances vs 1,184 declines.
                Heavyweight financials lifting NIFTY, while metals lag on weak global cues.
                Volatility cooling — INDIA VIX <span className="text-bull">-2.75%</span>. Net institutional flows skewing
                <span className="text-bull"> bullish</span> into close.
              </p>
            </div>
            <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90 glow-emerald">
              <Link to="/dashboard">Open full analysis <ArrowRight className="ml-1.5 size-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* movers + sectors */}
      <section id="markets" className="mx-auto max-w-7xl px-6 py-16 grid lg:grid-cols-3 gap-5">
        <MoversCard title="Top Gainers" icon={<TrendingUp className="size-4 text-bull" />} rows={gainers} />
        <MoversCard title="Top Losers" icon={<TrendingDown className="size-4 text-bear" />} rows={losers} />
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2"><Flame className="size-4 text-accent" /><h3 className="font-semibold">Trending</h3></div>
            <span className="text-xs text-muted-foreground">by volume</span>
          </div>
          <ul className="space-y-2.5">
            {trend.map((s) => (
              <li key={s.symbol}>
                <Link to="/stock/$symbol" params={{ symbol: s.symbol }} className="flex items-center justify-between rounded-lg px-2 py-2 hover:bg-card/60">
                  <div>
                    <div className="font-mono text-sm font-semibold">{s.symbol}</div>
                    <div className="text-xs text-muted-foreground truncate max-w-[160px]">{s.name}</div>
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
      </section>

      {/* sector heatmap */}
      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold">Sector heatmap</h2>
            <p className="text-sm text-muted-foreground">Real-time sector breadth across NSE.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {SECTORS.map((s) => {
            const up = s.change >= 0;
            const intensity = Math.min(1, Math.abs(s.change) / 2.5);
            return (
              <div
                key={s.name}
                className="rounded-xl p-4 border border-border/40 transition hover:scale-[1.02]"
                style={{
                  background: up
                    ? `linear-gradient(135deg, oklch(0.78 0.20 160 / ${0.12 + intensity * 0.28}), oklch(0.20 0.025 260 / 0.7))`
                    : `linear-gradient(135deg, oklch(0.68 0.24 22 / ${0.12 + intensity * 0.28}), oklch(0.20 0.025 260 / 0.7))`,
                }}
              >
                <div className="text-sm font-medium">{s.name}</div>
                <div className={`mt-1 font-mono text-lg font-semibold ${up ? "text-bull" : "text-bear"}`}>
                  {up ? "+" : ""}{s.change.toFixed(2)}%
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-7xl px-6 pb-20">
        <h2 className="font-display text-3xl font-bold text-center">Built for serious traders</h2>
        <p className="mt-2 text-center text-muted-foreground">Every signal you need, none of the noise.</p>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {[
            { i: Brain, t: "Explainable AI ratings", d: "Buy/Sell/Hold probabilities with the exact features that drove the call." },
            { i: LineChart, t: "TradingView-grade charts", d: "20+ indicators, drawings, replay, multi-timeframe & compare." },
            { i: BarChart3, t: "Multi-horizon forecasts", d: "15-min to 5-year scenarios from an LSTM/XGBoost/Transformer ensemble." },
            { i: Activity, t: "Live news with impact", d: "Every headline tagged with directional impact and affected tickers." },
            { i: Shield, t: "SEBI & RBI monitor", d: "Track regulatory shifts the moment they're filed." },
            { i: Zap, t: "Sub-100ms screeners", d: "500+ filters across fundamentals, technicals and AI scores." },
          ].map(({ i: Icon, t, d }) => (
            <div key={t} className="glass rounded-2xl p-6 hover:border-primary/40 transition">
              <div className="size-10 grid place-items-center rounded-xl bg-primary/15 text-primary mb-4">
                <Icon className="size-5" />
              </div>
              <h3 className="font-semibold">{t}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* news strip */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <h2 className="font-display text-2xl font-bold mb-5">Live market intelligence</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {NEWS.slice(0, 4).map((n) => (
            <article key={n.id} className="glass rounded-xl p-5 hover:border-primary/40 transition">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-medium">{n.category}</span>
                <span className="text-muted-foreground">{n.source} • {n.time}</span>
              </div>
              <h3 className="mt-3 font-semibold leading-snug">{n.title}</h3>
              <div className="mt-3 p-3 rounded-lg bg-card/40 border border-border/40">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-primary">
                  <Brain className="size-3" />AI impact
                </div>
                <p className="mt-1 text-sm text-foreground/85">{n.ai}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* cta */}
      <section id="pricing" className="mx-auto max-w-5xl px-6 pb-24">
        <div className="glass-strong rounded-3xl p-10 md:p-14 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/20" />
          <div className="relative">
            <h2 className="font-display text-3xl md:text-4xl font-bold">Trade with conviction.</h2>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
              Free to start. No credit card. Real Indian market data on every screen.
            </p>
            <div className="mt-7 flex justify-center gap-3 flex-wrap">
              <Button asChild size="lg" className="h-12 px-7 bg-primary text-primary-foreground hover:bg-primary/90 glow-primary">
                <Link to="/auth">Create free account</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-7 border-border/60 bg-card/40">
                <Link to="/dashboard">Skip & open terminal</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/40 py-8">
        <div className="mx-auto max-w-7xl px-6 flex items-center justify-between text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Dalal.ai — for research only, not investment advice.</div>
          <div className="flex gap-5">
            <span>Privacy</span><span>Terms</span><span>Contact</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function MoversCard({ title, icon, rows }: { title: string; icon: React.ReactNode; rows: ReturnType<typeof topGainers> }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">{icon}<h3 className="font-semibold">{title}</h3></div>
        <Link to="/dashboard" className="text-xs text-muted-foreground hover:text-foreground">View all</Link>
      </div>
      <ul className="space-y-2.5">
        {rows.map((s) => (
          <li key={s.symbol}>
            <Link to="/stock/$symbol" params={{ symbol: s.symbol }} className="flex items-center justify-between rounded-lg px-2 py-2 hover:bg-card/60">
              <div>
                <div className="font-mono text-sm font-semibold">{s.symbol}</div>
                <div className="text-xs text-muted-foreground truncate max-w-[160px]">{s.name}</div>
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
