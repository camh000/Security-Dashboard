"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Row = { TimeGenerated: string; ResultType: number; count_: number };

export function FailedSigninsChart({ rows }: { rows: Row[] }) {
  const byHour: Record<string, { hour: string; failures: number }> = {};
  for (const r of rows) {
    const hour = r.TimeGenerated?.slice(11, 13) ?? "?";
    byHour[hour] ??= { hour, failures: 0 };
    byHour[hour].failures += Number(r.count_) || 0;
  }
  const data = Object.values(byHour).sort((a, b) => (a.hour > b.hour ? 1 : -1));
  if (!data.length) {
    return <div className="text-sm text-muted-foreground py-4 text-center">No failed sign-ins in the last 24h.</div>;
  }
  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis dataKey="hour" stroke="hsl(var(--muted-foreground))" fontSize={10} interval={1} />
        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 6,
            fontSize: 12,
          }}
        />
        <Bar dataKey="failures" fill="hsl(var(--severity-high))" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
