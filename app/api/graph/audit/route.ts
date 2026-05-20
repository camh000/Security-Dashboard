import { NextResponse } from "next/server";
import { graph } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const hours = Math.min(720, Math.max(1, Number(searchParams.get("hours") ?? 72)));
  const top = Math.min(500, Math.max(10, Number(searchParams.get("top") ?? 200)));
  try {
    const audit = await graph.audit({ hours, top });
    return NextResponse.json({ audit, hours, top });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? String(err), status: err?.status ?? 500 },
      { status: err?.status ?? 500 },
    );
  }
}
