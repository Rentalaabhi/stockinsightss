import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard, LineChart, Brain, Briefcase, ListChecks, Filter,
  Newspaper, CalendarClock, Shield, MessageSquare, Bell, Settings, GitCompare, TrendingUp,
} from "lucide-react";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from "@/components/ui/command";
import { STOCKS } from "@/lib/market-data";
import { NSE_DIRECTORY_UNIQUE } from "@/lib/nse-directory";

const NAV = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { label: "Markets", to: "/markets", icon: LineChart },
  { label: "AI Analysis", to: "/ai-analysis", icon: Brain },
  { label: "Portfolio", to: "/portfolio", icon: Briefcase },
  { label: "Watchlists", to: "/watchlists", icon: ListChecks },
  { label: "Screeners", to: "/screeners", icon: Filter },
  { label: "Compare Stocks", to: "/compare", icon: GitCompare },
  { label: "News", to: "/news", icon: Newspaper },
  { label: "Corporate Actions", to: "/corporate-actions", icon: CalendarClock },
  { label: "Economic Calendar", to: "/economic-calendar", icon: CalendarClock },
  { label: "SEBI Updates", to: "/sebi", icon: Shield },
  { label: "AI Chat", to: "/ai-chat", icon: MessageSquare },
  { label: "Alerts", to: "/alerts", icon: Bell },
  { label: "Settings", to: "/settings", icon: Settings },
] as const;

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const priceBySym = new Map(STOCKS.map((s) => [s.symbol, s] as const));
  const stocks = NSE_DIRECTORY_UNIQUE.slice(0, 80);

  const go = (fn: () => void) => { setOpen(false); fn(); };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search stocks, pages, actions…  (⌘K)" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Navigate">
          {NAV.map((n) => (
            <CommandItem key={n.to} value={`nav ${n.label}`} onSelect={() => go(() => navigate({ to: n.to }))}>
              <n.icon className="mr-2 size-4 text-primary" />
              {n.label}
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Stocks">
          {stocks.map((s) => {
            const p = priceBySym.get(s.symbol);
            return (
              <CommandItem
                key={s.symbol}
                value={`${s.symbol} ${s.name}`}
                onSelect={() => go(() => navigate({ to: "/stock/$symbol", params: { symbol: s.symbol } }))}
              >
                <TrendingUp className="mr-2 size-4 text-accent" />
                <span className="font-mono font-semibold mr-2">{s.symbol}</span>
                <span className="text-muted-foreground truncate">{s.name}</span>
                {p && (
                  <span className={`ml-auto font-mono text-xs ${p.changePct >= 0 ? "text-bull" : "text-bear"}`}>
                    {p.changePct >= 0 ? "+" : ""}{p.changePct.toFixed(2)}%
                  </span>
                )}
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
