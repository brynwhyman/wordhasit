import { describe, expect, it } from "vitest";
import { inviteMessage, nudgeMessage, possessive, questionsFor, targetWords } from "@/lib/copy";
import { napkinRotationClient } from "@/lib/rotation";
import { daysUntil, isLate } from "@/lib/dates";

describe("copy", () => {
  it("handles possessives", () => {
    expect(possessive("Priya")).toBe("Priya's");
    expect(possessive("James")).toBe("James'");
  });
  it("writes the group message with the link", () => {
    const m = inviteMessage({ role: "maid-of-honour", honoree: "Priya", link: "wordhasit.app/p/priya-abc" });
    expect(m).toContain("maid of honour speech for Priya");
    expect(m).toContain("wordhasit.app/p/priya-abc");
    expect(m).not.toMatch(/\bmate\b|\bpub\b|\bpint/i);
  });
  it("asks three questions using names, not pronouns", () => {
    for (const role of ["maid-of-honour", "best-man", "parent", "sibling", "friend"] as const) {
      const qs = questionsFor(role, "Priya", "Dev");
      expect(qs).toHaveLength(3);
      expect(qs.map((q) => q.text).join(" ")).not.toMatch(/\b(he|she|him|her)\b/i);
    }
  });
  it("gives a different nudge each time", () => {
    const a = nudgeMessage({ n: 0, count: 2, names: ["Hana", "Sam"], honoree: "Priya", link: "x", daysLeft: 10 });
    const b = nudgeMessage({ n: 1, count: 2, names: ["Hana", "Sam"], honoree: "Priya", link: "x", daysLeft: 10 });
    expect(a).not.toBe(b);
    expect(a).toContain("Hana and Sam");
  });
  it("targets 130 words a minute", () => {
    expect(targetWords(3)).toBe(390);
    expect(targetWords(5)).toBe(650);
  });
});

describe("rotation", () => {
  it("is stable and within ±1.5°", () => {
    for (const id of ["a", "story-1", "abcdef123456"]) {
      const r = napkinRotationClient(id);
      expect(r).toBe(napkinRotationClient(id));
      expect(Math.abs(r)).toBeLessThanOrEqual(1.5);
    }
  });
});

describe("dates", () => {
  it("counts days and spots a late organiser", () => {
    const now = new Date("2027-06-10T12:00:00Z");
    expect(daysUntil("2027-06-14", now)).toBe(4);
    expect(isLate("2027-06-14", now)).toBe(true);
    expect(isLate("2027-08-14", now)).toBe(false);
  });
});

import { parseSender } from "../src/lib/email/send";
describe("parseSender", () => {
  it("splits a display name and address", () => {
    expect(parseSender("Word Has It <hello@wordhasit.app>")).toEqual({ name: "Word Has It", email: "hello@wordhasit.app" });
    expect(parseSender('"Word Has It" <hi@x.com>')).toEqual({ name: "Word Has It", email: "hi@x.com" });
    expect(parseSender("hi@x.com")).toEqual({ email: "hi@x.com" });
  });
});
