import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import type { Role } from "./db/schema";

const ROOT = path.join(process.cwd(), "content");

export type Doc = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  html: string;
  words: number;
  /** Guides: HowTo steps for schema.org, and which role the start button defaults to. */
  steps?: { name: string; text: string }[];
  role?: Role;
  /** Speeches: the role and relationship in the URL. */
  speechRole?: string;
  relationship?: string;
  minutes?: number;
  /** Blog: topic tags (slugs) and the search phrase the post is written for. */
  tags: string[];
  keyword?: string;
  /** Blog: true while a post is marked `status: needs-upgrade`. It stays off the site until it passes the checks. */
  held: boolean;
  author: string;
  readingMinutes: number;
};

/** Tag slugs to their display names. Add a tag here before using it in a post. */
export const TAGS: Record<string, { name: string; description: string }> = {
  "maid-of-honour": { name: "Maid of honour", description: "Writing and giving a maid of honour speech." },
  "best-man": { name: "Best man", description: "Writing and giving a best man speech." },
  "family-speeches": { name: "Family speeches", description: "Speeches from parents, siblings and the rest of the family." },
  "collecting-stories": { name: "Collecting stories", description: "Getting friends and family to send you their best stories." },
  "writing": { name: "Writing the speech", description: "Structure, length, jokes and finding the words." },
  "on-the-day": { name: "On the day", description: "Nerves, delivery, timing and the toast." },
  "etiquette": { name: "Etiquette", description: "Who speaks when, and what's expected." },
};

/**
 * Front matter dates come back from YAML as Date objects (2027-01-05 becomes
 * midnight UTC), or as strings when quoted. Normalise both to YYYY-MM-DD.
 */
export function isoDay(value: unknown): string | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString().slice(0, 10);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return undefined;
}

function readDir(kind: "guides" | "blog" | "speeches"): Doc[] {
  const dir = path.join(ROOT, kind);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      const html = marked.parse(content, { async: false }) as string;
      return {
        slug: (data.slug as string) ?? f.replace(/\.md$/, ""),
        title: data.title,
        description: data.description,
        date: isoDay(data.date) ?? "2026-12-01",
        updated: isoDay(data.updated),
        html,
        words: content.split(/\s+/).filter(Boolean).length,
        steps: data.steps,
        role: data.role,
        speechRole: data.speechRole,
        relationship: data.relationship,
        minutes: data.minutes,
        tags: Array.isArray(data.tags) ? (data.tags as string[]).filter((t) => t in TAGS) : [],
        keyword: data.keyword,
        held: data.status === "needs-upgrade",
        author: data.author ?? "The Word Has It team",
        readingMinutes: Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 230)),
      } satisfies Doc;
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

const cache = new Map<string, Doc[]>();
function all(kind: "guides" | "blog" | "speeches") {
  if (process.env.NODE_ENV !== "production") return readDir(kind);
  if (!cache.has(kind)) cache.set(kind, readDir(kind));
  return cache.get(kind)!;
}

/** A post is live from the start of its date (UTC). Pages revalidate hourly, so scheduled posts appear on their day without a deploy. */
export function isPublished(d: Doc, now = new Date()): boolean {
  if (d.held) return false;
  return new Date(`${d.date}T00:00:00Z`).getTime() <= now.getTime();
}

export const guides = () => all("guides");
/** Published posts only, newest first. */
export const posts = (now = new Date()) => all("blog").filter((p) => isPublished(p, now));
/** Every post including scheduled ones, for the content calendar. */
export const allPosts = () => all("blog");
export const postsTagged = (tag: string) => posts().filter((p) => p.tags.includes(tag));
export function relatedPosts(d: Doc, n = 3): Doc[] {
  return posts()
    .filter((p) => p.slug !== d.slug)
    .map((p) => ({ p, score: p.tags.filter((t) => d.tags.includes(t)).length }))
    .sort((a, b) => b.score - a.score || (a.p.date < b.p.date ? 1 : -1))
    .slice(0, n)
    .map((x) => x.p);
}
export const speeches = () => all("speeches");
export const guide = (slug: string) => guides().find((d) => d.slug === slug) ?? null;
export const post = (slug: string) => posts().find((d) => d.slug === slug) ?? null;
export const speech = (role: string, rel: string) => speeches().find((d) => d.speechRole === role && d.relationship === rel) ?? null;
