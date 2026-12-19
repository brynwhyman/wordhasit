import "server-only";
import { posts } from "./content";
import { siteUrl } from "./site";

/**
 * IndexNow tells Bing (and through it DuckDuckGo, Yahoo and others) about new
 * pages straight away. The key is public by design: search engines check it
 * against the copy served at /<key>.txt. Google doesn't use IndexNow; it finds
 * new posts through the sitemap.
 */
export const INDEXNOW_KEY = "39a2a7aa5efa37c7a78f149ce08d22de";

/** Ping for posts that went live today (UTC). Returns how many URLs were sent. */
export async function pingNewPosts(now = new Date()): Promise<number> {
  const today = now.toISOString().slice(0, 10);
  const fresh = posts(now).filter((p) => p.date === today);
  if (!fresh.length) return 0;
  const base = siteUrl();
  const urlList = [...fresh.map((p) => `${base}/blog/${p.slug}`), `${base}/blog`];
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(base).host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList }),
  });
  if (!res.ok && res.status !== 202) throw new Error(`IndexNow ${res.status}`);
  return urlList.length;
}
