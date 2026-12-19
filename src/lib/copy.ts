/**
 * Role-aware wording shared by the homepage form, the free tools, the
 * contributor page and the nudge generator. Pure functions, safe on client
 * and server.
 */
import type { Role } from "./db/schema";

export const ROLES: { value: Role; label: string }[] = [
  { value: "maid-of-honour", label: "Maid of honour" },
  { value: "best-man", label: "Best man" },
  { value: "parent", label: "Parent" },
  { value: "sibling", label: "Sibling" },
  { value: "friend", label: "Friend" },
  { value: "other", label: "Other" },
];

export const ROLE_LABEL: Record<Role, string> = Object.fromEntries(ROLES.map((r) => [r.value, r.label])) as Record<Role, string>;

/** The speaker's role in words, using what they typed when they picked "Other". */
export function roleLabel(role: Role, custom?: string | null): string {
  if (role === "other") return custom?.trim() || "Friend of the couple";
  return ROLE_LABEL[role];
}

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && ROLES.some((r) => r.value === v);
}

export function possessive(name: string): string {
  const n = name.trim();
  if (!n) return "their";
  return /s$/i.test(n) ? `${n}'` : `${n}'s`;
}

/** "Priya's maid of honour speech" / "a speech at Priya's wedding" */
export function speechPhrase(role: Role, honoree: string): string {
  const nm = honoree.trim() || "them";
  switch (role) {
    case "maid-of-honour":
      return `${possessive(nm)} maid of honour speech`;
    case "best-man":
      return `${possessive(nm)} best man speech`;
    case "parent":
      return `a parent's speech at ${possessive(nm)} wedding`;
    case "sibling":
      return `a speech at my sibling ${possessive(nm)} wedding`;
    default:
      return `a speech at ${possessive(nm)} wedding`;
  }
}

export function shortLink(appUrl: string, token: string): string {
  return `${appUrl.replace(/^https?:\/\//, "")}/p/${token}`;
}

/** The group-chat message that writes itself on the homepage and in the free tool, up to the link. */
export function inviteIntro(opts: { role: Role; honoree: string; late?: boolean }): string {
  const nm = opts.honoree.trim() || "them";
  const what =
    opts.role === "maid-of-honour"
      ? `the maid of honour speech for ${nm}`
      : opts.role === "best-man"
        ? `the best man speech for ${nm}`
        : opts.role === "parent"
          ? `a speech at ${possessive(nm)} wedding as their parent`
          : `a speech at ${possessive(nm)} wedding`;
  if (opts.late) {
    return `Hey, I'm giving ${what} this week and I'd really love a story from you. Funny, sweet or mildly embarrassing all work, and it only takes a couple of minutes:`;
  }
  return `Hey all, I'm giving ${what} and I'd love your help. If you've got a story, whether it's funny, sweet or mildly embarrassing, could you add it here? It only takes a couple of minutes:`;
}

export const MAX_INVITE_INTRO = 600;

/** The whole message. A custom intro, if the organiser wrote one, replaces ours; the link always goes last. */
export function inviteMessage(opts: { role: Role; honoree: string; link: string; late?: boolean; intro?: string | null }): string {
  const intro = opts.intro?.trim() || inviteIntro(opts);
  return `${intro} ${opts.link}`;
}

export type Question = { key: string; text: string; hint: string };

/** Three questions per role. Names rather than pronouns, so we never need to ask about gender. */
export function questionsFor(role: Role, honoree: string, partner?: string | null): Question[] {
  const nm = honoree.trim() || "them";
  const couple = partner?.trim() ? `${nm} and ${partner.trim()}` : nm;
  const so: Question = {
    key: "so-them",
    text: `Tell us a story that's so ${nm}.`,
    hint: "The kind of story everyone who knows them would recognise straight away.",
  };
  const now: Question = {
    key: "say-now",
    text: `What would you say to ${couple} now?`,
    hint: "Talk to them as if they were standing right in front of you.",
  };
  if (role === "parent") {
    return [
      { key: "know", text: `How do you know ${nm}?`, hint: "Start wherever you like. A minute is plenty." },
      { key: "growing-up", text: `What's a story about ${nm} growing up?`, hint: "Something you were there for, or something you've heard told a hundred times." },
      now,
    ];
  }
  if (role === "sibling") {
    return [
      { key: "know", text: `How do you know ${nm}?`, hint: "Start wherever you like. A minute is plenty." },
      so,
      now,
    ];
  }
  return [
    { key: "meet", text: `How did you and ${nm} meet?`, hint: "Start wherever you like. A minute is plenty." },
    so,
    now,
  ];
}

