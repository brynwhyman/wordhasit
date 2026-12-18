import "server-only";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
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
  const db = await getDb();
  const key = `${action}:${await clientKey()}`;
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / (windowSeconds * 1000)) * windowSeconds * 1000);
  const [row] = await db
    .insert(schema.rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        count: sql`case when ${schema.rateLimits.windowStart} = ${windowStart} then ${schema.rateLimits.count} + 1 else 1 end`,
        windowStart,
      },
    })
    .returning({ count: schema.rateLimits.count });
  return (row?.count ?? 1) <= limit;
}
