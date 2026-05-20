import type { LogsResult } from "@/lib/logs";

function iso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600_000).toISOString();
}

function alertTrend(days: number): LogsResult {
  const severities = ["High", "Medium", "Low", "Informational"];
  const rows: any[] = [];
  for (let d = days - 1; d >= 0; d--) {
    for (const sev of severities) {
      const base = { High: 2, Medium: 7, Low: 14, Informational: 22 }[sev]!;
      const count = Math.max(0, base + Math.floor(Math.sin(d / 2 + base) * 4) + (d % 3));
      rows.push([new Date(Date.now() - d * 86400_000).toISOString(), sev, count]);
    }
  }
  return {
    columns: [
      { name: "TimeGenerated", type: "datetime" },
      { name: "AlertSeverity", type: "string" },
      { name: "count_", type: "long" },
    ],
    rows: rows.map((r) => ({ TimeGenerated: r[0], AlertSeverity: r[1], count_: r[2] })),
    rowCount: rows.length,
    durationMs: 480,
  };
}

function failedSignins24h(): LogsResult {
  const rows: any[] = [];
  for (let h = 23; h >= 0; h--) {
    const base = 4 + Math.floor(Math.sin(h / 3) * 3 + Math.cos(h / 5) * 2);
    rows.push({
      TimeGenerated: iso(h),
      ResultType: 50126,
      count_: Math.max(0, base + (h === 3 ? 18 : 0)),
    });
    rows.push({
      TimeGenerated: iso(h),
      ResultType: 50158,
      count_: Math.max(0, Math.floor(base / 2)),
    });
  }
  return {
    columns: [
      { name: "TimeGenerated", type: "datetime" },
      { name: "ResultType", type: "int" },
      { name: "count_", type: "long" },
    ],
    rows,
    rowCount: rows.length,
    durationMs: 320,
  };
}

function signinSample(): LogsResult {
  const rows = Array.from({ length: 10 }).map((_, i) => ({
    TimeGenerated: iso(i),
    UserPrincipalName: `user${i}@contoso.onmicrosoft.com`,
    AppDisplayName: ["Office 365", "Teams", "GitHub"][i % 3],
    ResultType: i % 4 === 0 ? 50126 : 0,
    IPAddress: `203.0.113.${i + 5}`,
    Location: ["US", "GB", "DE", "AU"][i % 4],
  }));
  return {
    columns: [
      { name: "TimeGenerated", type: "datetime" },
      { name: "UserPrincipalName", type: "string" },
      { name: "AppDisplayName", type: "string" },
      { name: "ResultType", type: "int" },
      { name: "IPAddress", type: "string" },
      { name: "Location", type: "string" },
    ],
    rows,
    rowCount: rows.length,
    durationMs: 210,
  };
}

function genericTable(query: string): LogsResult {
  const tableMatch = query.match(/^\s*(\w+)/);
  const table = tableMatch?.[1] ?? "Result";
  const rows = Array.from({ length: 12 }).map((_, i) => ({
    TimeGenerated: iso(i),
    Table: table,
    Sample: `${table}_row_${i + 1}`,
    Value: Math.round(Math.sin(i) * 100) / 10,
  }));
  return {
    columns: [
      { name: "TimeGenerated", type: "datetime" },
      { name: "Table", type: "string" },
      { name: "Sample", type: "string" },
      { name: "Value", type: "real" },
    ],
    rows,
    rowCount: rows.length,
    durationMs: 145,
  };
}

export const mockLogs = {
  async run(query: string, timespanHours = 24): Promise<LogsResult> {
    const q = query.toLowerCase();
    if (q.includes("securityalert") && q.includes("summarize")) {
      return alertTrend(timespanHours > 24 ? Math.min(30, Math.ceil(timespanHours / 24)) : 7);
    }
    if (q.includes("signinlogs") && q.includes("resulttype") && q.includes("summarize")) {
      return failedSignins24h();
    }
    if (q.includes("signinlogs")) {
      return signinSample();
    }
    return genericTable(query);
  },

  async alertTrend(days: number) {
    return alertTrend(days);
  },
  async failedSignins24h() {
    return failedSignins24h();
  },
};
