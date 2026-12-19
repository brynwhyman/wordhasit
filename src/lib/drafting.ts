import "server-only";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { Draft, Project } from "./db/schema";
import { latestDraft, loadStories } from "./projects";
import { questionsFor } from "./copy";
import { generateDraft, makeCueCards, regenerateSection, roomCheck, type SpeechInput } from "./writing/speech";
import { cutQuote } from "./writing/honesty";
import type { DraftSections, RoomFlag, SectionKey } from "./writing/types";

const JOB_TIMEOUT_MS = 6 * 60_000;

export async function speechInputFor(project: Project): Promise<SpeechInput> {
  const { stories } = await loadStories(project.id);
  const questions = questionsFor(project.role, project.honoreeName, project.partnerName);
  return {
    organiserName: project.organiserName,
    role: project.role,
    roleLabel: project.roleLabel,
    honoree: project.honoreeName,
    partner: project.partnerName,
    weddingDate: project.weddingDate,
    tone: project.tone ?? "balanced",
    minutes: project.lengthMinutes ?? 3,
    voiceSample: project.voiceSample,
    creditContributors: project.creditContributors,
    stories: stories
      .filter((s) => !s.skipped)
      .map((s) => ({
        contributor: s.contributor.name?.trim() || "A friend who didn't leave a name",
        relationship: s.contributor.relationship?.trim() || "",
        question: questions.find((q) => q.key === s.questionKey)?.text ?? s.questionText,
        text: s.text,
        starred: s.starred,
      })),
  };
}

export function jobRunning(project: Project): boolean {
  return !!project.draftJobStartedAt && Date.now() - project.draftJobStartedAt.getTime() < JOB_TIMEOUT_MS;
}

/** Take the project's drafting lock. Returns false if another job holds it. */
export async function claimJob(projectId: string): Promise<boolean> {
  const db = await getDb();
  const stale = new Date(Date.now() - JOB_TIMEOUT_MS);
  const rows = await db
    .update(schema.projects)
    .set({ draftJobStartedAt: new Date(), draftJobError: null })
    .where(and(eq(schema.projects.id, projectId), or(isNull(schema.projects.draftJobStartedAt), lt(schema.projects.draftJobStartedAt, stale))))
    .returning({ id: schema.projects.id });
  return rows.length > 0;
}

async function releaseJob(projectId: string, error: string | null) {
  const db = await getDb();
  await db.update(schema.projects).set({ draftJobStartedAt: null, draftJobError: error }).where(eq(schema.projects.id, projectId));
}

async function saveVersion(projectId: string, sections: DraftSections, flags: RoomFlag[]): Promise<Draft> {
  const db = await getDb();
  const prev = await latestDraft(projectId);
  const [row] = await db
    .insert(schema.drafts)
    .values({ projectId, version: (prev?.version ?? 0) + 1, sections, flags, roomCheckedAt: new Date(), cueCards: null })
    .returning();
  return row;
}

/** Keep the organiser's Keep decisions when the same line is flagged again. */
function carryDecisions(fresh: RoomFlag[], old: RoomFlag[]): RoomFlag[] {
  return fresh.map((f) => {
    const before = old.find((o) => o.quote === f.quote && o.status === "kept");
    return before ? { ...f, status: "kept" } : f;
  });
}

async function safeRoomCheck(sections: DraftSections, old: RoomFlag[]): Promise<RoomFlag[]> {
  try {
    return carryDecisions(await roomCheck(sections), old);
  } catch (err) {
    console.error("[room-check] failed", err);
    return old.filter((f) => sections[f.section].includes(f.quote));
  }
}

const FRIENDLY_ERROR = "We couldn't finish writing just now. Your stories are safe, so please try again in a minute.";

/** Write the first (or a fresh) full draft. Runs in the background; the page polls. */
export async function runFullDraft(projectId: string) {
  try {
    const db = await getDb();
    const project = (await db.query.projects.findFirst({ where: eq(schema.projects.id, projectId) }))!;
    const input = await speechInputFor(project);
    const { sections, warnings } = await generateDraft(input);
    if (warnings.length) console.warn("[draft] saved with warnings", projectId, warnings);
    const flags = await safeRoomCheck(sections, []);
    await saveVersion(projectId, sections, flags);
    await releaseJob(projectId, null);
  } catch (err) {
    console.error("[draft] failed", projectId, err);
    await releaseJob(projectId, FRIENDLY_ERROR);
  }
}

export async function runSectionRewrite(projectId: string, key: SectionKey) {
  try {
    const db = await getDb();
    const project = (await db.query.projects.findFirst({ where: eq(schema.projects.id, projectId) }))!;
    const current = await latestDraft(projectId);
    if (!current) throw new Error("no draft");
    const input = await speechInputFor(project);
    const sections = await regenerateSection(input, current.sections, key);
    const flags = await safeRoomCheck(sections, current.flags);
    await saveVersion(projectId, sections, flags);
    await releaseJob(projectId, null);
  } catch (err) {
    console.error("[section] failed", projectId, err);
    await releaseJob(projectId, FRIENDLY_ERROR);
  }
}

/** Save the organiser's own edits in place. Flags whose line has gone are dropped. */
export async function saveEdits(draft: Draft, sections: DraftSections): Promise<Draft> {
  const db = await getDb();
  const flags = draft.flags.filter((f) => sections[f.section].includes(f.quote));
  const [row] = await db.update(schema.drafts).set({ sections, flags, cueCards: null }).where(eq(schema.drafts.id, draft.id)).returning();
  return row;
}

export async function decideFlag(draft: Draft, flagId: string, decision: "keep" | "cut"): Promise<Draft> {
  const db = await getDb();
  const flag = draft.flags.find((f) => f.id === flagId);
  if (!flag) return draft;
  let sections = draft.sections;
  if (decision === "cut") sections = { ...sections, [flag.section]: cutQuote(sections[flag.section], flag.quote) };
  const flags = draft.flags
    .map((f) => (f.id === flagId ? { ...f, status: decision === "cut" ? ("cut" as const) : ("kept" as const) } : f))
    // Cutting a line can take other flagged lines with it.
    .filter((f) => f.status !== "open" || sections[f.section].includes(f.quote));
  const [row] = await db.update(schema.drafts).set({ sections, flags, cueCards: decision === "cut" ? null : draft.cueCards }).where(eq(schema.drafts.id, draft.id)).returning();
  return row;
}

export async function recheckRoom(draft: Draft): Promise<Draft> {
  const db = await getDb();
  const flags = await safeRoomCheck(draft.sections, draft.flags);
  const [row] = await db.update(schema.drafts).set({ flags, roomCheckedAt: new Date() }).where(eq(schema.drafts.id, draft.id)).returning();
  return row;
}

/** Cue cards are made on first download and cached until the text changes. */
export async function cueCardsFor(draft: Draft) {
  if (draft.cueCards?.length) return draft.cueCards;
  const db = await getDb();
  let cards;
  try {
    cards = await makeCueCards(draft.sections);
  } catch (err) {
    console.error("[cue-cards] model failed, using first lines", err);
    cards = (["opening", "stories", "couple", "toast"] as const).map((k) => ({
      section: k,
      title: { opening: "Opening", stories: "The stories", couple: "To the couple", toast: "The toast" }[k],
      bullets: draft.sections[k]
        .split(/(?<=[.!?])\s+/)
        .filter(Boolean)
        .slice(0, 6)
        .map((s) => s.split(/\s+/).slice(0, 8).join(" ")),
    }));
  }
  await db.update(schema.drafts).set({ cueCards: cards }).where(eq(schema.drafts.id, draft.id));
  return cards;
}
