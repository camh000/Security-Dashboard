"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorCallout } from "@/components/error-callout";
import { formatDate } from "@/lib/utils";

async function getJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json();
}

export default function AuditPage() {
  const [hours, setHours] = useState("72");
  const [filter, setFilter] = useState("");
  const q = useQuery({
    queryKey: ["audit", hours],
    queryFn: () => getJson(`/api/graph/audit?hours=${hours}&top=300`),
  });

  const events = useMemo(() => {
    const all: any[] = q.data?.audit ?? [];
    if (!filter) return all;
    return all.filter((e) => {
      const hay = `${e.activityDisplayName} ${e.category} ${e.initiatedBy?.user?.userPrincipalName} ${e.targetResources?.[0]?.displayName}`.toLowerCase();
      return hay.includes(filter.toLowerCase());
    });
  }, [q.data, filter]);

  return (
    <div>
      <PageHeader title="Audit log" description="Directory audit events from Entra ID." />
      <div className="mb-3 flex flex-wrap gap-2 items-center">
        <Select value={hours} onValueChange={setHours}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="24">Last 24h</SelectItem>
            <SelectItem value="72">Last 72h</SelectItem>
            <SelectItem value="168">Last 7d</SelectItem>
            <SelectItem value="720">Last 30d</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder="Filter activity, category, actor, target…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="max-w-sm"
        />
        <div className="ml-auto text-xs text-muted-foreground">
          {q.isPending ? "Loading…" : `${events.length} of ${q.data?.audit?.length ?? 0}`}
        </div>
      </div>
      <ErrorCallout error={q.error?.message} />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Activity</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Result</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {q.isPending ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                    No audit events match.
                  </TableCell>
                </TableRow>
              ) : (
                events.map((e: any) => (
                  <TableRow key={e.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(e.activityDateTime)}
                    </TableCell>
                    <TableCell className="font-medium">{e.activityDisplayName}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{e.category}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {e.initiatedBy?.user?.userPrincipalName ?? "system"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {e.targetResources?.[0]?.displayName ?? "—"}
                    </TableCell>
                    <TableCell>
                      {e.result === "failure" ? (
                        <Badge variant="high">{e.result}</Badge>
                      ) : (
                        <Badge variant="low">{e.result}</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
