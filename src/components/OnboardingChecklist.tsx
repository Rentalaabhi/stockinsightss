import { Link } from "@tanstack/react-router";
import { CheckCircle2, Circle, Search, ListChecks, Bell, X, Sparkles } from "lucide-react";
import { useOnboarding } from "@/hooks/use-ui-prefs";

export function OnboardingChecklist() {
  const { done, dismissed, ready, dismiss } = useOnboarding();
  if (!ready || dismissed) return null;

  const steps = [
    { key: "search", label: "Search & open a stock", hint: "Press ⌘K or use the search bar", icon: Search, to: "/markets" },
    { key: "watchlist", label: "Add it to a watchlist", hint: "Track what matters to you", icon: ListChecks, to: "/watchlists" },
    { key: "alert", label: "Set your first alert", hint: "Get notified on price moves", icon: Bell, to: "/alerts" },
  ] as const;

  const completed = steps.filter((s) => done[s.key]).length;
  if (completed === steps.length) return null;

  return (
    <div className="glass-strong relative overflow-hidden rounded-2xl p-5">
      <div className="absolute -top-16 -left-10 size-48 rounded-full bg-accent/15 blur-3xl" />
      <button
        onClick={dismiss}
        aria-label="Dismiss getting started"
        className="absolute right-3 top-3 rounded-md p-1 text-muted-foreground hover:bg-card/60 hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      <div className="relative">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-accent" />
          <h3 className="font-display font-semibold">Get started with Nova Insights</h3>
          <span className="ml-1 text-xs text-muted-foreground">{completed}/{steps.length} done</span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-card/80">
          <div className="h-full bg-accent transition-all" style={{ width: `${(completed / steps.length) * 100}%` }} />
        </div>
        <div className="mt-4 grid gap-2.5 md:grid-cols-3">
          {steps.map((s) => {
            const isDone = done[s.key];
            return (
              <Link
                key={s.key}
                to={s.to}
                className={`flex items-start gap-2.5 rounded-xl border p-3 transition-colors ${
                  isDone ? "border-accent/40 bg-accent/10" : "border-border/40 bg-card/40 hover:bg-card/70"
                }`}
              >
                {isDone ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                <div className="min-w-0">
                  <div className={`text-sm font-medium ${isDone ? "line-through opacity-70" : ""}`}>{s.label}</div>
                  <div className="text-xs text-muted-foreground">{s.hint}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
