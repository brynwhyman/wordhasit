import { describe, expect, it } from "vitest";
import { addedWords, basicTidy, cutQuote, removedShare, styleProblems, unsupportedNames, withinLength } from "@/lib/writing/honesty";

describe("addedWords", () => {
  it("passes a tidy that only removes words", () => {
    const raw = "So um we met in, in halls and she she knocked on my door";
    expect(addedWords(raw, "We met in halls and she knocked on my door.")).toEqual([]);
  });
  it("catches a word that was never said", () => {
    expect(addedWords("we met in halls", "We met in halls in 2009.")).toContain("2009");
  });
  it("allows the [unclear] marker", () => {
    expect(addedWords("we went to mumble", "We went to [unclear].")).toEqual([]);
  });
});

describe("basicTidy", () => {
  it("removes fillers and stutters without adding anything", () => {
    const raw = "um so we we met in uh first year";
    const out = basicTidy(raw);
    expect(out).not.toMatch(/\bum\b|\buh\b/);
    expect(addedWords(raw, out)).toEqual([]);
  });
});

describe("unsupportedNames", () => {
  it("flags a capitalised name that isn't in the inputs", () => {
    const inputs = "Hana met Priya in halls.";
    expect(unsupportedNames("Hana met Priya, and Gemma was there too.", inputs)).toContain("Gemma");
  });
  it("ignores names inside marked gaps", () => {
    expect(unsupportedNames("[a line about how you met Dev]", "Priya")).toEqual([]);
  });
});

describe("withinLength", () => {
  it("accepts within 10%", () => {
    expect(withinLength(560, 520)).toBe(true);
    expect(withinLength(600, 520)).toBe(false);
  });
});

describe("cutQuote", () => {
  it("removes exactly the flagged line and tidies spacing", () => {
    expect(cutQuote("She laughed. She once dated Marcus. Then she left.", "She once dated Marcus.")).toBe("She laughed. Then she left.");
  });
});

describe("unsupportedNames sentence starts", () => {
  it("ignores words capitalised only because they start a sentence", () => {
    expect(unsupportedNames("Stopping here. I've said enough. According to Hana, it worked.", "Hana")).toEqual([]);
  });
  it("still catches a mid-sentence invented name", () => {
    expect(unsupportedNames("We went with Gemma. Stopping there.", "Hana")).toEqual(["Gemma"]);
  });
});

describe("styleProblems", () => {
  it("catches machine-sounding habits", () => {
    const p = styleProblems("She drove four hours. Soup. Shelf. Done. It was a testament to her — truly.");
    expect(p.join(" ")).toMatch(/testament/);
    expect(p.join(" ")).toMatch(/dash/);
    expect(p.join(" ")).toMatch(/fragment/);
  });
  it("leaves contributors' quoted words alone", () => {
    expect(styleProblems('Hana says, "she is truly incredible", and I agree with her.')).toEqual([]);
  });
});

describe("removedShare", () => {
  it("ignores fillers but notices real words going missing", () => {
    expect(removedShare("um so we met in halls", "So we met in halls.")).toBe(0);
    expect(removedShare("we met in halls in first year and she brought flapjacks", "We met in halls.")).toBeGreaterThan(0.5);
  });
});
