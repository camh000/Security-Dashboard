"use client";

import { Suspense, useMemo, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge, severityVariant } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorCallout } from "@/components/error-callout";
import { IncidentDetailSheet } from "@/components/incident-detail-sheet";
import { AlertTrendChart } from "@/components/charts/alert-trend-chart";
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

export default function IncidentsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading…</div>}>
      <IncidentsInner />
    </Suspense>
  );
}

function IncidentsInner() {
  const params = useSearchParams();
  const initialFocus = params.get("focus");
  const [selected, setSelected] = useState<string | null>(initialFocus);
  const [open, setOpen] = useState(!!initialFocus);

  useEffect(() => {
    if (initialFocus) {
      setSelected(initialFocus);
      setOpen(true);
    }
  }, [initialFocus]);

  const [filter, setFilter] = useState("");
  const [severity, setSeverity] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  const incidentsQ = useQuery({
    queryKey: ["incidents", "all"],
    queryFn: () => getJson(`/api/sentinel/incidents?top=300`),
  });

  const [days, setDays] = useState<7 | 30>(7);
  const trendQ = useQuery({
    queryKey: ["alertTrend", days],
    queryFn: () =>
      postKql(
        `SecurityAlert | where TimeGenerated > ago(${days}d) | summarize count() by bin(TimeGenerated, 1d), AlertSeverity`,
        days * 24,
      ),
  });

  const filtered = useMemo(() => {
    const all: any[] = incidentsQ.data?.incidents ?? [];
    return all.filter((i) => {
      if (severity !== "all" && (i.properties?.severity ?? "").toLowerCase() !== severity) return false;
      if (status !== "all" && (i.properties?.status ?? "").toLowerCase() !== status) return false;
      if (!filter) return true;
      const hay = `${i.properties?.title} ${i.properties?.owner?.assignedTo ?? ""}`.toLowerCase();
      return hay.includes(filter.toLowerCase());
    });
  }, [incidentsQ.data, filter, severity, status]);

  return (
    <div>
      <PageHeader
        title="Incidents"
        description="Microsoft Sentinel incident queue. Click a row for detail."
      />

      <div className="mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-medium">Alert trend</div>
              <div className="flex gap-1">
                <button
                  className={`px-2 py-0.5 text-xs rounded ${days === 7 ? "bg-primary text-primary-foreground" : "border"}`}
                  onClick={() => setDays(7)}
                >7d</button>
                <button
                  className={`px-2 py-0.5 text-xs rounded ${days === 30 ? "bg-primary text-primary-foreground" : "border"}`}
                  onClick={() => setDays(30)}
                >30d</button>
              </div>
            </div>
            {trendQ.isPending ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <AlertTrendChart rows={trendQ.data?.rows ?? []} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mb-3 flex flex-wrap gap-2 items-center">
        <Select value={severity} onValueChange={setSeverity}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="informational">Informational</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder="Filter title / owner…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="max-w-sm"
        />
        <div className="ml-auto text-xs text-muted-foreground">
          {incidentsQ.isPending
            ? "Loading…"
            : `${filtered.length} of ${incidentsQ.data?.incidents?.length ?? 0} incidents`}
        </div>
      </div>

      <ErrorCallout error={incidentsQ.error?.message} />

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Alerts</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incidentsQ.isPending ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                    No incidents match the current filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((i: any) => (
                  <TableRow
                    key={i.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelected(i.name);
                      setOpen(true);
                    }}
                  >
                    <TableCell className="text-xs text-muted-foreground">
                      {i.properties?.incidentNumber}
                    </TableCell>
                    <TableCell className="font-medium max-w-md truncate">{i.properties?.title}</TableCell>
                    <TableCell>
                      <Badge variant={severityVariant(i.properties?.severity)}>{i.properties?.severity}</Badge>
                    </TableCell>
                    <TableCell><Badge variant="outline">{i.properties?.status}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {i.properties?.owner?.assignedTo ?? "—"}
                    </TableCell>
                    <TableCell>{i.properties?.additionalData?.alertsCount ?? 0}</TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      <div>{relativeTime(i.properties?.createdTimeUtc)}</div>
                      <div className="opacity-60">{formatDate(i.properties?.createdTimeUtc)}</div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <IncidentDetailSheet
        incidentName={selected}
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setSelected(null);
        }}
      />
    </div>
  );
}
