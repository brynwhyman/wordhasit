import "server-only";
import { z } from "zod";
import { llm } from "../llm";
import type { CueCard, DraftSections, RoomFlag, SectionKey } from "./types";
import { CUE_CARD_SYSTEM, DRAFT_SYSTEM, ROOM_CHECK_SYSTEM, SECTION_SYSTEM, TIDY_SYSTEM, tidyPrompt } from "./prompts";
import { addedWords, basicTidy, removedShare, styleProblems, unsupportedNames, withinLength } from "./honesty";
import { countWords, targetWords, roleLabel } from "../copy";
import type { Role, Tone } from "../db/schema";
import { randomId } from "../ids";

export type StoryInput = {
  contributor: string;
  relationship: string;
  question: string;
  text: string;
  starred: boolean;
};

export type SpeechInput = {
  organiserName: string | null;
  role: Role;
  roleLabel?: string | null;
  honoree: string;
  partner: string | null;
  weddingDate: string | null;
  tone: Tone;
  minutes: number;
  voiceSample: string | null;
  creditContributors: boolean;
  stories: StoryInput[];
};

const SectionsSchema = z.object({
  opening: z.string(),
  stories: z.string(),
  couple: z.string(),
  toast: z.string(),
});

const SECTION_KEYS: SectionKey[] = ["opening", "stories", "couple", "toast"];

export function sectionsWordCount(s: DraftSections): number {
  return SECTION_KEYS.reduce((n, k) => n + countWords(s[k]), 0);
}

/** Tidy one spoken answer. Falls back to a mechanical clean-up if the model adds any word that wasn't said. */
/** A tidy that drops more than this share of real (non-filler) words has gone too far. */
const MAX_REMOVED_SHARE = 0.2;

export async function tidyTranscript(question: string, raw: string): Promise<{ text: string; usedFallback: boolean }> {
  const trimmed = raw.trim();
  if (!trimmed) return { text: "", usedFallback: false };
  try {
    const out = await llm().json({
      task: "tidy",
      system: TIDY_SYSTEM,
      prompt: tidyPrompt(question, trimmed),
      schema: z.object({ tidied: z.string() }),
      effort: "low",
      maxTokens: 4000,
    });
    const extra = addedWords(trimmed, out.tidied);
    const removed = removedShare(trimmed, out.tidied);
    if (extra.length === 0 && removed <= MAX_REMOVED_SHARE) return { text: out.tidied.trim(), usedFallback: false };
    console.warn("[tidy] using fallback:", extra.length ? `added ${extra.slice(0, 10).join(", ")}` : `removed ${Math.round(removed * 100)}% of the words`);
  } catch (err) {
    console.error("[tidy] model failed, using fallback", err);
  }
  return { text: basicTidy(trimmed), usedFallback: true };
}

/** Everything the model may use, as one block. The honesty check compares the draft against exactly this text. */
export function renderSpeechInput(input: SpeechInput): string {
  const target = targetWords(input.minutes);
  const toneText = input.tone === "funny" ? "mostly funny" : input.tone === "heartfelt" ? "mostly heartfelt" : "balanced between funny and heartfelt";
  const stories = input.stories
    .map(
      (s, i) =>
        `Story ${i + 1}${s.starred ? " (starred: the organiser especially wants this one)" : ""}
From: ${s.contributor}${s.relationship ? `, ${s.relationship}` : ""}
Question they answered: ${s.question}
What they said:
"""
${s.text}
"""`,
    )
    .join("\n\n");
  return `THE SPEECH
Speaker (organiser): ${input.organiserName?.trim() || "[the speaker's name was not given]"}
Speaker's role: ${roleLabel(input.role, input.roleLabel)}
Honoree: ${input.honoree}
Partner: ${input.partner?.trim() || "[not given]"}
Wedding date: ${input.weddingDate ?? "[not given]"}
Tone: ${toneText}
Length: ${input.minutes} minutes, so aim for ${target} words in total across all four sections.
Credit contributors by name: ${input.creditContributors ? "yes" : "no"}

THE ORGANISER'S OWN WRITING (match this voice; do not reuse its content as a story unless it is clearly about the honoree):
"""
${input.voiceSample?.trim() || "[no sample given; write plainly and warmly]"}
"""

THE STORIES (${input.stories.length})
${stories}`;
}

