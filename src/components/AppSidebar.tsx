import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, LineChart, Brain, Briefcase, ListChecks, Filter, GitCompare,
  Newspaper, CalendarClock, Shield, MessageSquare, Bell, Settings, Sparkles,
  Layers, Users, Mic2, Beaker, Globe2, Grid3x3, Rocket, Radar, ChartNoAxesCombined,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";

const main = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Markets", url: "/markets", icon: LineChart },
  { title: "Sector Heatmap", url: "/heatmap", icon: Grid3x3 },
  { title: "Global Markets", url: "/global", icon: Globe2 },
  { title: "AI Analysis", url: "/ai-analysis", icon: Brain },
  { title: "Compare", url: "/compare", icon: GitCompare },
  { title: "Portfolio", url: "/portfolio", icon: Briefcase },
  { title: "Watchlists", url: "/watchlists", icon: ListChecks },
  { title: "Screeners", url: "/screeners", icon: Filter },
  { title: "Technical Scanner", url: "/scanner", icon: Radar },
  { title: "Developer analytics", url: "/developer-analytics", icon: ChartNoAxesCombined },
];
const research = [
  { title: "News", url: "/news", icon: Newspaper },
  { title: "IPO Center", url: "/ipo", icon: Rocket },
  { title: "Earnings Whisper", url: "/earnings", icon: Mic2 },
  { title: "Options Pain", url: "/options", icon: Layers },
  { title: "Smart Money Flow", url: "/flows", icon: Users },
  { title: "Corporate Actions", url: "/corporate-actions", icon: CalendarClock },
  { title: "Economic Calendar", url: "/economic-calendar", icon: CalendarClock },
  { title: "SEBI Updates", url: "/sebi", icon: Shield },
];
const tools = [
  { title: "Backtester", url: "/backtest", icon: Beaker },
  { title: "AI Chat", url: "/ai-chat", icon: MessageSquare },
  { title: "Alerts", url: "/alerts", icon: Bell },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar({ userEmail }: { userEmail?: string }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const visibleMain = main.filter((item) =>
    item.title !== "Developer analytics" || userEmail?.toLowerCase() === "rentalaabhi@gmail.com",
  );

  const renderGroup = (label: string, items: typeof main) => (
    <SidebarGroup>
      {!collapsed && <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70">{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const active = pathname === item.url || pathname.startsWith(item.url + "/");
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  className={active
                    ? "bg-gradient-to-r from-primary/20 to-accent/10 text-foreground border border-primary/30 [&>svg]:text-primary"
                    : "hover:bg-sidebar-accent/50"}
                >
                  <Link
                    to={item.url as string}
                    className="flex items-center gap-3"
                    onClick={() => {
                      if (isMobile) setOpenMobile(false);
                    }}
                  >
                    <item.icon className="size-4" />
                    {!collapsed && <span className="font-medium">{item.title}</span>}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border/60">
      <SidebarHeader className="border-b border-sidebar-border/50 px-4 py-4">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => { if (isMobile) setOpenMobile(false); }}>
          <div className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow-primary">
            <Sparkles className="size-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-bold tracking-tight">NOVA<span className="text-primary"> INSIGHTS</span></span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Terminal v1</span>
            </div>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {renderGroup("Workspace", visibleMain)}
        {renderGroup("Research", research)}
        {renderGroup("Tools", tools)}
      </SidebarContent>
    </Sidebar>
  );
}