/** A rotating set of nudges for the group chat. Counter-based so "Nudge the group" gives something fresh each tap. */
export function nudgeMessage(opts: {
  n: number;
  count: number;
  names: string[];
  honoree: string;
  link: string;
  daysLeft: number | null;
}): string {
  const { count, names, honoree, link, daysLeft } = opts;
  const nm = honoree.trim() || "them";
  const who =
    names.length === 0
      ? ""
      : names.length === 1
        ? `${names[0]} has`
        : names.length === 2
          ? `${names[0]} and ${names[1]} have`
          : `${names[0]}, ${names[1]} and ${names.length - 2} other${names.length - 2 === 1 ? "" : "s"} have`;
  const countWords = ["No stories", "One story", "Two stories", "Three stories", "Four stories", "Five stories", "Six stories", "Seven stories", "Eight stories", "Nine stories", "Ten stories"];
  const countText = count <= 10 ? countWords[count] : `${count} stories`;
  const when = daysLeft !== null && daysLeft >= 0 ? (daysLeft <= 1 ? " The wedding is almost here." : ` There are ${daysLeft} days to go.`) : "";
  const options = [
    count > 0
      ? `${countText} ${count === 1 ? "is" : "are"} in for ${possessive(nm)} speech, and ${who} already sent something.${when} If you haven't added yours yet, it only takes a couple of minutes: ${link}`
      : `I'm still collecting stories about ${nm}, and I'd love one from you.${when} It only takes a couple of minutes: ${link}`,
    `Quick reminder about the stories for ${nm}. Even one line helps, and you can just talk instead of typing: ${link}`,
    `If you've been meaning to send a story about ${nm}, now's a great time.${when} Here's the link again: ${link}`,
    count > 2
      ? `The stories about ${nm} are getting good. If you know one that should be in the speech, add it here before I start writing: ${link}`
      : `I'm about to start writing ${possessive(nm)} speech. If there's a story you think should be in it, add it here: ${link}`,
  ];
  return options[opts.n % options.length];
}

export const LENGTHS = [3, 4, 5] as const;
export const TONES = [
  { value: "funny", label: "Mostly funny" },
  { value: "balanced", label: "Balanced" },
  { value: "heartfelt", label: "Mostly heartfelt" },
] as const;

export const WORDS_PER_MINUTE = 130;

export function targetWords(minutes: number): number {
  return Math.round(minutes * WORDS_PER_MINUTE);
}

export function countWords(text: string): number {
  return (text.match(/[A-Za-z0-9\u00C0-\u024F'’]+/g) ?? []).length;
}

export const LATE_DAYS = 7;
export const MIN_STORIES = 3;
export const MIN_STORIES_LATE = 2;

export const PRICES = {
  speech: { cents: 3900, label: "$39" },
  keepsake: { cents: 2900, label: "$29" },
} as const;

/** The free tool's message: no link, replies come back to the chat (until they turn it into a link). */
export function askMessage(opts: { role: Role; honoree: string; audience: "group" | "one"; late: boolean }): string {
  const nm = opts.honoree.trim() || "them";
  const what =
    opts.role === "maid-of-honour" ? `the maid of honour speech for ${nm}` : opts.role === "best-man" ? `the best man speech for ${nm}` : `a speech at ${possessive(nm)} wedding`;
  const when = opts.late ? " this week" : "";
  if (opts.audience === "one") {
    return `Hey, I'm giving ${what}${when} and you know ${nm} better than almost anyone. Could you send me one story that's so ${nm}? A voice note is perfect, and funny, sweet or mildly embarrassing all work.`;
  }
  return `Hey all, I'm giving ${what}${when} and I'd love your help. Could you each send me a story about ${nm}? How you met, something that's so ${nm}, or what you'd say to them now. Voice notes are great, and funny, sweet or mildly embarrassing all work.`;
}

/** Extra prompts for the speech-questions tool, beyond the three we ask contributors. */
export function extraQuestions(role: Role, honoree: string): string[] {
  const nm = honoree.trim() || "them";
  const family = [`What was ${nm} like as a child?`, `What's a family story about ${nm} that still gets told?`, `How has ${nm} changed since meeting their partner?`];
  const friends = [
    `When did you realise ${nm} was serious about their partner?`,
    `What's something ${nm} is weirdly good at?`,
    `What does ${nm} always do that drives you mad, in a nice way?`,
    `When has ${nm} turned up for you when it mattered?`,
    `What's the best advice ${nm} has ever given you?`,
  ];
  return role === "parent" || role === "sibling" ? [...family, ...friends.slice(0, 2)] : [...friends, family[1]];
}