function draftFeedback(sections: DraftSections, input: SpeechInput, inputsText: string): string[] {
  const problems: string[] = [];
  const target = targetWords(input.minutes);
  const wc = sectionsWordCount(sections);
  if (!withinLength(wc, target)) {
    problems.push(`The draft is ${wc} words but must be ${target} words (within 5%). ${wc > target ? "Cut" : "Add"} about ${Math.abs(wc - target)} words, ${wc > target ? "trimming" : "drawing more from"} the stories.`);
  }
  const names = unsupportedNames(Object.values(sections).join("\n"), inputsText);
  if (names.length) {
    problems.push(`These capitalised words do not appear anywhere in the inputs, so they may be invented: ${names.join(", ")}. Remove anything invented, or replace it with a [square bracket gap].`);
  }
  problems.push(...styleProblems(Object.values(sections).join("\n\n")));
  return problems;
}

/**
 * Generate a full draft, then check length and invented names. One corrective
 * retry with specific feedback; return the better of the two attempts.
 */
export async function generateDraft(input: SpeechInput): Promise<{ sections: DraftSections; warnings: string[] }> {
  const inputsText = renderSpeechInput(input);
  const first = await llm().json({ task: "draft", system: DRAFT_SYSTEM, prompt: inputsText, schema: SectionsSchema, effort: "high", maxTokens: 16000 });
  const firstProblems = draftFeedback(first, input, inputsText);
  if (firstProblems.length === 0) return { sections: first, warnings: [] };

  const retryPrompt = `${inputsText}

YOUR PREVIOUS DRAFT
${JSON.stringify(first, null, 2)}

FIX THESE PROBLEMS AND RETURN THE WHOLE DRAFT AGAIN
${firstProblems.map((p) => `- ${p}`).join("\n")}`;
  try {
    const second = await llm().json({ task: "draft-retry", system: DRAFT_SYSTEM, prompt: retryPrompt, schema: SectionsSchema, effort: "high", maxTokens: 16000 });
    const secondProblems = draftFeedback(second, input, inputsText);
    const better = secondProblems.length <= firstProblems.length ? { s: second, p: secondProblems } : { s: first, p: firstProblems };
    return { sections: better.s, warnings: better.p };
  } catch (err) {
    console.error("[draft] retry failed", err);
    return { sections: first, warnings: firstProblems };
  }
}

export async function regenerateSection(input: SpeechInput, current: DraftSections, key: SectionKey): Promise<DraftSections> {
  const prompt = `${renderSpeechInput(input)}

THE CURRENT DRAFT
${JSON.stringify(current, null, 2)}

REWRITE ONLY THIS SECTION: ${key}`;
  const out = await llm().json({ task: `section-${key}`, system: SECTION_SYSTEM, prompt, schema: SectionsSchema, effort: "high", maxTokens: 16000 });
  // Whatever the model did to the other sections, keep them exactly as the organiser left them.
  return { ...current, [key]: out[key] };
}

const FlagsSchema = z.object({
  flags: z.array(
    z.object({
      section: z.enum(["opening", "stories", "couple", "toast"]),
      quote: z.string(),
      category: z.string(),
      reason: z.string(),
    }),
  ),
});

export async function roomCheck(sections: DraftSections): Promise<RoomFlag[]> {
  const prompt = SECTION_KEYS.map((k) => `[${k}]\n${sections[k]}`).join("\n\n");
  const out = await llm().json({ task: "room-check", system: ROOM_CHECK_SYSTEM, prompt, schema: FlagsSchema, effort: "medium", maxTokens: 8000 });
  // Only keep flags we can point at: the quote must be found verbatim in its section (or another).
  const flags: RoomFlag[] = [];
  for (const f of out.flags) {
    const quote = f.quote.trim();
    if (!quote) continue;
    const section = sections[f.section].includes(quote) ? f.section : SECTION_KEYS.find((k) => sections[k].includes(quote));
    if (!section) continue;
    flags.push({ id: randomId(8), section, quote, reason: f.reason.trim(), category: f.category, status: "open" });
  }
  return flags;
}

const CardsSchema = z.object({
  cards: z.array(z.object({ section: z.enum(["opening", "stories", "couple", "toast"]), title: z.string(), bullets: z.array(z.string()) })),
});

export async function makeCueCards(sections: DraftSections): Promise<CueCard[]> {
  const prompt = SECTION_KEYS.map((k) => `[${k}]\n${sections[k]}`).join("\n\n");
  const out = await llm().json({ task: "cue-cards", system: CUE_CARD_SYSTEM, prompt, schema: CardsSchema, effort: "low", maxTokens: 6000 });
  return out.cards;
}
