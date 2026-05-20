import { NextResponse } from "next/server";
import { sentinel } from "@/lib/sentinel";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const [incident, alerts] = await Promise.all([
      sentinel.incident(id),
      sentinel.incidentAlerts(id),
    ]);
    if (!incident) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ incident, alerts });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? String(err), status: err?.status ?? 500 },
      { status: err?.status ?? 500 },
    );
  }
}
