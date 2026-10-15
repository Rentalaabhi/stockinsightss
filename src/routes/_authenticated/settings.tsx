import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings as SettingsIcon, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useDensity } from "@/hooks/use-ui-prefs";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings \u2014 NOVA INSIGHTS" },
      { name: "description", content: "Manage your NOVA INSIGHTS preferences." },
      { property: "og:title", content: "Settings \u2014 NOVA INSIGHTS" },
      { property: "og:description", content: "Manage your NOVA INSIGHTS preferences." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://stockinsightss.lovable.app/settings" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Settings \u2014 NOVA INSIGHTS" },
      { name: "twitter:description", content: "Manage your NOVA INSIGHTS preferences." },
    ],
    links: [{ rel: "canonical", href: "https://stockinsightss.lovable.app/settings" }],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [dark, setDark] = useState(true);
  const [alerts, setAlerts] = useState(true);
  const [news, setNews] = useState(true);
  const { density, setDensity } = useDensity();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    nav({ to: "/auth" });
  };

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2"><SettingsIcon className="size-7 text-primary" /> Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, preferences and session.</p>
      </header>

      <Card className="glass-panel space-y-4 p-5">
        <h2 className="font-display text-lg font-semibold">Account</h2>
        <div className="space-y-2"><Label>Email</Label><Input value={email} disabled /></div>
        <Button variant="destructive" onClick={signOut} className="gap-2"><LogOut className="size-4" /> Sign Out</Button>
      </Card>

      <Card className="glass-panel space-y-4 p-5">
        <h2 className="font-display text-lg font-semibold">Appearance</h2>
        <div className="flex items-center justify-between rounded-lg border border-border/40 p-3">
          <div>
            <div className="font-medium">Compact density</div>
            <div className="text-xs text-muted-foreground">Tighter padding and smaller type — more rows on screen for data-heavy views.</div>
          </div>
          <Switch checked={density === "compact"} onCheckedChange={(v) => setDensity(v ? "compact" : "comfortable")} />
        </div>
      </Card>

      <Card className="glass-panel space-y-4 p-5">
        <h2 className="font-display text-lg font-semibold">Preferences</h2>
        {[
          { label: "Dark Mode", val: dark, set: setDark, hint: "Premium dark theme optimised for long sessions." },
          { label: "Price Alerts", val: alerts, set: setAlerts, hint: "Notify when triggers fire." },
          { label: "Breaking News", val: news, set: setNews, hint: "Push critical market headlines." },
        ].map((p) => (
          <div key={p.label} className="flex items-center justify-between rounded-lg border border-border/40 p-3">
            <div><div className="font-medium">{p.label}</div><div className="text-xs text-muted-foreground">{p.hint}</div></div>
            <Switch checked={p.val} onCheckedChange={p.set} />
          </div>
        ))}
      </Card>
    </div>
  );
}
