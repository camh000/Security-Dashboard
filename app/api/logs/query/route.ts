import { NextResponse } from "next/server";
import { runKql } from "@/lib/logs";
import { validateKql } from "@/lib/kql-safety";
import { checkRateLimit } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (!checkRateLimit(`kql:${ip}`, 10)) {
    return NextResponse.json(
      { error: "Rate limit: 10 queries per minute. Slow down." },
      { status: 429 },
    );
  }
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const validation = validateKql(String(body?.query ?? ""));
  if (!validation.ok) {
    return NextResponse.json({ error: validation.reason }, { status: 400 });
  }
  const timespanHours = Math.min(720, Math.max(1, Number(body?.timespanHours ?? 24)));
  try {
    const result = await runKql(validation.query, timespanHours);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? String(err) },
      { status: err?.status ?? 500 },
    );
  }
}
