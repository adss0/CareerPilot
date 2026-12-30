import { AlarmClock, Inbox, Lightbulb, Loader2, Plus, Search } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CountUp } from "@/components/CountUp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BackendStatus } from "@/features/health/BackendStatus";
import { PeopleToMessage } from "@/features/people/PeopleToMessage";
import { openAddJob } from "@/features/tracker/addJob";
import { useChartColors } from "@/lib/chartColors";
import { formatDate, formatDateTime } from "@/lib/dates";
import { reducedMotion } from "@/lib/motion";

import type { Breakdown } from "./api";
import { DueThisWeek } from "./DueThisWeek";
import type { DashboardViewModel } from "./useDashboardViewModel";

function BreakdownList({ title, rows }: { title: string; rows: Breakdown[] }) {
  if (rows.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{title}</p>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3">
            <span className="truncate">{r.label}</span>
            <span className="text-muted-foreground tabular-nums">
              {r.rate === null ? "-" : `${Math.round(r.rate * 100)}%`} of {r.sent}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const tooltip = {
  contentStyle: {
    background: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--card-foreground)",
  },
  cursor: { fill: "var(--muted)" },
};

// Numbers count up and charts grow the first time only: after that you want the answer.
let introPlayed = false;

export function DashboardView(vm: DashboardViewModel) {
  const colors = useChartColors();
  const [intro] = useState(() => !introPlayed && !reducedMotion());
  useEffect(() => {
    if (!vm.isLoading) introPlayed = true;
  }, [vm.isLoading]);
  const grow = { isAnimationActive: intro, animationDuration: 700 };
  const axis = { fontSize: 12, fill: colors.muted };
  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm">Your job search at a glance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/jobs">
              <Search /> Find jobs
            </Link>
          </Button>
          <Button variant="outline" onClick={openAddJob} title="Ctrl+N">
            <Plus /> Add job
          </Button>
        </div>
      </div>

      {vm.error && <p className="text-destructive text-sm">{vm.error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {vm.isLoading
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
          : vm.stats.map((stat, i) => (
              <Card
                key={stat.label}
                className="motion-rise gap-2"
                style={{ "--i": i } as CSSProperties}
              >
                <CardHeader>
                  <CardDescription>{stat.label}</CardDescription>
                  <CardTitle className="text-3xl tabular-nums">
                    <CountUp value={stat.value} play={intro} />
                  </CardTitle>
                  <CardDescription className="text-xs">{stat.hint}</CardDescription>
                </CardHeader>
              </Card>
            ))}
      </div>

      {!vm.isLoading && !vm.isEmpty && <PeopleToMessage />}
      {!vm.isLoading && !vm.isEmpty && <DueThisWeek />}

      {vm.isEmpty && (
        <Card>
          <CardContent className="text-muted-foreground text-sm">
            No jobs yet.{" "}
            <Link to="/import" className="text-primary underline">
              Import a spreadsheet
            </Link>{" "}
            or{" "}
            <Link to="/applications/new" className="text-primary underline">
              add a job
            </Link>{" "}
            to get started.
          </CardContent>
        </Card>
      )}

      {!vm.isLoading && !vm.isEmpty && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Applications by status</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vm.statusChart} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid vertical={false} stroke={colors.border} />
                  <XAxis
                    dataKey="label"
                    tick={axis}
                    interval={0}
                    angle={-30}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis allowDecimals={false} tick={axis} />
                  <Tooltip {...tooltip} />
                  <Bar
                    {...grow}
                    dataKey="count"
                    name="Applications"
                    fill={colors.primary}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Jobs added per week</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vm.weeklyChart} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid vertical={false} stroke={colors.border} />
                  <XAxis dataKey="week" tick={axis} />
                  <YAxis allowDecimals={false} tick={axis} />
                  <Tooltip {...tooltip} />
                  <Bar
                    {...grow}
                    dataKey="count"
                    name="Added"
                    fill={colors.success}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlarmClock className="size-4" /> Follow-ups due
            </CardTitle>
            <CardDescription>
              Sent applications with no reply, due in the next 7 days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {vm.followUps.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nothing due. 🎉</p>
            ) : (
              <ul className="divide-y">
                {vm.followUps.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <Link to={`/applications/${f.id}`} className="min-w-0 hover:underline">
                      <span className="block truncate font-medium">{f.company}</span>
                      <span className="text-muted-foreground block truncate">{f.role}</span>
                    </Link>
                    <Badge variant={f.overdue ? "destructive" : "secondary"}>
                      {f.overdue ? "Overdue" : formatDate(f.follow_up_at)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Inbox className="size-4" /> Replies
              </CardTitle>
              <CardDescription>
                CareerPilot checks your inbox every 30 minutes.{" "}
                {vm.lastReplyCheck
                  ? `Last checked ${formatDateTime(vm.lastReplyCheck)}.`
                  : "Not checked yet."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                size="sm"
                onClick={vm.checkReplies}
                disabled={vm.isChecking}
              >
                {vm.isChecking ? <Loader2 className="animate-spin" /> : <Inbox />}
                Check replies now
              </Button>
            </CardContent>
          </Card>
          {(vm.avgDaysToReply !== null || vm.byTone.length > 0 || vm.byCv.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="size-4" /> What's working
                </CardTitle>
                <CardDescription>
                  Response rates from applications that have gone out.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                {vm.avgDaysToReply !== null && (
                  <p>
                    Employers reply in{" "}
                    <span className="font-semibold">{vm.avgDaysToReply} days</span> on average.
                  </p>
                )}
                <BreakdownList title="By letter tone" rows={vm.byTone} />
                <BreakdownList title="By CV" rows={vm.byCv} />
              </CardContent>
            </Card>
          )}
          <BackendStatus />
        </div>
      </div>
    </div>
  );
}
