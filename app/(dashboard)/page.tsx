"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ShieldAlert, UserX, MapPinned, Activity } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, severityVariant } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { AlertTrendChart } from "@/components/charts/alert-trend-chart";
import { FailedSigninsChart } from "@/components/charts/failed-signins-chart";
import { Skeleton } from "@/components/ui/skeleton";
import { relativeTime } from "@/lib/utils";
import { ErrorCallout } from "@/components/error-callout";
import { useState } from "react";
import { Button } from "@/components/ui/button";

async function postKql(query: string, timespanHours: number) {
  const res = await fetch("/api/logs/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, timespanHours }),
  });
  if (!res.ok) throw new Error((await res.json()).error ?? "Query failed");
  return res.json();
}

async function getJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json();
}

export default function OverviewPage() {
  const [trendDays, setTrendDays] = useState<7 | 30>(7);

  const trend = useQuery({
    queryKey: ["alertTrend", trendDays],
    queryFn: () =>
      postKql(
        `SecurityAlert | where TimeGenerated > ago(${trendDays}d) | summarize count() by bin(TimeGenerated, 1d), AlertSeverity`,
        trendDays * 24,
      ),
  });

  const failedSignins = useQuery({
    queryKey: ["failedSignins24h"],
    queryFn: () =>
      postKql(
        `SigninLogs | where TimeGenerated > ago(24h) | where ResultType != 0 | summarize count() by bin(TimeGenerated, 1h), ResultType`,
        24,
      ),
  });

  const risky = useQuery({
    queryKey: ["riskyUsers"],
    queryFn: () => getJson("/api/graph/risky-users?eventType=impossibleTravel"),
  });

  const incidents = useQuery({
    queryKey: ["incidents", "top"],
    queryFn: () => getJson("/api/sentinel/incidents?top=200"),
  });

  const openIncidents =
    incidents.data?.incidents?.filter((i: any) =>
      ["New", "Active"].includes(i.properties?.status ?? ""),
    ) ?? [];
  const highSeverity = openIncidents.filter((i: any) =>
    ["High"].includes(i.properties?.severity ?? ""),
  ).length;

  const failedCount =
    failedSignins.data?.rows?.reduce((acc: number, r: any) => acc + Number(r.count_ ?? 0), 0) ?? 0;

  const riskyUsersCount = risky.data?.riskyUsers?.length ?? 0;
  const impossibleTravelCount = risky.data?.riskDetections?.length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Top security signals across Entra ID and Microsoft Sentinel."
      />

      <ErrorCallout error={trend.error?.message ?? incidents.error?.message ?? risky.error?.message} />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          icon={<ShieldAlert className="h-4 w-4" />}
          label="Open incidents"
          value={openIncidents.length}
          sub={`${highSeverity} high severity`}
          href="/incidents"
          loading={incidents.isPending}
        />
        <StatCard
          icon={<Activity className="h-4 w-4" />}
          label="Failed sign-ins (24h)"
          value={failedCount}
          sub="ResultType != 0"
          href="/signins"
          loading={failedSignins.isPending}
        />
        <StatCard
          icon={<UserX className="h-4 w-4" />}
          label="Risky users"
          value={riskyUsersCount}
          sub="riskLevel ≠ none"
          href="/signals"
          loading={risky.isPending}
        />
        <StatCard
          icon={<MapPinned className="h-4 w-4" />}
          label="Impossible travel (7d)"
          value={impossibleTravelCount}
          sub="riskDetections"
          href="/signals"
          loading={risky.isPending}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>Alert trend</CardTitle>
              <CardDescription>SecurityAlert by severity</CardDescription>
            </div>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant={trendDays === 7 ? "default" : "outline"}
                onClick={() => setTrendDays(7)}
              >
                7d
              </Button>
              <Button
                size="sm"
                variant={trendDays === 30 ? "default" : "outline"}
                onClick={() => setTrendDays(30)}
              >
                30d
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {trend.isPending ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <AlertTrendChart rows={trend.data?.rows ?? []} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Failed sign-ins · 24h</CardTitle>
            <CardDescription>By hour, all result types</CardDescription>
          </CardHeader>
          <CardContent>
            {failedSignins.isPending ? (
              <Skeleton className="h-[140px] w-full" />
            ) : (
              <FailedSigninsChart rows={failedSignins.data?.rows ?? []} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top risky users</CardTitle>
            <CardDescription>Latest five by riskLastUpdatedDateTime</CardDescription>
          </CardHeader>
          <CardContent>
            {risky.isPending ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            ) : (risky.data?.riskyUsers ?? []).length === 0 ? (
              <div className="text-sm text-muted-foreground">No risky users — tenant looks clean.</div>
            ) : (
              <ul className="divide-y">
                {risky.data.riskyUsers.slice(0, 5).map((u: any) => (
                  <li key={u.id} className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">{u.userDisplayName}</div>
                      <div className="text-xs text-muted-foreground">{u.userPrincipalName}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={severityVariant(u.riskLevel)}>{u.riskLevel}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {relativeTime(u.riskLastUpdatedDateTime)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent open incidents</CardTitle>
            <CardDescription>New + Active, latest five</CardDescription>
          </CardHeader>
          <CardContent>
            {incidents.isPending ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            ) : openIncidents.length === 0 ? (
              <div className="text-sm text-muted-foreground">No open incidents.</div>
            ) : (
              <ul className="divide-y">
                {openIncidents.slice(0, 5).map((i: any) => (
                  <li key={i.id} className="py-2 flex items-center justify-between gap-3">
                    <Link
                      href={`/incidents?focus=${i.name}`}
                      className="text-sm font-medium hover:underline truncate"
                    >
                      {i.properties?.title}
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={severityVariant(i.properties?.severity)}>
                        {i.properties?.severity}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {relativeTime(i.properties?.createdTimeUtc)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  href,
  loading,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
  href: string;
  loading?: boolean;
}) {
  return (
    <Link href={href}>
      <Card className="transition-colors hover:bg-accent/30">
        <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
          <CardDescription>{label}</CardDescription>
          <span className="text-muted-foreground">{icon}</span>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-7 w-16" />
          ) : (
            <div className="text-2xl font-semibold tabular-nums">{value.toLocaleString()}</div>
          )}
          <div className="text-xs text-muted-foreground mt-1">{sub}</div>
        </CardContent>
      </Card>
    </Link>
  );
}
