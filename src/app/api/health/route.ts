import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { assertProductionConfig } from "@/lib/env";
import { getDb } from "@/lib/db";
import { countHit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** For checking a deploy: is the database reachable, and which settings are missing? Names only, never values. */
export async function GET() {
  let database = "connected";
  try {
    const db = await getDb();
    await db.execute(sql`select 1 from projects limit 1`);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    database = /No database is configured/.test(msg) ? "not configured" : /does not exist/.test(msg) ? "connected, but the tables are missing" : "error";
  }
  let rateLimiter = "working";
  try {
    await countHit("health:probe", 1_000_000, 60);
  } catch {
    rateLimiter = "error";
  }
  const missing = assertProductionConfig();
  return NextResponse.json({ ok: database === "connected" && rateLimiter === "working" && missing.length === 0, database, rateLimiter, missingSettings: missing }, { headers: { "cache-control": "no-store" } });
}
