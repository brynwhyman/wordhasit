import "server-only";
import { headers } from "next/headers";
import { eq, lt, sql } from "drizzle-orm";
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

/**
 * A budget that counts amounts rather than hits, such as seconds of audio.
 * Adds `amount` and returns whether the total is still within `limit`; if not,
 * the amount is taken back off. Fails closed: when the budget can't be checked,
 * the paid work isn't done.
 */
export async function reserve(key: string, amount: number, limit: number, windowSeconds: number): Promise<boolean> {
  try {
    const db = await getDb();
    const windowStart = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000);
    const [row] = await db
      .insert(schema.rateLimits)
      .values({ key, windowStart, count: amount })
      .onConflictDoUpdate({
        target: schema.rateLimits.key,
        set: {
          count: sql`case when ${schema.rateLimits.windowStart} = ${windowStart.toISOString()}::timestamptz then ${schema.rateLimits.count} + ${amount} else ${amount} end`,
          windowStart,
        },
      })
      .returning({ count: schema.rateLimits.count });
    if ((row?.count ?? amount) <= limit) return true;
    await release(key, amount);
    return false;
  } catch (err) {
    console.error("[budget] failed, refusing the paid work", err);
    return false;
  }
}

/** Give back part of a reservation, never taking the total below zero. */
export async function release(key: string, amount: number): Promise<void> {
  if (amount <= 0) return;
  try {
    const db = await getDb();
    await db
      .update(schema.rateLimits)
      .set({ count: sql`greatest(${schema.rateLimits.count} - ${amount}, 0)` })
      .where(eq(schema.rateLimits.key, key));
  } catch (err) {
    console.error("[budget] release failed", err);
  }
}

/** Clear finished windows so the table stays small. Called from the daily cron. */
export async function pruneRateLimits(olderThan = new Date(Date.now() - 2 * 86_400_000)) {
  const db = await getDb();
  await db.delete(schema.rateLimits).where(lt(schema.rateLimits.windowStart, olderThan));
}
