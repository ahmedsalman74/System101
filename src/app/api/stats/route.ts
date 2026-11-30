import { NextResponse } from "next/server";
import { siteStats, touchVisitor } from "@/server/db";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers = { "Cache-Control": "no-store" };

/** Live homepage numbers: online now, total visitors, challenges solved. */
export async function GET() {
  try {
    return NextResponse.json(await siteStats(), { headers });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}

/** Heartbeat from an open tab: `{ id }` is a random UUID from localStorage. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
    const id = typeof body?.id === "string" ? body.id : "";
    if (!UUID.test(id)) return NextResponse.json({ error: "bad id" }, { status: 400, headers });
    await touchVisitor(id.toLowerCase());
    return NextResponse.json(await siteStats(), { headers });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}
