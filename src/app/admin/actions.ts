"use server";

import { revalidatePath } from "next/cache";
import { eq, or } from "drizzle-orm";
import { currentUser, isAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { track } from "@/lib/analytics";

/** Unlock a project without payment (support, friends, testing). */
export async function compAction(form: FormData) {
  const user = await currentUser();
  if (!user || !isAdmin(user.email)) throw new Error("Not allowed");
  const raw = String(form.get("project") ?? "").trim();
  const on = form.get("on") === "1";
  const key = raw.replace(/^.*\/(p|projects)\//, "").replace(/[/?#].*$/, "");
  if (!key) return;
  const db = await getDb();
  const project = await db.query.projects.findFirst({ where: or(eq(schema.projects.id, key), eq(schema.projects.contributorToken, key)) });
  if (!project) return;
  await db.update(schema.projects).set({ comped: on }).where(eq(schema.projects.id, project.id));
  if (on) await track("draft_unlocked", { projectId: project.id, props: { via: "comp", by: "admin" } });
  revalidatePath("/admin");
}
