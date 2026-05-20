import { env, isMock } from "./env";
import { mockLogs } from "@/mocks";

export type LogsRow = Record<string, unknown>;
export type LogsResult = {
  columns: { name: string; type: string }[];
  rows: LogsRow[];
  rowCount: number;
  durationMs: number;
};

export async function runKql(query: string, timespanHours = 24): Promise<LogsResult> {
  if (isMock) return mockLogs.run(query, timespanHours);

  const { LogsQueryClient, LogsQueryResultStatus } = await import("@azure/monitor-query-logs");
  const { ClientSecretCredential } = await import("@azure/identity");

  const credential = new ClientSecretCredential(
    env.AZURE_TENANT_ID!,
    env.AZURE_CLIENT_ID!,
    env.AZURE_CLIENT_SECRET!,
  );
  const client = new LogsQueryClient(credential);

  const end = new Date();
  const start = new Date(end.getTime() - timespanHours * 3600 * 1000);
  const started = Date.now();

  const result = await client.queryWorkspace(env.LOG_ANALYTICS_WORKSPACE_ID!, query, {
    startTime: start,
    endTime: end,
  });

  if (result.status === LogsQueryResultStatus.Success) {
    const table = result.tables[0];
    if (!table) {
      return { columns: [], rows: [], rowCount: 0, durationMs: Date.now() - started };
    }
    const columns = table.columnDescriptors.map((c: any) => ({
      name: c.name ?? "",
      type: c.type ?? "string",
    }));
    const rows = table.rows.map((r: any) => {
      const obj: LogsRow = {};
      columns.forEach((col, i) => {
        obj[col.name] = r[i];
      });
      return obj;
    });
    return { columns, rows, rowCount: rows.length, durationMs: Date.now() - started };
  }

  const errMsg = (result as any).partialError?.message ?? "Log Analytics query failed";
  throw new Error(errMsg);
}
