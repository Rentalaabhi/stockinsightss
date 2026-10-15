import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Mail, Lock, ArrowRight, Loader2, Sparkles, TrendingUp, Brain, ShieldCheck, Zap, LineChart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Sign in to your NOVA INSIGHTS trading terminal for live Indian market intelligence." },
      { property: "og:title", content: "Sign in \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Sign in to your NOVA INSIGHTS trading terminal for live Indian market intelligence." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/auth" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Sign in \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Sign in to your NOVA INSIGHTS trading terminal for live Indian market intelligence." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/auth" }],
  }),
  ssr: false,
  head: () => ({ meta: [
    { title: "Sign in — Nova Insights" },
    { name: "description", content: "Access your AI-powered Indian stock market intelligence terminal." },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (tab === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/dashboard` },
        });
        if (error) throw error;
        toast.success("Account created. Welcome to Nova Insights.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back.");
      }
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
      if (result.error) {
        const err = result.error as { message?: string; code?: string; status?: number; name?: string };
        const detail = [err.name, err.code, err.status].filter(Boolean).join(" · ");
        toast.error(err.message || "Google sign-in failed", { description: detail || undefined, duration: 10000 });
        setLoading(false);
        return;
      }
      if (result.redirected) return;
      navigate({ to: "/dashboard" });
    } catch (e) {
      const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      toast.error("Google sign-in threw", { description: msg, duration: 10000 });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* Animated aurora background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 size-[520px] rounded-full bg-primary/25 blur-[120px] animate-float" />
        <div className="absolute top-1/3 -right-32 size-[480px] rounded-full bg-accent/25 blur-[140px] animate-float" style={{ animationDelay: "1.4s" }} />
        <div className="absolute bottom-0 left-1/3 size-[420px] rounded-full bg-primary/15 blur-[140px] animate-float" style={{ animationDelay: "2.8s" }} />
        <div className="absolute inset-0 grid-bg opacity-40" />
      </div>

      {/* Left brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 relative">
        <Link to="/auth" className="relative flex items-center gap-2.5 w-fit">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow-primary">
            <Sparkles className="size-5 text-primary-foreground" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">
            NOVA<span className="text-primary"> INSIGHTS</span>
          </span>
        </Link>

        <div className="relative space-y-8 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <span className="size-1.5 rounded-full bg-primary animate-pulse-dot" />
            Live · NSE & BSE Intelligence
          </div>
          <h2 className="font-display text-5xl font-bold leading-[1.05]">
            The market terminal
            <span className="block bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              that thinks ahead.
            </span>
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Multi-horizon AI forecasts, explainable scorecards, and institutional-grade
            charting for every Indian listing — in one Bloomberg-class workspace.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Brain, label: "AI Forecasts", sub: "1D → 1Y horizon" },
              { icon: LineChart, label: "12+ Indicators", sub: "RSI, MACD, Ichimoku…" },
              { icon: TrendingUp, label: "Live Screeners", sub: "Value · Growth · Quality" },
              { icon: ShieldCheck, label: "SEBI Monitor", sub: "Circulars & filings" },
            ].map((f) => (
              <div key={f.label} className="glass rounded-xl p-4 flex items-start gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
                  <f.icon className="size-4" />
                </div>
                <div>
                  <div className="font-semibold text-sm">{f.label}</div>
                  <div className="text-[11px] text-muted-foreground">{f.sub}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { k: "5,400+", v: "Listings" },
              { k: "180ms", v: "Avg query" },
              { k: "v3.2", v: "AI engine" },
            ].map((s) => (
              <div key={s.v} className="glass rounded-xl p-3 text-center">
                <div className="font-display text-lg font-bold text-primary">{s.k}</div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{s.v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs text-muted-foreground flex items-center gap-2">
          <Zap className="size-3 text-primary" />
          For research only. Not investment advice.
        </div>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6 relative">
        <div className="w-full max-w-md glass-strong rounded-3xl p-8 shadow-2xl border border-border/40">
          <div className="lg:hidden flex items-center gap-2.5 mb-6 justify-center">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow-primary">
              <Sparkles className="size-4 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">
              NOVA<span className="text-primary"> INSIGHTS</span>
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="font-display text-3xl font-bold">
              {tab === "signin" ? "Welcome back" : "Create your terminal"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {tab === "signin"
                ? "Sign in to launch the Nova Insights workspace."
                : "Free tier — no card required. Cancel anytime."}
            </p>
          </div>

          <Button onClick={handleGoogle} disabled={loading} variant="outline"
            className="mt-6 w-full h-11 bg-card/40 border-border/60 hover:bg-card/70 transition-all">
            <GoogleIcon /> Continue with Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border/60" />OR<div className="h-px flex-1 bg-border/60" />
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
            <TabsList className="grid grid-cols-2 bg-card/40 border border-border/40">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>
            {(["signin", "signup"] as const).map((t) => (
              <TabsContent key={t} value={t} className="mt-5">
                <form onSubmit={handleEmail} className="space-y-4">
                  <div>
                    <Label htmlFor="email" className="text-xs uppercase tracking-wider text-muted-foreground">Email</Label>
                    <div className="relative mt-1.5">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input id="email" type="email" required value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@firm.com"
                        className="pl-9 h-11 bg-card/40 border-border/60" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="password" className="text-xs uppercase tracking-wider text-muted-foreground">Password</Label>
                    <div className="relative mt-1.5">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input id="password" type="password" required value={password} minLength={6}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="pl-9 h-11 bg-card/40 border-border/60" />
                    </div>
                  </div>
                  <Button type="submit" disabled={loading}
                    className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 glow-primary">
                    {loading ? <Loader2 className="size-4 animate-spin" /> : (
                      <>{t === "signin" ? "Launch terminal" : "Create account"} <ArrowRight className="ml-1.5 size-4" /></>
                    )}
                  </Button>
                </form>
              </TabsContent>
            ))}
          </Tabs>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By continuing you agree to our Terms. Market data is delayed and for research only.
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="size-4 mr-1" viewBox="0 0 24 24">
      <path fill="#FFC107" d="M43.6 20.5h-1.9V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.5-5.2l-6.2-5.2C29.2 35.3 26.7 36 24 36c-5.2 0-9.6-3.1-11.3-7.5l-6.5 5C9.5 39.7 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H24v8h11.3c-.8 2.4-2.3 4.4-4.2 5.8l6.2 5.2C40.9 36.4 44 30.7 44 24c0-1.2-.1-2.4-.4-3.5z"/>
    </svg>
  );
}
