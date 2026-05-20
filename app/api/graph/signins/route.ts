import { NextResponse } from "next/server";
import { graph } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const hours = Math.min(168, Math.max(1, Number(searchParams.get("hours") ?? 24)));
  const top = Math.min(500, Math.max(10, Number(searchParams.get("top") ?? 200)));
  try {
    const signins = await graph.signins({ hours, top });
    return NextResponse.json({ signins, hours, top });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? String(err), status: err?.status ?? 500 },
      { status: err?.status ?? 500 },
    );
  }
}
