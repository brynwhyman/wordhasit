import "server-only";
import { headers } from "next/headers";
import { lt, sql } from "drizzle-orm";
import { getDb, schema } from "./db";
import { sha256 } from "./ids";

/** The caller's IP as Vercel reports it, hashed so we never store raw addresses. */
export async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return sha256(ip).slice(0, 24);
}

/**
 * Fixed-window limit in Postgres: true if this call is allowed. One upsert per
 * call, so it works across serverless instances without Redis.
 */
export async function allow(action: string, limit: number, windowSeconds: number): Promise<boolean> {
  return allowKey(`${action}:${await clientKey()}`, limit, windowSeconds);
}

/** The same limit on any key, such as a project id. */
export async function allowKey(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  try {
    return await countHit(key, limit, windowSeconds);
  } catch (err) {
    // A broken limiter must never take the site down with it.
    console.error("[rate-limit] failed, allowing the request", err);
    return true;
  }
}

/** Exported for the health check, which needs to see errors rather than fail open. */
export async function countHit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const db = await getDb();
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / (windowSeconds * 1000)) * windowSeconds * 1000);
  const [row] = await db
    .insert(schema.rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        // The driver only accepts dates in raw SQL as strings, so pass an ISO timestamp.
        count: sql`case when ${schema.rateLimits.windowStart} = ${windowStart.toISOString()}::timestamptz then ${schema.rateLimits.count} + 1 else 1 end`,
        windowStart,
      },
    })
    .returning({ count: schema.rateLimits.count });
  return (row?.count ?? 1) <= limit;
}

/** Clear finished windows so the table stays small. Called from the daily cron. */
export async function pruneRateLimits(olderThan = new Date(Date.now() - 2 * 86_400_000)) {
  const db = await getDb();
  await db.delete(schema.rateLimits).where(lt(schema.rateLimits.windowStart, olderThan));
}
