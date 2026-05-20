import { NextResponse } from "next/server";
import { sentinel } from "@/lib/sentinel";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const top = Math.min(500, Math.max(10, Number(searchParams.get("top") ?? 200)));
  try {
    return NextResponse.json({ incidents: await sentinel.incidents({ top }) });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? String(err), status: err?.status ?? 500 },
      { status: err?.status ?? 500 },
    );
  }
}
