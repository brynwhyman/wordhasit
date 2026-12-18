import type { MetadataRoute } from "next";
import { guides, posts, speeches, postsTagged, TAGS } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const fixed = ["", "/start", "/late", "/pricing", "/guides", "/speeches", "/blog", "/tools/ask-for-stories", "/tools/speech-questions", "/privacy", "/terms"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : p.startsWith("/tools") || p === "/guides" ? 0.8 : 0.5,
  }));
  return [
    ...fixed,
    ...guides().map((g) => ({ url: `${base}/guides/${g.slug}`, lastModified: g.updated ?? g.date, priority: 0.7 })),
    ...speeches().map((s) => ({ url: `${base}/speeches/${s.speechRole}/${s.relationship}`, lastModified: s.date, priority: 0.7 })),
    ...posts().map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updated ?? p.date, priority: 0.6 })),
    ...Object.keys(TAGS)
      .filter((t) => postsTagged(t).length > 0)
      .map((t) => ({ url: `${base}/blog/tag/${t}`, priority: 0.4 })),
  ];
}
