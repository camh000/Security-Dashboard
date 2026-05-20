"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play, Save, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { KqlEditor } from "@/components/kql-editor";
import { ErrorCallout } from "@/components/error-callout";
import { Separator } from "@/components/ui/separator";

const DEFAULT_QUERY =
  "SigninLogs\n| where TimeGenerated > ago(24h)\n| where ResultType != 0\n| project TimeGenerated, UserPrincipalName, AppDisplayName, ResultType, IPAddress, Location\n| order by TimeGenerated desc\n| take 100";

async function postKql(query: string, timespanHours: number) {
  const res = await fetch("/api/logs/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, timespanHours }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? "Query failed");
  return data;
}

async function getSaved() {
  const res = await fetch("/api/logs/saved");
  if (!res.ok) throw new Error("Failed to load saved queries");
  return res.json();
}

export default function HuntingPage() {
  const qc = useQueryClient();
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [hours, setHours] = useState("24");
  const [saveName, setSaveName] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [result, setResult] = useState<any>(null);

  const saved = useQuery({ queryKey: ["savedQueries"], queryFn: getSaved });

  const run = useMutation({
    mutationFn: () => postKql(query, Number(hours)),
    onSuccess: (data) => {
      setError(undefined);
      setResult(data);
    },
    onError: (err: any) => {
      setError(err?.message ?? String(err));
      setResult(null);
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/logs/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: saveName, query, timespanHours: Number(hours) }),
      });
      if (!res.ok) throw new Error((await res.json())?.error ?? "Save failed");
      return res.json();
    },
    onSuccess: () => {
      setSaveName("");
      qc.invalidateQueries({ queryKey: ["savedQueries"] });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/logs/saved?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["savedQueries"] }),
  });

  useEffect(() => {
    if (run.data) setResult(run.data);
  }, [run.data]);

  return (
    <div>
      <PageHeader
        title="KQL hunting"
        description="Run arbitrary KQL against the Sentinel workspace. Read-only — control commands are rejected."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <KqlEditor value={query} onChange={setQuery} />

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => run.mutate()} disabled={run.isPending} size="sm">
              <Play className="h-4 w-4" /> {run.isPending ? "Running…" : "Run"}
            </Button>
            <Select value={hours} onValueChange={setHours}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Last 1h</SelectItem>
                <SelectItem value="24">Last 24h</SelectItem>
                <SelectItem value="72">Last 72h</SelectItem>
                <SelectItem value="168">Last 7d</SelectItem>
                <SelectItem value="720">Last 30d</SelectItem>
              </SelectContent>
            </Select>
            <Separator orientation="vertical" className="mx-1 h-6" />
            <Input
              placeholder="Save as…"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              className="w-44"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => save.mutate()}
              disabled={!saveName.trim() || save.isPending}
            >
              <Save className="h-4 w-4" /> Save
            </Button>
          </div>

          <ErrorCallout error={error} />

          {result && (
            <Card>
              <CardContent className="p-0">
                <div className="px-4 py-2 border-b flex items-center justify-between">
                  <div className="text-xs text-muted-foreground">
                    {result.rowCount?.toLocaleString()} rows · {result.durationMs} ms
                  </div>
                  <Badge variant="outline">{result.columns?.length ?? 0} columns</Badge>
                </div>
                <div className="max-h-[440px] overflow-auto scrollbar-thin">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {(result.columns ?? []).map((c: any) => (
                          <TableHead key={c.name}>{c.name}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(result.rows ?? []).slice(0, 500).map((r: any, i: number) => (
                        <TableRow key={i}>
                          {(result.columns ?? []).map((c: any) => (
                            <TableCell key={c.name} className="text-xs font-mono whitespace-nowrap">
                              {formatCell(r[c.name])}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="text-sm font-medium mb-2">Saved queries</div>
            {saved.isPending ? (
              <div className="text-sm text-muted-foreground">Loading…</div>
            ) : (saved.data?.queries ?? []).length === 0 ? (
              <div className="text-xs text-muted-foreground">
                No saved queries yet. Use the “Save as” field to add one.
              </div>
            ) : (
              <ul className="space-y-2">
                {saved.data.queries.map((q: any) => (
                  <li key={q.id} className="rounded border p-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        className="text-left font-medium hover:underline truncate"
                        onClick={() => {
                          setQuery(q.query);
                          setHours(String(q.timespanHours ?? 24));
                        }}
                      >
                        {q.name}
                      </button>
                      <button
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => remove.mutate(q.id)}
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1 text-[11px] text-muted-foreground line-clamp-2 font-mono">
                      {q.query}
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

function formatCell(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string") {
    if (v.length > 200) return v.slice(0, 200) + "…";
    return v;
  }
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  try {
    const s = JSON.stringify(v);
    return s.length > 200 ? s.slice(0, 200) + "…" : s;
  } catch {
    return String(v);
  }
}
