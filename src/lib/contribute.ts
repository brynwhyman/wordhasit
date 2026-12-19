import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { Project } from "./db/schema";
import { storage } from "./storage";
import { transcriber } from "./transcribe";
import { tidyTranscript } from "./writing/speech";
import { basicTidy } from "./writing/honesty";
import { env } from "./env";
import { release, reserve } from "./rate-limit";
import { possessive, questionsFor, roleLabel } from "./copy";
import { daysUntil, formatWeddingDate } from "./dates";

export const UNCLAIMED_DAYS = 7;

export function isExpired(project: Project, now = new Date()): boolean {
  if (project.claimedAt) return false;
  return now.getTime() - project.createdAt.getTime() > UNCLAIMED_DAYS * 86_400_000;
}

/** Days left before an unsaved link closes, or null once it's saved. */
export function daysUntilExpiry(project: Project, now = new Date()): number | null {
  if (project.claimedAt) return null;
  return Math.max(0, UNCLAIMED_DAYS - Math.floor((now.getTime() - project.createdAt.getTime()) / 86_400_000));
}

/** "Maya's writing Priya's maid of honour speech." with sensible fallbacks when we don't know Maya's name. */
export function askerHeadline(project: Project): string {
  const org = project.organiserName?.trim();
  const h = project.honoreeName;
  switch (project.role) {
    case "maid-of-honour":
      return org ? `${org}'s writing ${possessive(h)} maid of honour speech.` : `${possessive(h)} maid of honour is writing the speech.`;
    case "best-man":
      return org ? `${org}'s writing ${possessive(h)} best man speech.` : `${possessive(h)} best man is writing the speech.`;
    case "parent":
      return org ? `${org}'s writing a speech for ${possessive(h)} wedding.` : `${possessive(h)} parent is writing a speech for the wedding.`;
    case "sibling":
      return org ? `${org}'s writing a speech for ${possessive(h)} wedding.` : `${possessive(h)} sibling is writing a speech for the wedding.`;
    default:
      return org ? `${org}'s writing a speech for ${possessive(h)} wedding.` : `A friend of ${possessive(h)} is writing a speech for the wedding.`;
  }
}

export function contributorView(project: Project) {
  const org = project.organiserName?.trim() || null;
  const days = daysUntil(project.weddingDate);
  const dateLine = project.weddingDate && days !== null && days >= 0 ? `The wedding is on ${formatWeddingDate(project.weddingDate)}, and a story or two from you would really help.` : "A story or two from you would really help.";
  return {
    token: project.contributorToken,
    headline: askerHeadline(project),
    intro: `${dateLine} Only ${org ?? "the person writing the speech"} will see what you share.`,
    organiser: org,
    honoree: project.honoreeName,
    roleLabel: roleLabel(project.role, project.roleLabel),
    questions: questionsFor(project.role, project.honoreeName, project.partnerName),
  };
}

/** Seconds of audio the site will send for transcription in one day: under $9 at Deepgram's rate. */
const AUDIO_SECONDS_PER_DAY = 2000 * 60;
const AUDIO_BUDGET_KEY = "budget:audio-seconds";
/** Opus can go as low as 6 kbps, which is 750 bytes a second; nothing real is smaller. */
const WORST_BYTES_PER_SECOND = 750;
/** The recorder stops at 4 minutes; allow a little over for timing slack. */
const MAX_AUDIO_SECONDS = 300;

/** Transcribe and tidy one answer. Runs after the upload response has been sent. */
export async function processAnswer(answerId: string): Promise<void> {
  const db = await getDb();
  const answer = await db.query.answers.findFirst({ where: eq(schema.answers.id, answerId) });
  if (!answer?.audioKey) return;
  try {
    const file = await storage().get(answer.audioKey);
    if (!file) throw new Error("audio missing");
    // Transcription is charged by the minute. Before sending the file, reserve
    // the longest it could be (its size at a very low bitrate) against a daily
    // budget for the whole site, then give back what it didn't use. That keeps
    // the day's spend bounded even if many large files arrive at once.
    const reserved = Math.ceil(file.body.length / WORST_BYTES_PER_SECOND);
    if (!(await reserve(AUDIO_BUDGET_KEY, reserved, AUDIO_SECONDS_PER_DAY, 86_400))) {
      await db.update(schema.answers).set({ status: "failed", updatedAt: new Date() }).where(eq(schema.answers.id, answerId));
      return;
    }
    let result: { text: string; seconds: number } | null = null;
    try {
      result = await transcriber().transcribe(file.body, answer.audioMime ?? file.contentType);
    } finally {
      const used = result ? Math.ceil(result.seconds) : transcriber().name === "none" ? 0 : reserved;
      await release(AUDIO_BUDGET_KEY, reserved - Math.min(used, reserved));
    }
    // No transcription, or far longer than the recorder allows (only a doctored
    // file gets there): ask the contributor to type this one on the review screen.
    if (result === null || result.seconds > MAX_AUDIO_SECONDS) {
      await db.update(schema.answers).set({ status: "failed", updatedAt: new Date() }).where(eq(schema.answers.id, answerId));
      return;
    }
    const raw = result.text;
    // Contributors answer before anyone has paid, so by default the clean-up is
    // free: strip ums, stutters and repeats and keep every other word. Set
    // TIDY_WITH_CLAUDE=true to have Claude do a light tidy instead (about 2–3 cents an answer).
    const text = env.tidyWithClaude ? (await tidyTranscript(answer.questionText, raw)).text : basicTidy(raw);
    // Only write if this is still the current recording for the question.
    await db
      .update(schema.answers)
      .set({ rawTranscript: raw, tidiedText: text, status: text ? "ready" : "failed", updatedAt: new Date() })
      .where(and(eq(schema.answers.id, answerId), eq(schema.answers.status, "processing")));
  } catch (err) {
    console.error("[contribute] processing failed", answerId, err);
    await db.update(schema.answers).set({ status: "failed", updatedAt: new Date() }).where(eq(schema.answers.id, answerId));
  }
}
