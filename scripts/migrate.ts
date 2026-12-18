/**
 * Apply migrations in drizzle/ to the database. Runs at the start of every
 * Vercel build, so a deploy always has the tables it needs. With --if-configured
 * and no database set (a local build), it skips quietly: PGlite migrates itself.
 */
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

async function main() {
  // Neon's direct connection is better for migrations than the pooled one.
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) {
    // On Vercel a missing database is a mistake, so fail the deploy rather than ship a broken site.
    if (process.argv.includes("--if-configured") && !process.env.VERCEL) {
      console.log("No DATABASE_URL, so skipping migrations");
      return;
    }
    throw new Error("DATABASE_URL is not set");
  }
  const sql = postgres(url, { max: 1, prepare: false });
  await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  await sql.end();
  console.log("migrations applied");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
