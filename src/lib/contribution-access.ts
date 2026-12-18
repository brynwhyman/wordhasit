import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import { isExpired } from "./contribute";

/** A contribution id is the capability: whoever holds it can add to and edit that contribution, until it's submitted. */
export async function openContribution(cid: string) {
  if (!/^[a-z0-9]{20,40}$/.test(cid)) return null;
  const db = await getDb();
  const contribution = await db.query.contributions.findFirst({ where: eq(schema.contributions.id, cid) });
  if (!contribution) return null;
  const project = await db.query.projects.findFirst({ where: eq(schema.projects.id, contribution.projectId) });
  if (!project || isExpired(project)) return null;
  return { db, contribution, project };
}
