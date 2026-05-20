import { isMock } from "./env";
import { getToken } from "./auth";
import { fetchWithRetry, cached } from "./cache";
import { mockGraph } from "@/mocks";

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

async function graphFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getToken("https://graph.microsoft.com/.default");
  const res = await fetchWithRetry(`${GRAPH_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(init?.headers ?? {}),
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new GraphError(res.status, `Graph ${path} ${res.status}: ${text.slice(0, 500)}`);
  }
  return (await res.json()) as T;
}

export class GraphError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "GraphError";
  }
}

type GraphPage<T> = { value: T[]; "@odata.nextLink"?: string };

async function graphPaged<T>(path: string, opts?: { maxPages?: number }): Promise<T[]> {
  const maxPages = opts?.maxPages ?? 20;
  const token = await getToken("https://graph.microsoft.com/.default");
  let next: string | undefined = `${GRAPH_BASE}${path}`;
  const out: T[] = [];
  let pages = 0;
  while (next && pages < maxPages) {
    const res: Response = await fetchWithRetry(next, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text();
      throw new GraphError(res.status, `Graph ${path} ${res.status}: ${text.slice(0, 500)}`);
    }
    const json = (await res.json()) as GraphPage<T>;
    out.push(...(json.value ?? []));
    next = json["@odata.nextLink"];
    pages += 1;
  }
  return out;
}

export const graph = {
  async users() {
    if (isMock) return mockGraph.users();
    return cached("graph:users", 60, () =>
      graphPaged<any>(
        "/users?$select=id,displayName,userPrincipalName,mail,accountEnabled,createdDateTime,userType,jobTitle,department&$top=200",
      ),
    );
  },
  async groups() {
    if (isMock) return mockGraph.groups();
    return cached("graph:groups", 120, () =>
      graphPaged<any>(
        "/groups?$select=id,displayName,description,securityEnabled,mailEnabled,groupTypes,createdDateTime&$top=200",
      ),
    );
  },
  async roles() {
    if (isMock) return mockGraph.roles();
    return cached("graph:roles", 300, async () => {
      const roles = await graphPaged<any>("/directoryRoles");
      const enriched = await Promise.all(
        roles.map(async (r: any) => {
          try {
            const members = await graphPaged<any>(`/directoryRoles/${r.id}/members`);
            return { ...r, memberCount: members.length, members: members.slice(0, 25) };
          } catch {
            return { ...r, memberCount: 0, members: [] };
          }
        }),
      );
      return enriched;
    });
  },
  async apps() {
    if (isMock) return mockGraph.apps();
    return cached("graph:apps", 300, async () => {
      const [apps, sps] = await Promise.all([
        graphPaged<any>(
          "/applications?$select=id,appId,displayName,createdDateTime,signInAudience,publisherDomain&$top=200",
        ),
        graphPaged<any>(
          "/servicePrincipals?$select=id,appId,displayName,servicePrincipalType,appOwnerOrganizationId&$top=200",
        ),
      ]);
      return { applications: apps, servicePrincipals: sps };
    });
  },
  async mfa() {
    if (isMock) return mockGraph.mfa();
    return cached("graph:mfa", 600, () =>
      graphPaged<any>("/reports/authenticationMethods/userRegistrationDetails?$top=500"),
    );
  },
  async riskyUsers() {
    if (isMock) return mockGraph.riskyUsers();
    return cached("graph:riskyUsers", 60, () =>
      graphPaged<any>(
        "/identityProtection/riskyUsers?$filter=riskLevel ne 'none'&$top=200&$orderby=riskLastUpdatedDateTime desc",
      ),
    );
  },
  async riskDetections(eventType?: string) {
    if (isMock) return mockGraph.riskDetections(eventType);
    const filter = eventType
      ? `?$filter=riskEventType eq '${eventType}'&$orderby=detectedDateTime desc&$top=100`
      : "?$orderby=detectedDateTime desc&$top=100";
    return cached(`graph:riskDetections:${eventType ?? "all"}`, 60, () =>
      graphPaged<any>(`/identityProtection/riskDetections${filter}`),
    );
  },
  async signins(opts?: { hours?: number; top?: number }) {
    if (isMock) return mockGraph.signins(opts);
    const hours = opts?.hours ?? 24;
    const top = opts?.top ?? 200;
    const since = new Date(Date.now() - hours * 3600 * 1000).toISOString();
    return cached(`graph:signins:${hours}:${top}`, 60, () =>
      graphPaged<any>(
        `/auditLogs/signIns?$filter=createdDateTime ge ${since}&$orderby=createdDateTime desc&$top=${top}`,
        { maxPages: 3 },
      ),
    );
  },
  async audit(opts?: { hours?: number; top?: number }) {
    if (isMock) return mockGraph.audit(opts);
    const hours = opts?.hours ?? 72;
    const top = opts?.top ?? 200;
    const since = new Date(Date.now() - hours * 3600 * 1000).toISOString();
    return cached(`graph:audit:${hours}:${top}`, 60, () =>
      graphPaged<any>(
        `/auditLogs/directoryAudits?$filter=activityDateTime ge ${since}&$orderby=activityDateTime desc&$top=${top}`,
        { maxPages: 3 },
      ),
    );
  },
};

export { graphFetch };
