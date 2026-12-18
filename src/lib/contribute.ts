import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { Project } from "./db/schema";
import { storage } from "./storage";
import { transcriber } from "./transcribe";
import { tidyTranscript } from "./writing/speech";
import { possessive, questionsFor, ROLE_LABEL } from "./copy";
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
    roleLabel: ROLE_LABEL[project.role],
    questions: questionsFor(project.role, project.honoreeName, project.partnerName),
  };
}

/** Transcribe and tidy one answer. Runs after the upload response has been sent. */
export async function processAnswer(answerId: string): Promise<void> {
  const db = await getDb();
  const answer = await db.query.answers.findFirst({ where: eq(schema.answers.id, answerId) });
  if (!answer?.audioKey) return;
  try {
    const file = await storage().get(answer.audioKey);
    if (!file) throw new Error("audio missing");
    const raw = await transcriber().transcribe(file.body, answer.audioMime ?? file.contentType);
    if (raw === null) {
      // No transcription available: ask the contributor to type this one on the review screen.
      await db.update(schema.answers).set({ status: "failed", updatedAt: new Date() }).where(eq(schema.answers.id, answerId));
      return;
    }
    const { text } = await tidyTranscript(answer.questionText, raw);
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
