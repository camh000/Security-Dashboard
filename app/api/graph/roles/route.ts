import { NextResponse } from "next/server";
import { graph } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ roles: await graph.roles() });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? String(err), status: err?.status ?? 500 },
      { status: err?.status ?? 500 },
    );
  }
}
