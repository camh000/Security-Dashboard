#!/usr/bin/env tsx
/**
 * One-command live integration test.
 *
 * Usage (on a workstation with outbound access to Microsoft endpoints):
 *
 *   MODE=live \
 *   AZURE_TENANT_ID=... AZURE_CLIENT_ID=... AZURE_CLIENT_SECRET=... \
 *   SENTINEL_SUBSCRIPTION_ID=... SENTINEL_RESOURCE_GROUP=... SENTINEL_WORKSPACE_NAME=... \
 *   LOG_ANALYTICS_WORKSPACE_ID=... \
 *   npm run smoke:live
 *
 * Exits non-zero on any failure. Each row prints a fix hint.
 */

process.env.MODE = process.env.MODE ?? "live";

import { ClientSecretCredential } from "@azure/identity";

type Check = { name: string; run: () => Promise<string> };

const required = [
  "AZURE_TENANT_ID",
  "AZURE_CLIENT_ID",
  "AZURE_CLIENT_SECRET",
  "SENTINEL_SUBSCRIPTION_ID",
  "SENTINEL_RESOURCE_GROUP",
  "SENTINEL_WORKSPACE_NAME",
  "LOG_ANALYTICS_WORKSPACE_ID",
];

for (const k of required) {
  if (!process.env[k]) {
    console.error(`Missing env var: ${k}. See .env.example.`);
    process.exit(2);
  }
}

const cred = new ClientSecretCredential(
  process.env.AZURE_TENANT_ID!,
  process.env.AZURE_CLIENT_ID!,
  process.env.AZURE_CLIENT_SECRET!,
);

async function tok(audience: string): Promise<string> {
  const t = await cred.getToken(audience);
  if (!t) throw new Error("token null");
  return t.token;
}

async function graph(path: string): Promise<any> {
  const token = await tok("https://graph.microsoft.com/.default");
  const res = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${body.slice(0, 300)}`);
  }
  return res.json();
}

async function arm(path: string): Promise<any> {
  const token = await tok("https://management.azure.com/.default");
  const res = await fetch(`https://management.azure.com${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${body.slice(0, 300)}`);
  }
  return res.json();
}

async function kql(query: string): Promise<any> {
  const token = await tok("https://api.loganalytics.io/.default");
  const wsId = process.env.LOG_ANALYTICS_WORKSPACE_ID!;
  const res = await fetch(`https://api.loganalytics.io/v1/workspaces/${wsId}/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, timespan: "PT1H" }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${body.slice(0, 300)}`);
  }
  return res.json();
}

