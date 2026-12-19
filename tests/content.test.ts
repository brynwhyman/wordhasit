import { describe, expect, it } from "vitest";
import { allPosts, guides, isoDay, isPublished, posts, speeches } from "../src/lib/content";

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
    for (const p of all) expect(isPublished(p, now)).toBe(p.date <= "2026-12-20");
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
      expect(p.title.length, p.slug).toBeLessThanOrEqual(65);
      expect(p.description.length, p.slug).toBeGreaterThanOrEqual(70);
      expect(p.description.length, p.slug).toBeLessThanOrEqual(160);
      expect(p.tags.length, p.slug).toBeGreaterThan(0);
      expect(p.keyword, p.slug).toBeTruthy();
    }
  });
});
