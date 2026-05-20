"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";

type Row = { TimeGenerated: string; AlertSeverity: string; count_: number };

const COLORS: Record<string, string> = {
  High: "hsl(var(--severity-high))",
  Medium: "hsl(var(--severity-medium))",
  Low: "hsl(var(--severity-low))",
  Informational: "hsl(var(--severity-info))",
};

export function AlertTrendChart({ rows }: { rows: Row[] }) {
  const byDay: Record<string, Record<string, number | string>> = {};
  for (const r of rows) {
    const day = r.TimeGenerated?.slice(0, 10);
    if (!day) continue;
    byDay[day] ??= { day };
    byDay[day][r.AlertSeverity] = Number(r.count_) || 0;
  }
  const data = Object.values(byDay).sort((a: any, b: any) => (a.day > b.day ? 1 : -1));
  const severities = Array.from(new Set(rows.map((r) => r.AlertSeverity))).filter(Boolean);

  if (!data.length) {
    return <div className="text-sm text-muted-foreground py-8 text-center">No alert data for the selected window.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 5, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 6,
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {severities.map((sev) => (
          <Area
            key={sev}
            type="monotone"
            dataKey={sev}
            stackId="1"
            stroke={COLORS[sev] ?? "hsl(var(--primary))"}
            fill={COLORS[sev] ?? "hsl(var(--primary))"}
            fillOpacity={0.35}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
