import "server-only";
import { and, eq, gt, isNotNull, isNull, lt, lte, or } from "drizzle-orm";
import { getDb, schema } from "./db";
import { env } from "./env";
import { sendEmail } from "./email/send";
import { digestEmail, postWeddingEmail } from "./email/templates";
import { deleteProject, loadStories } from "./projects";
import { processAnswer, UNCLAIMED_DAYS } from "./contribute";
import { addDays, todayISO } from "./dates";

const DAY = 86_400_000;

/** One email a day at most, only on days with new stories. */
export async function sendDigests(now = new Date()) {
  const db = await getDb();
  const projects = await db.query.projects.findMany({
    where: and(isNotNull(schema.projects.organiserEmail), isNotNull(schema.projects.claimedAt), or(isNull(schema.projects.lastDigestAt), lt(schema.projects.lastDigestAt, new Date(now.getTime() - 20 * 3_600_000)))),
  });
  let sent = 0;
  for (const p of projects) {
    const since = p.lastDigestAt ?? p.claimedAt!;
    const fresh = await db.query.contributions.findMany({
      where: and(eq(schema.contributions.projectId, p.id), eq(schema.contributions.approved, true), gt(schema.contributions.submittedAt, since)),
    });
    if (fresh.length === 0) continue;
    const { stories } = await loadStories(p.id);
    const names = fresh.map((c) => c.name?.trim() || "Someone");
    const mail = digestEmail({ honoree: p.honoreeName, names, total: stories.length, dashboardLink: `${env.appUrl}/projects/${p.id}` });
    try {
      await sendEmail({ to: p.organiserEmail!, ...mail, kind: "digest" });
      await db.update(schema.projects).set({ lastDigestAt: now }).where(eq(schema.projects.id, p.id));
      sent++;
    } catch (e) {
      console.error("[digest]", p.id, e);
    }
  }
  return sent;
}

/** Links nobody saved stop working after a week; a day later we delete them and their audio. */
export async function expireUnclaimed(now = new Date()) {
  const db = await getDb();
  const cutoff = new Date(now.getTime() - (UNCLAIMED_DAYS + 1) * DAY);
  const rows = await db.query.projects.findMany({ where: and(
      isNull(schema.projects.claimedAt),
      lt(schema.projects.createdAt, cutoff),
      // Never clear away anything someone has paid for or been given.
      isNull(schema.projects.paidAt),
      isNull(schema.projects.keepsakePaidAt),
      eq(schema.projects.comped, false),
    ), columns: { id: true } });
  for (const r of rows) await deleteProject(r.id);
  return rows.length;
}

/** A week after the wedding, the one email contributors agreed to. Their address is forgotten straight after. */
export async function sendPostWedding(now = new Date()) {
  const db = await getDb();
  const weekAgo = addDays(todayISO(now), -7);
  const projects = await db.query.projects.findMany({
    where: and(isNotNull(schema.projects.weddingDate), lte(schema.projects.weddingDate, weekAgo), isNull(schema.projects.postWeddingSentAt)),
  });
  let sent = 0;
  for (const p of projects) {
    const people = await db.query.contributions.findMany({
      where: and(eq(schema.contributions.projectId, p.id), isNotNull(schema.contributions.email), isNull(schema.contributions.postWeddingSentAt), isNotNull(schema.contributions.submittedAt)),
    });
    for (const c of people) {
      const mail = postWeddingEmail({
        contributorName: c.name,
        organiser: p.organiserName?.trim() || "Your friend",
        honoree: p.honoreeName,
        startLink: `${env.appUrl}/start?ref=${p.contributorToken}&source=post-wedding`,
      });
      try {
        await sendEmail({ to: c.email!, ...mail, kind: "post-wedding" });
        sent++;
      } catch (e) {
        console.error("[post-wedding]", c.id, e);
      }
      await db.update(schema.contributions).set({ postWeddingSentAt: now, email: null }).where(eq(schema.contributions.id, c.id));
    }
    await db.update(schema.projects).set({ postWeddingSentAt: now }).where(eq(schema.projects.id, p.id));
  }
  return sent;
}

/** Stories are deleted twelve months after the wedding (or eighteen months after starting, if no date was ever set). */
export async function enforceRetention(now = new Date()) {
  const db = await getDb();
  const yearAgo = addDays(todayISO(now), -365);
  const noDateCutoff = new Date(now.getTime() - 548 * DAY);
  const rows = await db.query.projects.findMany({
    where: or(lt(schema.projects.weddingDate, yearAgo), and(isNull(schema.projects.weddingDate), lt(schema.projects.createdAt, noDateCutoff))),
    columns: { id: true },
  });
  for (const r of rows) await deleteProject(r.id);
  return rows.length;
}

/** Recordings whose background processing was lost (a crashed function) get another go. */
export async function retryStuckAnswers(now = new Date()) {
  const db = await getDb();
  const rows = await db.query.answers.findMany({
    where: and(eq(schema.answers.status, "processing"), lt(schema.answers.updatedAt, new Date(now.getTime() - 10 * 60_000))),
    columns: { id: true },
    limit: 50,
  });
  for (const r of rows) await processAnswer(r.id);
  return rows.length;
}

/** Old sign-in links, sessions, and the email outbox (which holds addresses, so it only keeps 30 days). */
export async function pruneAuth(now = new Date()) {
  const db = await getDb();
  await db.delete(schema.emailOutbox).where(lt(schema.emailOutbox.createdAt, new Date(now.getTime() - 30 * DAY)));
  await db.delete(schema.magicLinks).where(lt(schema.magicLinks.expiresAt, new Date(now.getTime() - DAY)));
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, now));
}
