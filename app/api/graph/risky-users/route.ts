import { NextResponse } from "next/server";
import { graph } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const eventType = searchParams.get("eventType") ?? undefined;
  try {
    const [riskyUsers, riskDetections] = await Promise.all([
      graph.riskyUsers(),
      graph.riskDetections(eventType),
    ]);
    return NextResponse.json({ riskyUsers, riskDetections });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? String(err), status: err?.status ?? 500 },
      { status: err?.status ?? 500 },
    );
  }
}
