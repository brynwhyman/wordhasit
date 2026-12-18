import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { Project } from "./db/schema";
import { loadStories } from "./projects";
import { questionsFor } from "./copy";
import type { KeepsakeStory } from "./pdf/keepsake";

export async function keepsakeByToken(token: string): Promise<Project | null> {
  if (!/^[a-z0-9]{16,40}$/.test(token)) return null;
  const db = await getDb();
  const p = await db.query.projects.findFirst({ where: eq(schema.projects.keepsakeToken, token) });
  return p && p.keepsakePaidAt ? p : null;
}

/** Every story from every visible contributor, including ones left out of the speech. */
export async function keepsakeStories(project: Project): Promise<{ stories: KeepsakeStory[]; people: number }> {
  const { stories } = await loadStories(project.id);
  const qs = questionsFor(project.role, project.honoreeName, project.partnerName);
  const people = new Set(stories.map((s) => s.contributor.id)).size;
  return {
    people,
    stories: [...stories].reverse().map((s) => ({
      id: s.id,
      question: qs.find((q) => q.key === s.questionKey)?.text ?? s.questionText,
      text: s.text,
      by: s.contributor.name ? `${s.contributor.name}${s.contributor.relationship ? `, ${s.contributor.relationship}` : ""}` : "A friend",
    })),
  };
}
