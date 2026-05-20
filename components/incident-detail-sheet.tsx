"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge, severityVariant } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, relativeTime } from "@/lib/utils";

async function getJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json();
}

export function IncidentDetailSheet({
  incidentName,
  open,
  onOpenChange,
}: {
  incidentName: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const q = useQuery({
    queryKey: ["incident", incidentName],
    queryFn: () => getJson(`/api/sentinel/incidents/${incidentName}`),
    enabled: !!incidentName && open,
  });

  const incident = q.data?.incident;
  const alerts = q.data?.alerts ?? [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>
            {q.isPending ? <Skeleton className="h-5 w-64" /> : incident?.properties?.title ?? "Incident"}
          </SheetTitle>
          <SheetDescription>
            {incident ? `Incident #${incident.properties?.incidentNumber} · ${incident.name}` : "—"}
          </SheetDescription>
        </SheetHeader>

        {q.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : !incident ? (
          <div className="text-sm text-muted-foreground">Incident not found.</div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Field label="Severity">
                <Badge variant={severityVariant(incident.properties?.severity)}>
                  {incident.properties?.severity}
                </Badge>
              </Field>
              <Field label="Status">
                <Badge variant="outline">{incident.properties?.status}</Badge>
              </Field>
              <Field label="Owner">{incident.properties?.owner?.assignedTo ?? "Unassigned"}</Field>
              <Field label="Alerts">{incident.properties?.additionalData?.alertsCount ?? 0}</Field>
              <Field label="Created">{formatDate(incident.properties?.createdTimeUtc)}</Field>
              <Field label="Last modified">
                {relativeTime(incident.properties?.lastModifiedTimeUtc)}
              </Field>
            </div>

            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Description
              </div>
              <div className="text-sm whitespace-pre-wrap">
                {incident.properties?.description ?? "—"}
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Tactics
              </div>
              <div className="flex flex-wrap gap-1">
                {(incident.properties?.additionalData?.tactics ?? []).map((t: string) => (
                  <Badge key={t} variant="secondary">{t}</Badge>
                ))}
                {!(incident.properties?.additionalData?.tactics ?? []).length && (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </div>
            </div>

            <Separator />

            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Linked alerts ({alerts.length})
              </div>
              <ul className="space-y-2">
                {alerts.map((a: any) => (
                  <li
                    key={a.id}
                    className="rounded-md border p-3 text-sm flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-medium">{a.properties?.alertDisplayName}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {a.properties?.productName} · {formatDate(a.properties?.startTimeUtc)}
                      </div>
                    </div>
                    <Badge variant={severityVariant(a.properties?.severity)}>
                      {a.properties?.severity}
                    </Badge>
                  </li>
                ))}
                {!alerts.length && (
                  <div className="text-xs text-muted-foreground">No alerts linked.</div>
                )}
              </ul>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}
