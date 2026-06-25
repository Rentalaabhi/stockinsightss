import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Sparkles, Mail, Lock, ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — Dalal.ai" }, { name: "description", content: "Access your AI-powered Indian stock market terminal." }] }),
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
        toast.success("Account created. You're in.");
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
      console.log("[google-oauth] result", result);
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
      console.error("[google-oauth] threw", e);
      const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      toast.error("Google sign-in threw", { description: msg, duration: 10000 });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 grid-bg">
      {/* left brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-accent/15 pointer-events-none" />
        <div className="relative flex items-center gap-2.5">
          <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow-primary">
            <Sparkles className="size-5 text-primary-foreground" />
          </div>
          <span className="font-display text-xl font-bold">DALAL<span className="text-primary">.ai</span></span>
        </div>
        <div className="relative space-y-6 max-w-md">
          <h2 className="font-display text-4xl font-bold leading-tight">
            The terminal that
            <span className="block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">thinks ahead.</span>
          </h2>
          <p className="text-muted-foreground">
            Multi-horizon forecasts, explainable AI ratings and institutional-grade
            charting for every NSE & BSE listing.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { k: "5,400+", v: "Listings" },
              { k: "180ms", v: "Avg query" },
              { k: "v3.2", v: "AI engine" },
            ].map((s) => (
              <div key={s.v} className="glass rounded-xl p-4 text-center">
                <div className="font-display text-lg font-bold text-primary">{s.k}</div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{s.v}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-muted-foreground">For research only. Not investment advice.</div>
      </div>

      {/* right form */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md glass-strong rounded-2xl p-8">
          <div className="lg:hidden flex items-center gap-2.5 mb-6 justify-center">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow-primary">
              <Sparkles className="size-4 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">DALAL<span className="text-primary">.ai</span></span>
          </div>
          <h1 className="font-display text-2xl font-bold">Welcome back</h1>
          <p className="text-sm text-muted-foreground mt-1">Sign in to launch the terminal.</p>

          <Button onClick={handleGoogle} disabled={loading} variant="outline"
            className="mt-6 w-full h-11 bg-card/40 border-border/60 hover:bg-card/70">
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
                      <>{t === "signin" ? "Sign in" : "Create account"} <ArrowRight className="ml-1.5 size-4" /></>
                    )}
                  </Button>
                </form>
              </TabsContent>
            ))}
          </Tabs>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By continuing you agree to our Terms. Markets data is delayed and for research only.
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
