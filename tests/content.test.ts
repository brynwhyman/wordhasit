import { describe, expect, it } from "vitest";
import { allPosts, guides, isoDay, isPublished, posts, speeches } from "../src/lib/content";
import { brokenLinks, checkEvergreen, checkPost, PILLARS } from "../src/lib/content-checks";

describe("blog content", () => {
  it("reads front matter dates however YAML gives them", () => {
    expect(isoDay(new Date("2027-01-05T00:00:00Z"))).toBe("2027-01-05");
    expect(isoDay("2027-01-05")).toBe("2027-01-05");
    expect(isoDay(undefined)).toBeUndefined();
    expect(isoDay("soon")).toBeUndefined();
  });

  it("gives every post a valid date, so scheduling works", () => {
    for (const p of [...allPosts(), ...guides(), ...speeches()]) expect(p.date, p.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("publishes past posts and holds back future ones", () => {
    const all = allPosts();
    expect(all.length).toBeGreaterThan(0);
    const now = new Date("2026-12-20T12:00:00Z");
    expect(posts(now).length).toBeGreaterThan(0);
    for (const p of all) expect(isPublished(p, now)).toBe(!p.held && p.date <= "2026-12-20");
  });

  it("has a unique slug, title and keyword for every post", () => {
    const all = allPosts();
    for (const field of ["slug", "title", "keyword"] as const) {
      const values = all.map((p) => (p[field] ?? "").toLowerCase());
      expect(new Set(values).size, field).toBe(values.length);
    }
  });

  it("keeps titles and descriptions within search snippet lengths", () => {
    for (const p of allPosts()) {
      expect(p.title.length, p.slug).toBeLessThanOrEqual(61);
      expect(p.description.length, p.slug).toBeGreaterThanOrEqual(70);
      expect(p.description.length, p.slug).toBeLessThanOrEqual(160);
      expect(p.tags.length, p.slug).toBeGreaterThan(0);
      expect(p.keyword, p.slug).toBeTruthy();
    }
  });

  it("passes every publishing check, unless it's held for an upgrade", () => {
    const pages = [
      ...allPosts().map((doc) => ({ kind: "blog", doc })),
      ...guides().map((doc) => ({ kind: "guide", doc })),
      ...speeches().map((doc) => ({ kind: "speech", doc })),
    ];
    for (const post of allPosts().filter((p) => !p.held)) {
      const { errors } = checkPost(post, pages.filter((p) => !(p.kind === "blog" && p.doc.slug === post.slug)));
      expect(errors, post.slug).toEqual([]);
    }
  });

  it("links every guide and sample speech into the rest of the site, with no broken links", () => {
    const pages = [
      ...allPosts().map((doc) => ({ kind: "blog", doc })),
      ...guides().map((doc) => ({ kind: "guide", doc })),
      ...speeches().map((doc) => ({ kind: "speech", doc })),
    ];
    const today = new Date().toISOString().slice(0, 10);
    for (const page of pages.filter((p) => p.kind !== "blog")) {
      expect(checkEvergreen(page, pages, today).errors, page.doc.slug).toEqual([]);
    }
  });

  it("treats a link to a post as broken until that post is live", () => {
    const pages = allPosts().map((doc) => ({ kind: "blog", doc }));
    const later = allPosts().find((p) => !p.held && p.date > "2026-12-19")!;
    const html = `<a href="/blog/${later.slug}">x</a><a href="/nowhere">y</a><a href="/blog/tag/best-man">z</a>`;
    expect(brokenLinks(html, "2026-12-19", pages)).toHaveLength(2);
    expect(brokenLinks(html, later.date, pages)).toHaveLength(1);
  });

  it("points every cluster at a pillar page that exists", () => {
    const urls = new Set(["/speeches", ...guides().map((g) => `/guides/${g.slug}`)]);
    for (const [tag, url] of Object.entries(PILLARS)) expect(urls.has(url), tag).toBe(true);
  });

  it("never shows a held post, whatever its date", () => {
    for (const p of allPosts().filter((x) => x.held)) expect(isPublished(p, new Date("2030-01-01"))).toBe(false);
  });
});
