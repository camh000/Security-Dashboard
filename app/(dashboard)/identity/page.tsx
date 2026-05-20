"use client";

import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorCallout } from "@/components/error-callout";
import { formatDate } from "@/lib/utils";

async function getJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.json();
}

export default function IdentityPage() {
  return (
    <div>
      <PageHeader title="Identity" description="Users, groups, roles, MFA registration, and applications." />
      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="groups">Groups</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="mfa">MFA</TabsTrigger>
          <TabsTrigger value="apps">Apps</TabsTrigger>
        </TabsList>
        <TabsContent value="users"><UsersTab /></TabsContent>
        <TabsContent value="groups"><GroupsTab /></TabsContent>
        <TabsContent value="roles"><RolesTab /></TabsContent>
        <TabsContent value="mfa"><MfaTab /></TabsContent>
        <TabsContent value="apps"><AppsTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}

function LoadingRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <TableRow key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <TableCell key={j}>
              <Skeleton className="h-4 w-24" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

function UsersTab() {
  const q = useQuery({ queryKey: ["users"], queryFn: () => getJson("/api/graph/users") });
  const users = q.data?.users ?? [];
  return (
    <>
      <ErrorCallout error={q.error?.message} />
      <div className="mb-2 text-sm text-muted-foreground">{q.isPending ? "Loading…" : `${users.length} users`}</div>
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Display name</TableHead>
              <TableHead>UPN</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.isPending ? (
              <LoadingRows cols={6} />
            ) : (
              users.map((u: any) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.displayName}</TableCell>
                  <TableCell className="text-muted-foreground">{u.userPrincipalName}</TableCell>
                  <TableCell>
                    <Badge variant={u.userType === "Guest" ? "secondary" : "outline"}>{u.userType ?? "Member"}</Badge>
                  </TableCell>
                  <TableCell>{u.department ?? "—"}</TableCell>
                  <TableCell>
                    {u.accountEnabled ? (
                      <Badge variant="low">enabled</Badge>
                    ) : (
                      <Badge variant="high">disabled</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(u.createdDateTime)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableShell>
    </>
  );
}

function GroupsTab() {
  const q = useQuery({ queryKey: ["groups"], queryFn: () => getJson("/api/graph/groups") });
  const groups = q.data?.groups ?? [];
  return (
    <>
      <ErrorCallout error={q.error?.message} />
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Security</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.isPending ? (
              <LoadingRows cols={5} />
            ) : (
              groups.map((g: any) => (
                <TableRow key={g.id}>
                  <TableCell className="font-medium">{g.displayName}</TableCell>
                  <TableCell className="text-muted-foreground">{g.description ?? "—"}</TableCell>
                  <TableCell>
                    {g.securityEnabled ? <Badge variant="info">security</Badge> : <Badge variant="outline">—</Badge>}
                  </TableCell>
                  <TableCell>{g.groupTypes?.includes("Unified") ? "M365" : "Security"}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(g.createdDateTime)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableShell>
    </>
  );
}

function RolesTab() {
  const q = useQuery({ queryKey: ["roles"], queryFn: () => getJson("/api/graph/roles") });
  const roles = q.data?.roles ?? [];
  return (
    <>
      <ErrorCallout error={q.error?.message} />
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Members</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.isPending ? (
              <LoadingRows cols={3} />
            ) : (
              roles.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.displayName}</TableCell>
                  <TableCell className="text-muted-foreground">{r.description}</TableCell>
                  <TableCell>
                    <Badge variant={r.memberCount > 5 ? "medium" : "outline"}>{r.memberCount}</Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableShell>
    </>
  );
}

function MfaTab() {
  const q = useQuery({ queryKey: ["mfa"], queryFn: () => getJson("/api/graph/mfa") });
  const mfa = q.data?.mfa ?? [];
  const registered = mfa.filter((m: any) => m.isMfaRegistered).length;
  const unregistered = mfa.length - registered;
  const admins = mfa.filter((m: any) => m.isAdmin);
  const adminsUnregistered = admins.filter((m: any) => !m.isMfaRegistered).length;
  return (
    <>
      <ErrorCallout error={q.error?.message} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Registered</div><div className="text-2xl font-semibold">{registered}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Not registered</div><div className="text-2xl font-semibold">{unregistered}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Admins</div><div className="text-2xl font-semibold">{admins.length}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Admins w/o MFA</div><div className="text-2xl font-semibold text-severity-high">{adminsUnregistered}</div></CardContent></Card>
      </div>
      <TableShell>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>UPN</TableHead>
              <TableHead>Registered</TableHead>
              <TableHead>Default method</TableHead>
              <TableHead>Admin</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.isPending ? (
              <LoadingRows cols={5} />
            ) : (
              mfa.map((m: any) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.userDisplayName}</TableCell>
                  <TableCell className="text-muted-foreground">{m.userPrincipalName}</TableCell>
                  <TableCell>
                    {m.isMfaRegistered ? <Badge variant="low">yes</Badge> : <Badge variant="high">no</Badge>}
                  </TableCell>
                  <TableCell>{m.defaultMfaMethod ?? "—"}</TableCell>
                  <TableCell>{m.isAdmin ? <Badge variant="medium">admin</Badge> : "—"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableShell>
    </>
  );
}

function AppsTab() {
  const q = useQuery({ queryKey: ["apps"], queryFn: () => getJson("/api/graph/apps") });
  const apps = q.data?.applications ?? [];
  const sps = q.data?.servicePrincipals ?? [];
  return (
    <>
      <ErrorCallout error={q.error?.message} />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-2 text-sm font-medium">Applications ({apps.length})</div>
          <TableShell>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Audience</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {q.isPending ? <LoadingRows cols={3} /> : apps.map((a: any) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.displayName}</TableCell>
                    <TableCell className="text-muted-foreground">{a.signInAudience}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(a.createdDateTime)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableShell>
        </div>
        <div>
          <div className="mb-2 text-sm font-medium">Service principals ({sps.length})</div>
          <TableShell>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>App ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {q.isPending ? <LoadingRows cols={3} /> : sps.map((s: any) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.displayName}</TableCell>
                    <TableCell><Badge variant="outline">{s.servicePrincipalType}</Badge></TableCell>
                    <TableCell className="text-muted-foreground text-xs">{s.appId}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableShell>
        </div>
      </div>
    </>
  );
}
