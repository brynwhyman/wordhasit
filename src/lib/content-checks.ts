import type { Doc } from "./content";
import { TAGS } from "./content";
import { styleProblems } from "./writing/honesty";

/**
 * The rules every blog post must pass before it can go live. The tests run
 * them over every post, and the weekly writing task runs them on its draft
 * (`npm run check:posts`), so a post that breaks one never reaches a merge.
 */

export const BLOG_LAUNCH = "2026-12-19";
const STOP = new Set("a an the to of for in on at and or your you how what when why who is it be do with from that this my".split(" "));

export function keyTerms(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((w) => w && !STOP.has(w))
    .map((w) => w.replace(/s$/, ""));
}

/** How much two phrases share, from 0 to 1, by their meaningful words. */
export function overlap(a: string, b: string): number {
  const A = new Set(keyTerms(a));
  const B = new Set(keyTerms(b));
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared++;
  return shared / Math.min(A.size, B.size);
}

function bodyText(html: string): string {
  return html.replace(/<pre[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").trim();
}

function internalLinks(html: string): string[] {
  return [...html.matchAll(/href="(\/(?:guides|blog|speeches|start|pricing)[^"#?]*)"/g)].map((m) => m[1]);
}

export type PostReport = { slug: string; errors: string[]; warnings: string[] };

/**
 * Check one post against the rest of the site. `others` is every other page:
 * posts, guides and speech pages.
 */
export function checkPost(post: Doc, others: { kind: string; doc: Doc }[]): PostReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const text = bodyText(post.html);

  // Search snippet basics.
  if (!post.title) errors.push("It has no title.");
  else if (post.title.length > 60) errors.push(`The title is ${post.title.length} characters; keep it to 60 so it isn't cut off in search results.`);
  if (!post.description) errors.push("It has no description.");
  else if (post.description.length < 70 || post.description.length > 160) errors.push(`The description is ${post.description.length} characters; it should be 70 to 160.`);
  if (!post.keyword) errors.push("It has no keyword (the one search phrase it's written for).");
  if (!post.tags.length) errors.push(`It has no valid tags. Use these: ${Object.keys(TAGS).join(", ")}.`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)) errors.push("The slug should be lowercase words joined by hyphens.");

  // Scheduling: one post a week, on Tuesdays, after launch.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) errors.push("The date isn't a valid YYYY-MM-DD date.");
  else if (post.date > BLOG_LAUNCH && new Date(`${post.date}T00:00:00Z`).getUTCDay() !== 2) errors.push(`${post.date} isn't a Tuesday.`);

  // Duplicates and pages competing for the same search.
  for (const { kind, doc } of others) {
    if (doc.slug === post.slug && kind === "blog") errors.push(`Another post already uses the slug "${post.slug}".`);
    if (kind === "blog" && doc.date === post.date) errors.push(`"${doc.title}" is already scheduled for ${post.date}.`);
    if (doc.title.toLowerCase() === post.title.toLowerCase()) errors.push(`The ${kind} page "${doc.slug}" has the same title.`);
    if (post.keyword) {
      const against = [doc.keyword, doc.title, doc.slug.replace(/-/g, " ")].filter(Boolean) as string[];
      const worst = Math.max(...against.map((a) => overlap(post.keyword!, a)));
      if (kind === "blog" && doc.keyword && doc.keyword.toLowerCase() === post.keyword.toLowerCase()) {
        errors.push(`The post "${doc.slug}" is already written for "${post.keyword}".`);
      } else if (worst === 1 && keyTerms(post.keyword).length >= 2) {
        errors.push(`The ${kind} page "${doc.slug}" already targets "${post.keyword}". Two pages chasing one search compete with each other; pick a different angle or improve that page instead.`);
      }
    }
  }

  // The keyword should be visible early, where search engines and readers look.
  if (post.keyword) {
    const terms = keyTerms(post.keyword);
    const early = new Set(keyTerms(`${post.title} ${text.split(" ").slice(0, 120).join(" ")}`));
    const missing = terms.filter((t) => !early.has(t));
    if (missing.length > Math.floor(terms.length / 3)) errors.push(`The title and first paragraph don't mention the keyword's main words: ${missing.join(", ")}.`);
  }

  // Substance and links.
  if (post.words < 600) errors.push(`It's ${post.words} words; aim for at least 600 so it fully answers the question.`);
  if (post.words > 2200) warnings.push(`It's ${post.words} words, which is long for this topic.`);
  if (!/<h2/.test(post.html)) errors.push("It has no ## headings to break it up.");
  const links = internalLinks(post.html);
  if (links.length < 2) errors.push(`It links to ${links.length} of our own pages; link to at least two relevant guides, posts or speech pages.`);

  // House style, the same checks the speech drafts get.
  for (const p of styleProblems(text)) errors.push(p);
  if (/\bmate\b|\bpub\b|\bpint\b|\bdrunk\b|\bfootball\b/i.test(text)) errors.push("It mentions drinking, pubs, sport or \"mate\", which the house style rules out.");

  return { slug: post.slug, errors, warnings };
}
