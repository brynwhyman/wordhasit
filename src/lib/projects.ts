import "server-only";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { Answer, Contribution, Project, ProjectSource, Role } from "./db/schema";
import { contributorToken, randomId, sha256 } from "./ids";
import { currentUser, holdsCreatorSecret, setCreatorSecret } from "./auth";
import { storage } from "./storage";
import { isLate } from "./dates";
import { MIN_STORIES, MIN_STORIES_LATE } from "./copy";

export async function createProject(input: {
  honoreeName: string;
  role: Role;
  roleLabel?: string | null;
  inviteIntro?: string | null;
  partnerName?: string | null;
  weddingDate?: string | null;
  organiserName?: string | null;
  source?: ProjectSource;
  sourceProjectId?: string | null;
}): Promise<Project> {
  const db = await getDb();
  const secret = randomId(32);
  const id = randomId(12);
  const user = await currentUser();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const [project] = await db
        .insert(schema.projects)
        .values({
          id,
          contributorToken: contributorToken(input.honoreeName),
          creatorSecretHash: sha256(secret),
          honoreeName: input.honoreeName.trim().slice(0, 60),
          role: input.role,
          roleLabel: input.role === "other" ? input.roleLabel?.trim().slice(0, 40) || null : null,
          inviteIntro: input.inviteIntro?.trim() || null,
          partnerName: input.partnerName?.trim().slice(0, 60) || null,
          weddingDate: input.weddingDate || null,
          organiserName: input.organiserName?.trim().slice(0, 60) || null,
          source: input.source ?? "direct",
          sourceProjectId: input.sourceProjectId ?? null,
          // A signed-in organiser's new project is already theirs.
          userId: user?.id ?? null,
          organiserEmail: user?.email ?? null,
          claimedAt: user ? new Date() : null,
        })
        .returning();
      await setCreatorSecret(project.id, secret);
      return project;
    } catch (err) {
      // Token collision on the readable slug; try a fresh one.
      if (attempt === 4) throw err;
    }
  }
  throw new Error("unreachable");
}

export type Access = { project: Project; isOwner: boolean; claimed: boolean };

/** The organiser can see a project if they own it, or if it's unclaimed and this browser created it. */
export async function organiserAccess(projectId: string): Promise<Access | null> {
  const db = await getDb();
  const project = await db.query.projects.findFirst({ where: eq(schema.projects.id, projectId) });
  if (!project) return null;
  const user = await currentUser();
  if (user && project.userId === user.id) return { project, isOwner: true, claimed: !!project.claimedAt };
  // The browser that created the link keeps access to that one project, claimed or not.
  if (await holdsCreatorSecret(project.id, project.creatorSecretHash)) return { project, isOwner: false, claimed: !!project.claimedAt };
  return null;
}

export async function projectByToken(token: string): Promise<Project | null> {
  const db = await getDb();
  return (await db.query.projects.findFirst({ where: eq(schema.projects.contributorToken, token) })) ?? null;
}

export type Story = Answer & { text: string; contributor: Contribution };

export function answerText(a: Pick<Answer, "editedText" | "tidiedText">): string {
  return (a.editedText ?? a.tidiedText ?? "").trim();
}

/** Submitted contributions and their non-empty answers, newest first. */
export async function loadStories(projectId: string): Promise<{ contributions: (Contribution & { answers: Answer[] })[]; stories: Story[] }> {
  const db = await getDb();
  const contributions = await db.query.contributions.findMany({
    where: and(eq(schema.contributions.projectId, projectId), isNotNull(schema.contributions.submittedAt)),
    orderBy: desc(schema.contributions.submittedAt),
  });
  if (contributions.length === 0) return { contributions: [], stories: [] };
  const all = await db.query.answers.findMany({
    where: inArray(schema.answers.contributionId, contributions.map((c) => c.id)),
    orderBy: asc(schema.answers.createdAt),
  });
  const withAnswers = contributions.map((c) => ({ ...c, answers: all.filter((a) => a.contributionId === c.id && answerText(a)) }));
  const stories: Story[] = [];
  for (const c of withAnswers) {
    if (!c.approved) continue;
    for (const a of c.answers) stories.push({ ...a, text: answerText(a), contributor: c });
  }
  return { contributions: withAnswers, stories };
}

export function minStoriesFor(project: Project): number {
  return isLate(project.weddingDate) ? MIN_STORIES_LATE : MIN_STORIES;
}

export function isUnlocked(project: Project): boolean {
  return !!project.paidAt || project.comped;
}

/** Delete a project, its stories and all of its audio. */
export async function deleteProject(projectId: string) {
  const db = await getDb();
  await storage().removePrefix(`projects/${projectId}`);
  await db.delete(schema.projects).where(eq(schema.projects.id, projectId));
}

export async function latestDraft(projectId: string) {
  const db = await getDb();
  return (await db.query.drafts.findFirst({ where: eq(schema.drafts.projectId, projectId), orderBy: desc(schema.drafts.version) })) ?? null;
}

export { napkinRotationClient as napkinRotation } from "./rotation";
