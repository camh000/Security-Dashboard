import { env, isMock } from "./env";
import { getToken } from "./auth";
import { fetchWithRetry, cached } from "./cache";
import { mockSentinel } from "@/mocks";

const API_VERSION = "2023-11-01";

function workspaceRoot(): string {
  return (
    `https://management.azure.com/subscriptions/${env.SENTINEL_SUBSCRIPTION_ID}` +
    `/resourceGroups/${env.SENTINEL_RESOURCE_GROUP}` +
    `/providers/Microsoft.OperationalInsights/workspaces/${env.SENTINEL_WORKSPACE_NAME}` +
    `/providers/Microsoft.SecurityInsights`
  );
}

async function armFetch<T>(url: string): Promise<T> {
  const token = await getToken("https://management.azure.com/.default");
  const res = await fetchWithRetry(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new SentinelError(res.status, `ARM ${res.status}: ${text.slice(0, 500)}`);
  }
  return (await res.json()) as T;
}

export class SentinelError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "SentinelError";
  }
}

export const sentinel = {
  async incidents(opts?: { top?: number }) {
    if (isMock) return mockSentinel.incidents(opts);
    const top = opts?.top ?? 200;
    return cached(`sentinel:incidents:${top}`, 30, async () => {
      const url = `${workspaceRoot()}/incidents?api-version=${API_VERSION}&$top=${top}&$orderby=properties/createdTimeUtc desc`;
      const json = await armFetch<{ value: any[]; nextLink?: string }>(url);
      return json.value ?? [];
    });
  },

  async incident(id: string) {
    if (isMock) return mockSentinel.incident(id);
    return cached(`sentinel:incident:${id}`, 30, async () => {
      const url = `${workspaceRoot()}/incidents/${id}?api-version=${API_VERSION}`;
      return armFetch<any>(url);
    });
  },

  async incidentAlerts(id: string) {
    if (isMock) return mockSentinel.incidentAlerts(id);
    return cached(`sentinel:incidentAlerts:${id}`, 30, async () => {
      const url = `${workspaceRoot()}/incidents/${id}/alerts?api-version=${API_VERSION}`;
      const json = await armFetch<{ value: any[] }>(url);
      return json.value ?? [];
    });
  },
};
