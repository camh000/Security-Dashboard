"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge, severityVariant } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorCallout } from "@/components/error-callout";
import { formatDate, relativeTime } from "@/lib/utils";

async function getJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json();
}

export default function SigninsPage() {
  const [hours, setHours] = useState("24");
  const [filter, setFilter] = useState("");
  const [result, setResult] = useState<"all" | "success" | "failure">("all");

  const q = useQuery({
    queryKey: ["signins", hours],
    queryFn: () => getJson(`/api/graph/signins?hours=${hours}&top=300`),
  });

  const signins = useMemo(() => {
    const all: any[] = q.data?.signins ?? [];
    return all.filter((s) => {
      if (result === "success" && (s.status?.errorCode ?? 0) !== 0) return false;
      if (result === "failure" && (s.status?.errorCode ?? 0) === 0) return false;
      if (!filter) return true;
      const hay =
        `${s.userPrincipalName} ${s.userDisplayName} ${s.appDisplayName} ${s.ipAddress} ${s.location?.city} ${s.location?.countryOrRegion}`.toLowerCase();
      return hay.includes(filter.toLowerCase());
    });
  }, [q.data, filter, result]);

  return (
    <div>
      <PageHeader
        title="Sign-ins"
        description="Entra ID sign-in activity. Live mode requires Entra ID P1 + AuditLog.Read.All."
      />

      <div className="mb-3 flex flex-wrap gap-2 items-center">
        <Select value={hours} onValueChange={setHours}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Last 1h</SelectItem>
            <SelectItem value="24">Last 24h</SelectItem>
            <SelectItem value="72">Last 72h</SelectItem>
            <SelectItem value="168">Last 7d</SelectItem>
          </SelectContent>
        </Select>
        <Select value={result} onValueChange={(v) => setResult(v as any)}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All results</SelectItem>
            <SelectItem value="success">Success only</SelectItem>
            <SelectItem value="failure">Failure only</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder="Filter by UPN, app, IP, location…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="max-w-sm"
        />
        <div className="ml-auto text-xs text-muted-foreground">
          {q.isPending ? "Loading…" : `${signins.length} of ${q.data?.signins?.length ?? 0} sign-ins`}
        </div>
      </div>

      <ErrorCallout error={q.error?.message} />

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>User</TableHead>
                <TableHead>App</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Risk</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {q.isPending ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : signins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                    No sign-ins match the current filter.
                  </TableCell>
                </TableRow>
              ) : (
                signins.map((s: any) => {
                  const success = (s.status?.errorCode ?? 0) === 0;
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                        <div>{relativeTime(s.createdDateTime)}</div>
                        <div className="opacity-60">{formatDate(s.createdDateTime)}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{s.userDisplayName}</div>
                        <div className="text-xs text-muted-foreground">{s.userPrincipalName}</div>
                      </TableCell>
                      <TableCell>{s.appDisplayName}</TableCell>
                      <TableCell className="text-xs font-mono">{s.ipAddress}</TableCell>
                      <TableCell className="text-xs">
                        {s.location?.city}
                        {s.location?.countryOrRegion ? `, ${s.location.countryOrRegion}` : ""}
                      </TableCell>
                      <TableCell>
                        {success ? (
                          <Badge variant="low">success</Badge>
                        ) : (
                          <Badge variant="high">{s.status?.errorCode} · {s.status?.failureReason ?? "fail"}</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {s.riskLevelDuringSignIn && s.riskLevelDuringSignIn !== "none" ? (
                          <Badge variant={severityVariant(s.riskLevelDuringSignIn)}>{s.riskLevelDuringSignIn}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
