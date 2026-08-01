import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, LineChart, ListChecks, MessageSquare, MoreHorizontal,
  Grid3x3, Globe2, Brain, GitCompare, Briefcase, Filter, Radar, Newspaper,
  Rocket, Mic2, Layers, Users, CalendarClock, Shield, Beaker, Bell, Settings,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const PRIMARY = [
  { title: "Home", url: "/dashboard", icon: LayoutDashboard },
  { title: "Markets", url: "/markets", icon: LineChart },
  { title: "Watchlist", url: "/watchlists", icon: ListChecks },
  { title: "AI Chat", url: "/ai-chat", icon: MessageSquare },
];

const MORE = [
  { title: "Sector Heatmap", url: "/heatmap", icon: Grid3x3 },
  { title: "Global Markets", url: "/global", icon: Globe2 },
  { title: "AI Analysis", url: "/ai-analysis", icon: Brain },
  { title: "Compare", url: "/compare", icon: GitCompare },
  { title: "Portfolio", url: "/portfolio", icon: Briefcase },
  { title: "Screeners", url: "/screeners", icon: Filter },
  { title: "Technical Scanner", url: "/scanner", icon: Radar },
  { title: "News", url: "/news", icon: Newspaper },
  { title: "IPO Center", url: "/ipo", icon: Rocket },
  { title: "Earnings Whisper", url: "/earnings", icon: Mic2 },
  { title: "Options Pain", url: "/options", icon: Layers },
  { title: "Smart Money Flow", url: "/flows", icon: Users },
  { title: "Corporate Actions", url: "/corporate-actions", icon: CalendarClock },
  { title: "Economic Calendar", url: "/economic-calendar", icon: CalendarClock },
  { title: "SEBI Updates", url: "/sebi", icon: Shield },
  { title: "Backtester", url: "/backtest", icon: Beaker },
  { title: "Alerts", url: "/alerts", icon: Bell },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function MobileBottomNav() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border/50 bg-background/90 backdrop-blur-xl md:hidden print:hidden">
      <div className="grid grid-cols-5">
        {PRIMARY.map((item) => {
          const active = pathname === item.url || pathname.startsWith(item.url + "/");
          return (
            <Link
              key={item.url}
              to={item.url}
              className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon className="size-5" />
              {item.title}
            </Link>
          );
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-muted-foreground">
            <MoreHorizontal className="size-5" />
            More
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[75vh] overflow-auto">
            <SheetHeader>
              <SheetTitle>All modules</SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-3 gap-2 p-4 pt-2">
              {MORE.map((item) => (
                <Link
                  key={item.url}
                  to={item.url}
                  onClick={() => setOpen(false)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-border/40 bg-card/40 p-3 text-center text-[11px] hover:bg-card/70"
                >
                  <item.icon className="size-5 text-primary" />
                  <span className="leading-tight">{item.title}</span>
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
