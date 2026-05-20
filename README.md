# Security Dashboard

A Next.js dashboard for Microsoft **Entra ID** + **Microsoft Sentinel**. Runs locally first, portable to a VM or Azure (App Service / Container Apps) later.

What it shows:

- **Overview** — open incidents, failed sign-ins, risky users, impossible-travel detections, 7/30-day alert trend.
- **Identity** — users, groups, directory roles, MFA registration, app registrations + service principals.
- **Sign-ins** — Entra ID sign-in activity with hour/day windows and filters.
- **Audit log** — directory audit events.
- **Incidents** — Sentinel incident queue with severity/status/owner filters and a detail drawer.
- **Top signals** — risky users, failed sign-ins (24h), impossible travel (7d).
- **KQL hunting** — Monaco-backed editor, run arbitrary KQL against the workspace, save queries.

## Two modes

| `MODE`  | What it does                                                                              |
| ------- | ----------------------------------------------------------------------------------------- |
| `mock`  | Serves bundled fixtures from `mocks/`. No creds, no network calls to Microsoft. Default.  |
| `live`  | Calls Microsoft Graph, Azure ARM (`Microsoft.SecurityInsights`), and Log Analytics.       |

## Quick start (mock mode)

```bash
cp .env.example .env.local       # MODE=mock is the default
npm install
npm run dev
```

Open <http://localhost:3000>.

## Wiring up your tenant (live mode)

### 1. Create an app registration

In Entra ID → **App registrations** → New registration. No redirect URI needed (app-only flow).

Add a **client secret** (Certificates & secrets → New client secret).

### 2. Microsoft Graph application permissions (admin consent required)

Add these **Application** permissions, then **Grant admin consent**:

- `User.Read.All`, `Group.Read.All`, `Directory.Read.All`
- `RoleManagement.Read.Directory`
- `UserAuthenticationMethod.Read.All` **and** `Reports.Read.All` (both needed for MFA report)
- `IdentityRiskyUser.Read.All`, `IdentityRiskEvent.Read.All` (requires Entra ID P2)
- `AuditLog.Read.All` (sign-in logs require **Entra ID P1**)
- `Application.Read.All`

### 3. Azure RBAC on the Sentinel workspace

Assign the app's service principal these roles on the **Log Analytics workspace** (or its resource group):

- **Microsoft Sentinel Reader** — incidents + alerts via ARM
- **Log Analytics Reader** — KQL execution

> RBAC propagation can take 5–10 minutes. First calls may return 403 until it settles.

### 4. Fill in `.env.local`

```env
MODE=live
AZURE_TENANT_ID=<tenant GUID>
AZURE_CLIENT_ID=<app registration's Application (client) ID>
AZURE_CLIENT_SECRET=<client secret value>

SENTINEL_SUBSCRIPTION_ID=<sub GUID>
SENTINEL_RESOURCE_GROUP=<rg name>
SENTINEL_WORKSPACE_NAME=<workspace name>
LOG_ANALYTICS_WORKSPACE_ID=<workspace GUID, a.k.a. customerId>   # NOT the ARM resource ID
```

> `LOG_ANALYTICS_WORKSPACE_ID` is the workspace **GUID** shown on the Log Analytics overview blade as "Workspace ID" — not the long `/subscriptions/.../workspaces/...` ARM path.

### 5. Verify with the smoke test

```bash
npm run smoke:live
```

The script exercises every API surface and prints a per-check table:

```
[PASS] auth.graph                token acquired (expires in 3599s)
[PASS] auth.arm                  token acquired (expires in 3599s)
[PASS] auth.logs                 token acquired (expires in 3599s)
[PASS] graph.users               returned 5 users
[PASS] graph.mfa                 userRegistrationDetails ok (5 rows)
[FAIL] graph.signins             403 Forbidden
        ↳ Likely missing AuditLog.Read.All (admin-consented) or tenant is not Entra ID P1.
[PASS] sentinel.incidents        returned 3 incidents
[PASS] logs.kql                  SecurityAlert returned 5 rows in 642ms
```

Any `[FAIL]` line includes the fix hint.

### 6. Run

```bash
npm run dev
# or
docker compose up --build
```

## Docker

```bash
cp .env.example .env.local
# edit .env.local for live mode (or leave MODE=mock)
docker compose up --build
```

The container runs as a non-root user, exposes port 3000, and mounts `./data` for saved KQL queries.

## Hosting on Azure

The image works as-is on:

- **Azure Container Apps** — push the image to ACR, point the container app at it, give the container app a **system-assigned managed identity** and grant the same Sentinel/Log-Analytics RBAC roles you'd give a service principal. Optionally swap `ClientSecretCredential` for `DefaultAzureCredential` to use the MI instead of a secret.
- **Azure App Service for Containers** — same idea, set the env vars in Configuration.
- **A VM** — `docker compose up -d` works; reverse-proxy via nginx/Caddy with TLS.

## Project layout

```
app/
  (dashboard)/...            # overview, identity, signins, audit, incidents, signals, hunting
  api/...                    # server-only route handlers proxying Graph / ARM / Log Analytics
lib/
  env.ts auth.ts graph.ts logs.ts sentinel.ts cache.ts kql-safety.ts utils.ts
components/
  ui/                        # shadcn-style primitives
  charts/                    # Recharts wrappers
mocks/
  graph.ts sentinel.ts logs.ts
scripts/
  smoke-live.ts              # `npm run smoke:live`
data/
  saved-queries.json         # written at runtime; mounted as a volume
```

## Safety notes

- Bearer tokens never reach the browser. The Next.js route handlers in `app/api/**` are the only callers of `lib/auth.ts`.
- The KQL runner rejects control commands (`.set`, `.create`, `.drop`, etc.), auto-caps results at 5000 rows, hard-times out at 60s, and rate-limits 10 queries/min per IP.
- The workspace credential should only hold **Reader** roles. Defense in depth: even if a query slipped through, it cannot mutate state.
- v1 is read-only — no writes back to the tenant (incident triage / KQL save are local-state only).

## Gotchas worth knowing

| Symptom | Likely fix |
|---|---|
| `graph.signins` 403 | Tenant needs Entra ID **P1**, plus `AuditLog.Read.All` admin-consented |
| `graph.mfa` empty | Add `Reports.Read.All` alongside `AuditLog.Read.All` |
| `sentinel.incidents` 403 | RBAC propagation lag; verify the SP has **Microsoft Sentinel Reader** on the workspace |
| `logs.kql` 400 about workspace | You used the ARM resource ID; use the workspace **GUID** (customerId) instead |
| `graph.riskyUsers` 403 | Requires Entra ID **P2** + `IdentityRiskyUser.Read.All` |
