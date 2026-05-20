import { NextResponse } from "next/server";
import { env, isMock } from "@/lib/env";
import { checkTokenHealth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const tokens = await checkTokenHealth();
  return NextResponse.json({
    mode: env.MODE,
    isMock,
    tenant: isMock ? "mock-tenant" : env.AZURE_TENANT_ID,
    workspace: isMock ? "mock-workspace" : env.SENTINEL_WORKSPACE_NAME,
    tokens,
    time: new Date().toISOString(),
  });
}
