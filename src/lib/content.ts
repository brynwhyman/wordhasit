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
};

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
        date: String(data.date ?? "2026-12-01").slice(0, 10),
        updated: data.updated ? String(data.updated).slice(0, 10) : undefined,
        html,
        words: content.split(/\s+/).filter(Boolean).length,
        steps: data.steps,
        role: data.role,
        speechRole: data.speechRole,
        relationship: data.relationship,
        minutes: data.minutes,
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

export const guides = () => all("guides");
export const posts = () => all("blog");
export const speeches = () => all("speeches");
export const guide = (slug: string) => guides().find((d) => d.slug === slug) ?? null;
export const post = (slug: string) => posts().find((d) => d.slug === slug) ?? null;
export const speech = (role: string, rel: string) => speeches().find((d) => d.speechRole === role && d.relationship === rel) ?? null;
