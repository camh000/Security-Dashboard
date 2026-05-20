import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const STORE_PATH = path.join(process.cwd(), "data", "saved-queries.json");

type SavedQuery = {
  id: string;
  name: string;
  query: string;
  timespanHours: number;
  createdAt: string;
};

async function readStore(): Promise<SavedQuery[]> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err: any) {
    if (err?.code === "ENOENT") return [];
    throw err;
  }
}

async function writeStore(items: SavedQuery[]) {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(items, null, 2));
}

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ queries: await readStore() });
}

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const name = String(body?.name ?? "").trim();
  const query = String(body?.query ?? "").trim();
  const timespanHours = Math.min(720, Math.max(1, Number(body?.timespanHours ?? 24)));
  if (!name || !query) {
    return NextResponse.json({ error: "name and query are required" }, { status: 400 });
  }
  const items = await readStore();
  const created: SavedQuery = {
    id: randomUUID(),
    name,
    query,
    timespanHours,
    createdAt: new Date().toISOString(),
  };
  items.push(created);
  await writeStore(items);
  return NextResponse.json({ query: created }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
  const items = await readStore();
  const next = items.filter((q) => q.id !== id);
  if (next.length === items.length) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await writeStore(next);
  return NextResponse.json({ ok: true });
}
