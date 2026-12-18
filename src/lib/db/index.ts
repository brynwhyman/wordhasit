import "server-only";
import path from "node:path";
import fs from "node:fs";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { env } from "../env";

export type DB = PostgresJsDatabase<typeof schema>;

type Holder = { db?: DB; ready?: Promise<DB> };
const g = globalThis as unknown as { __whiDb?: Holder };
const holder: Holder = (g.__whiDb ??= {});

const migrationsFolder = path.join(process.cwd(), "drizzle");

async function connect(): Promise<DB> {
  if (env.databaseUrl) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const postgres = (await import("postgres")).default;
    // Neon's pooled connection runs PgBouncer in transaction mode, so we skip prepared statements.
    const client = postgres(env.databaseUrl, { prepare: false, max: 5 });
    return drizzle(client, { schema });
  }
  // On Vercel the filesystem is read-only, so the embedded database can't work there.
  if (process.env.VERCEL) throw new Error("No database is configured. Connect Neon to the Vercel project and redeploy.");
  // Local development: embedded Postgres, no setup needed.
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = path.resolve(process.cwd(), env.pgliteDir);
  fs.mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as DB;
}

export async function getDb(): Promise<DB> {
  if (holder.db) return holder.db;
  holder.ready ??= connect().then((db) => (holder.db = db));
  return holder.ready;
}

export { schema };
