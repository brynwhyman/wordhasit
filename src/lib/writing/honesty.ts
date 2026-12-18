/**
 * Deterministic guards around the model. These never call an LLM, so the
 * honesty rules hold even if a prompt regresses.
 */

const FILLERS = new Set(["um", "umm", "uh", "uhh", "er", "erm", "ah", "hmm", "mm", "mhm"]);

function normWord(w: string): string {
  return w.toLowerCase().replace(/[’`]/g, "'").replace(/^'+|'+$/g, "");
}

export function words(text: string): string[] {
  return (text.match(/[\p{L}\p{N}'’]+/gu) ?? []).map(normWord).filter(Boolean);
}

/**
 * Words in the tidied text that the contributor never said. "[unclear]" is
 * allowed. Contractions count as different words on purpose: the tidy-up is
 * told to keep the speaker's own wording.
 */
export function addedWords(raw: string, tidied: string): string[] {
  const said = new Set(words(raw));
  const extra: string[] = [];
  for (const w of words(tidied.replace(/\[unclear\]/gi, " "))) {
    if (!said.has(w)) extra.push(w);
  }
  return [...new Set(extra)];
}

/** Fallback when the model's tidy-up adds anything: strip fillers and stutters, keep every other word. */
export function basicTidy(raw: string): string {
  const tokens = raw.replace(/\s+/g, " ").trim().split(" ");
  const out: string[] = [];
  for (const tok of tokens) {
    const bare = normWord(tok.replace(/[^\p{L}\p{N}'’]/gu, ""));
    if (FILLERS.has(bare)) {
      // Keep any punctuation the filler carried, e.g. "um," at a clause end.
      const punct = tok.replace(/[\p{L}\p{N}'’]/gu, "");
      if (/[.!?]/.test(punct) && out.length) out[out.length - 1] = out[out.length - 1].replace(/[,;:]?$/, punct.replace(/[^.!?]/g, ""));
      continue;
    }
    const prev = out.length ? normWord(out[out.length - 1].replace(/[^\p{L}\p{N}'’]/gu, "")) : null;
    if (prev && prev === bare && bare.length > 0) continue; // "I I went" -> "I went"
    out.push(tok);
  }
  let text = out.join(" ").replace(/\s+([,.!?;:])/g, "$1").replace(/,\s*,/g, ",").trim();
  text = text.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_m, p, c: string) => p + c.toUpperCase());
  if (text && !/[.!?]$/.test(text)) text += ".";
  return text;
}

/** Words we expect at the start of sentences or as common capitalised words, never treated as names. */
const COMMON_CAPS = new Set(
  (
    "i a an the and but so or if when then there here this that these those it its it's he she they we you your our my me him her them his hers their " +
    "good evening morning afternoon hello hi everyone ladies gentlemen thank thanks please raise to cheers so well now also because what who how why where " +
    "mum mom dad mother father grandma grandpa nan auntie aunt uncle brother sister" +
    " monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december " +
    "christmas easter god oh yes no not one two three four five six seven eight nine ten first last after before during since until while " +
    "as at by for from in of on with without about into over under again all any each every few more most other some such only own same than too very can will just don't should"
  ).split(/\s+/),
);

/**
 * Capitalised words in the draft that don't appear anywhere in the inputs.
 * A cheap check for invented names. Gaps in [square brackets] are ignored, and
 * so are words only ever capitalised because they start a sentence (otherwise
 * every "Stopping…" or "According…" looks like a name). The trade-off: an
 * invented name that only ever appears at the start of a sentence is missed.
 */
export function unsupportedNames(draft: string, inputs: string): string[] {
  const known = new Set(words(inputs));
  const cleaned = draft.replace(/\[[^\]]*\]/g, " ");
  const found = new Set<string>();
  const re = /(^|[^\p{L}])(\p{Lu}[\p{L}'’-]+)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned))) {
    const raw = m[2].replace(/'s$|’s$/i, "");
    const w = normWord(raw);
    if (!w || COMMON_CAPS.has(w) || known.has(w) || /^i['’]/i.test(raw)) continue;
    const before = cleaned.slice(0, m.index + m[1].length).replace(/["“‘'(\s]+$/, "");
    const sentenceStart = before === "" || /[.!?:;—–-]$/.test(before) || /\n$/.test(cleaned.slice(0, m.index + m[1].length));
    if (sentenceStart) continue;
    found.add(raw);
  }
  return [...found];
}

export function withinLength(wordCount: number, target: number, tolerance = 0.1): boolean {
  return Math.abs(wordCount - target) <= target * tolerance;
}

/** Remove one exact quote from a section, tidying the space it leaves. */
export function cutQuote(text: string, quote: string): string {
  const i = text.indexOf(quote);
  if (i < 0) return text;
  return (text.slice(0, i) + text.slice(i + quote.length)).replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").replace(/ +([,.!?])/g, "$1").trim();
}
