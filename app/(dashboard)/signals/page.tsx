"use client";

import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge, severityVariant } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorCallout } from "@/components/error-callout";
import { FailedSigninsChart } from "@/components/charts/failed-signins-chart";
import { formatDate, relativeTime } from "@/lib/utils";

async function getJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json();
}

async function postKql(query: string, timespanHours: number) {
  const res = await fetch("/api/logs/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, timespanHours }),
  });
  if (!res.ok) throw new Error((await res.json()).error ?? "Query failed");
  return res.json();
}

export default function SignalsPage() {
  const risky = useQuery({
    queryKey: ["riskyUsers", "impossibleTravel"],
    queryFn: () => getJson("/api/graph/risky-users?eventType=impossibleTravel"),
  });
  const failed = useQuery({
    queryKey: ["failedSignins24h", "signals"],
    queryFn: () =>
      postKql(
        `SigninLogs | where TimeGenerated > ago(24h) | where ResultType != 0 | summarize count() by bin(TimeGenerated, 1h), ResultType`,
        24,
      ),
  });
  const allRisk = useQuery({
    queryKey: ["riskyUsers", "all"],
    queryFn: () => getJson("/api/graph/risky-users"),
  });

  return (
    <div>
      <PageHeader title="Top signals" description="The signals worth your attention right now." />
      <ErrorCallout error={risky.error?.message ?? failed.error?.message ?? allRisk.error?.message} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Impossible travel — 7 days</CardTitle>
            <CardDescription>identityProtection / riskDetections, riskEventType = impossibleTravel</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Risk</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {risky.isPending ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (risky.data?.riskDetections ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-6">
                      No impossible-travel detections in the window.
                    </TableCell>
                  </TableRow>
                ) : (
                  risky.data.riskDetections.map((d: any) => (
                    <TableRow key={d.id}>
                      <TableCell className="text-xs text-muted-foreground">
                        {relativeTime(d.detectedDateTime)}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{d.userDisplayName}</div>
                        <div className="text-xs text-muted-foreground">{d.userPrincipalName}</div>
                      </TableCell>
                      <TableCell className="text-xs font-mono">{d.ipAddress}</TableCell>
                      <TableCell className="text-xs">
                        {d.location?.city}
                        {d.location?.countryOrRegion ? `, ${d.location.countryOrRegion}` : ""}
                      </TableCell>
                      <TableCell>
                        <Badge variant={severityVariant(d.riskLevel)}>{d.riskLevel}</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Failed sign-ins · 24h</CardTitle>
            <CardDescription>Grouped by hour, any ResultType ≠ 0</CardDescription>
          </CardHeader>
          <CardContent>
            {failed.isPending ? (
              <Skeleton className="h-[140px] w-full" />
            ) : (
              <FailedSigninsChart rows={failed.data?.rows ?? []} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-5">
        <Card>
          <CardHeader>
            <CardTitle>Risky users</CardTitle>
            <CardDescription>identityProtection / riskyUsers, riskLevel ≠ none</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Risk level</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Last updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allRisk.isPending ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 4 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (allRisk.data?.riskyUsers ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-6">
                      No risky users.
                    </TableCell>
                  </TableRow>
                ) : (
                  allRisk.data.riskyUsers.map((u: any) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="font-medium">{u.userDisplayName}</div>
                        <div className="text-xs text-muted-foreground">{u.userPrincipalName}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={severityVariant(u.riskLevel)}>{u.riskLevel}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{u.riskState}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(u.riskLastUpdatedDateTime)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
