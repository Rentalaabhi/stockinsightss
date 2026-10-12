import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { Activity, ArrowUpRight, Eye, Globe2, LockKeyhole, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/developer-analytics")({
  head: () => ({
    meta: [
      { title: "Developer Analytics — Nova Insights" },
      { name: "description", content: "Private traffic and page-use analytics for Nova Insights." },
      { property: "og:title", content: "Developer Analytics — Nova Insights" },
      { property: "og:description", content: "Private traffic and page-use analytics for Nova Insights." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeveloperAnalyticsPage,
});

type DailyStat = { date: string; visits: number; pageViews: number };
type RankedStat = { label: string; value: number };
type AnalyticsReport = {
  visits: number;
  pageViews: number;
  daily: DailyStat[];
  topPages: RankedStat[];
  sources: RankedStat[];
};

const numberFormat = new Intl.NumberFormat("en-IN");

async function loadAnalytics(days: number): Promise<AnalyticsReport> {
  const { data, error } = await supabase.rpc("get_admin_analytics", { _days: days });
  if (error) throw error;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Analytics report is unavailable.");
  }
  return data as unknown as AnalyticsReport;
}

function DeveloperAnalyticsPage() {
  const [days, setDays] = useState(30);
  const { data, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["developer-analytics", days],
    queryFn: () => loadAnalytics(days),
    staleTime: 30_000,
  });

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Activity className="size-5 text-primary" />
            <Badge variant="outline" className="border-primary/30 text-primary">PRIVATE · ADMIN</Badge>
          </div>
          <h1 className="font-display text-2xl font-bold">Developer analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">Where visits come from and which pages traders open.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={String(days)} onValueChange={(value) => setDays(Number(value))}>
            <SelectTrigger className="w-32" aria-label="Analytics date range"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" aria-label="Refresh analytics" title="Refresh analytics" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      {error ? (
        <Card className="border-destructive/30">
          <CardContent className="flex items-start gap-3 py-5">
            <LockKeyhole className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div>
              <p className="font-medium">Analytics access is restricted</p>
              <p className="mt-1 text-sm text-muted-foreground">Sign in as rentalaabhi@gmail.com to view these reports.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <MetricCard icon={Globe2} label={`Visits · ${days} days`} value={data?.visits} loading={isLoading} />
            <MetricCard icon={Eye} label={`Page views · ${days} days`} value={data?.pageViews} loading={isLoading} />
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Visits over time</CardTitle>
              <CardDescription>Daily visits and page views · UTC</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-64 w-full" /> : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data?.daily ?? []} margin={{ top: 12, right: 8, bottom: 0, left: -16 }}>
                      <defs>
                        <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={28} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, color: "var(--color-foreground)" }} />
                      <Area type="monotone" dataKey="visits" name="Visits" stroke="var(--color-primary)" strokeWidth={2} fill="url(#visitsFill)" />
                      <Area type="monotone" dataKey="pageViews" name="Page views" stroke="var(--color-accent)" strokeWidth={1.5} fill="none" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 xl:grid-cols-2">
            <RankedPanel title="Most-used pages" description={`Page views · last ${days} days`} rows={data?.topPages ?? []} loading={isLoading} icon={ArrowUpRight} />
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Visit sources</CardTitle>
                <CardDescription>External referring sites · last {days} days</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? <Skeleton className="h-56 w-full" /> : (data?.sources.length ?? 0) === 0 ? (
                  <EmptyState text="No visits have been recorded for this period yet." />
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data?.sources ?? []} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 8 }}>
                        <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
                        <YAxis type="category" dataKey="label" width={105} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
                        <Tooltip cursor={{ fill: "var(--color-muted)" }} contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, color: "var(--color-foreground)" }} />
                        <Bar dataKey="value" name="Visits" fill="var(--color-accent)" radius={[0, 4, 4, 0]} barSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          <p className="text-xs text-muted-foreground">Visit sources show external site names only. Direct means no external referrer was recorded. Tracking starts with this update.</p>
        </>
      )}
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, loading }: { icon: typeof Activity; label: string; value?: number; loading: boolean }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-5">
        <div className="grid size-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><Icon className="size-5" /></div>
        <div className="min-w-0">
          {loading ? <Skeleton className="mb-2 h-7 w-20" /> : <p className="font-display text-2xl font-semibold tabular-nums">{numberFormat.format(value ?? 0)}</p>}
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function RankedPanel({ title, description, rows, loading, icon: Icon }: { title: string; description: string; rows: RankedStat[]; loading: boolean; icon: typeof ArrowUpRight }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? <div className="space-y-3">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-8 w-full" />)}</div> : rows.length === 0 ? (
          <EmptyState text="No visits have been recorded for this period yet." />
        ) : (
          <div className="divide-y divide-border/60">
            {rows.map((row, index) => (
              <div key={row.label} className="flex min-h-10 items-center gap-3 py-2">
                <span className="w-5 shrink-0 font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                <Icon className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate font-mono text-sm" title={row.label}>{row.label}</span>
                <span className="shrink-0 tabular-nums text-sm font-medium">{numberFormat.format(row.value)}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="grid min-h-40 place-items-center text-center text-sm text-muted-foreground">{text}</div>;
}