const checks: Check[] = [
  {
    name: "auth.graph",
    run: async () => {
      const t = await cred.getToken("https://graph.microsoft.com/.default");
      const secs = Math.floor((t!.expiresOnTimestamp - Date.now()) / 1000);
      return `token acquired (expires in ${secs}s)`;
    },
  },
  {
    name: "auth.arm",
    run: async () => {
      const t = await cred.getToken("https://management.azure.com/.default");
      const secs = Math.floor((t!.expiresOnTimestamp - Date.now()) / 1000);
      return `token acquired (expires in ${secs}s)`;
    },
  },
  {
    name: "auth.logs",
    run: async () => {
      const t = await cred.getToken("https://api.loganalytics.io/.default");
      const secs = Math.floor((t!.expiresOnTimestamp - Date.now()) / 1000);
      return `token acquired (expires in ${secs}s)`;
    },
  },
  {
    name: "graph.users",
    run: async () => {
      const j = await graph("/users?$select=id,displayName&$top=5");
      return `returned ${j.value?.length ?? 0} users`;
    },
  },
  {
    name: "graph.groups",
    run: async () => {
      const j = await graph("/groups?$select=id,displayName&$top=5");
      return `returned ${j.value?.length ?? 0} groups`;
    },
  },
  {
    name: "graph.directoryRoles",
    run: async () => {
      const j = await graph("/directoryRoles");
      return `returned ${j.value?.length ?? 0} roles`;
    },
  },
  {
    name: "graph.mfa",
    run: async () => {
      const j = await graph("/reports/authenticationMethods/userRegistrationDetails?$top=5");
      return `userRegistrationDetails ok (${j.value?.length ?? 0} rows)`;
    },
  },
  {
    name: "graph.riskyUsers",
    run: async () => {
      const j = await graph("/identityProtection/riskyUsers?$top=5");
      return `returned ${j.value?.length ?? 0} risky users`;
    },
  },
  {
    name: "graph.signins",
    run: async () => {
      const j = await graph("/auditLogs/signIns?$top=1");
      return `signIns endpoint reachable (${j.value?.length ?? 0} rows in sample)`;
    },
  },
  {
    name: "graph.audit",
    run: async () => {
      const j = await graph("/auditLogs/directoryAudits?$top=1");
      return `directoryAudits endpoint reachable (${j.value?.length ?? 0} rows in sample)`;
    },
  },
  {
    name: "graph.apps",
    run: async () => {
      const j = await graph("/applications?$top=5");
      return `returned ${j.value?.length ?? 0} applications`;
    },
  },
  {
    name: "sentinel.incidents",
    run: async () => {
      const url =
        `/subscriptions/${process.env.SENTINEL_SUBSCRIPTION_ID}` +
        `/resourceGroups/${process.env.SENTINEL_RESOURCE_GROUP}` +
        `/providers/Microsoft.OperationalInsights/workspaces/${process.env.SENTINEL_WORKSPACE_NAME}` +
        `/providers/Microsoft.SecurityInsights/incidents?api-version=2023-11-01&$top=5`;
      const j = await arm(url);
      return `returned ${j.value?.length ?? 0} incidents`;
    },
  },
  {
    name: "logs.kql",
    run: async () => {
      const t0 = Date.now();
      const j = await kql("SecurityAlert | take 5");
      const ms = Date.now() - t0;
      const rows = j.tables?.[0]?.rows?.length ?? 0;
      return `SecurityAlert returned ${rows} rows in ${ms}ms`;
    },
  },
];

const HINTS: Record<string, string> = {
  "graph.signins": "Likely missing AuditLog.Read.All (admin-consented) or tenant is not Entra ID P1.",
  "graph.audit": "Likely missing AuditLog.Read.All (admin-consented).",
  "graph.mfa": "Requires AuditLog.Read.All + Reports.Read.All — both must be admin-consented.",
  "graph.riskyUsers": "Requires IdentityRiskyUser.Read.All and Entra ID P2.",
  "graph.apps": "Requires Application.Read.All (admin-consented).",
  "graph.users": "Requires User.Read.All + Directory.Read.All.",
  "graph.groups": "Requires Group.Read.All + Directory.Read.All.",
  "graph.directoryRoles": "Requires RoleManagement.Read.Directory + Directory.Read.All.",
  "sentinel.incidents":
    "Likely missing 'Microsoft Sentinel Reader' RBAC role on the workspace, or wrong subscription/RG/workspace name. RBAC can take 5–10 min to propagate.",
  "logs.kql":
    "Requires 'Log Analytics Reader' on the workspace, and LOG_ANALYTICS_WORKSPACE_ID must be the workspace GUID (customerId), not the ARM resource ID.",
};

async function main() {
  console.log("Mode: live\n");
  let failed = 0;
  for (const c of checks) {
    try {
      const msg = await c.run();
      console.log(`[PASS] ${c.name.padEnd(24)} ${msg}`);
    } catch (err: any) {
      failed++;
      const hint = HINTS[c.name] ?? "";
      console.log(
        `[FAIL] ${c.name.padEnd(24)} ${err?.message ?? String(err)}${hint ? `\n        ↳ ${hint}` : ""}`,
      );
    }
  }
  console.log(`\n${failed === 0 ? "All checks passed." : `${failed} check(s) failed.`}`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
