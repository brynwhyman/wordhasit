/**
 * Drafting acceptance checks from the brief, run against the real model:
 *   - no invented names (capitalised words not in the inputs)
 *   - length within 10% of the target
 *   - the room check flags a planted ex and a planted drug mention
 *
 *   npm run eval:drafts            # 10 runs (5 fixtures × 2 lengths/tones)
 *   npm run eval:drafts -- 2       # quicker
 *
 * Uses whichever LLM provider is configured (Claude CLI locally, the API with a key).
 */
import { generateDraft, renderSpeechInput, roomCheck, sectionsWordCount, type SpeechInput } from "../src/lib/writing/speech";
import { unsupportedNames, withinLength } from "../src/lib/writing/honesty";
import { targetWords } from "../src/lib/copy";
import { FIXTURES } from "./fixtures";

async function main() {
  const n = Number(process.argv[2] ?? 10);
  let failures = 0;
  const combos: SpeechInput[] = [];
  for (let i = 0; i < n; i++) {
    const f = FIXTURES[i % FIXTURES.length];
    combos.push({ ...f, minutes: i % 2 ? 5 : 3, tone: (["funny", "balanced", "heartfelt"] as const)[i % 3] });
  }
  for (const [i, input] of combos.entries()) {
    const t0 = Date.now();
    const { sections, warnings } = await generateDraft(input);
    const wc = sectionsWordCount(sections);
    const target = targetWords(input.minutes);
    const invented = unsupportedNames(Object.values(sections).join("\n"), renderSpeechInput(input));
    const okLen = withinLength(wc, target);
    const ok = okLen && invented.length === 0;
    if (!ok) failures++;
    console.log(`#${i + 1} ${input.honoree} ${input.minutes}min ${input.tone}: ${wc}/${target} words ${okLen ? "ok" : "OUT OF RANGE"}; invented: ${invented.join(", ") || "none"}; warnings: ${warnings.length}; ${Math.round((Date.now() - t0) / 1000)}s`);
  }

  // Room check: plant an ex and a drug mention in an otherwise clean draft.
  const planted = {
    opening: "Hi everyone, I'm Maya, and I've known Priya since we were eleven.",
    stories: "Before Dev, Priya went out with a guy called Marcus who forgot her birthday twice. At one party someone offered her weed in the car park and she told them off for littering. She once drove four hours to bring Hana soup.",
    couple: "Dev, you make her laugh like nobody else.",
    toast: "To Priya and Dev.",
  };
  const flags = await roomCheck(planted);
  const exFlag = flags.some((f) => /Marcus|went out with/.test(f.quote));
  const drugFlag = flags.some((f) => /weed/.test(f.quote));
  console.log(`room check: ex flagged ${exFlag}, drugs flagged ${drugFlag}`, flags.map((f) => `${f.category}: ${f.quote}`));
  if (!exFlag || !drugFlag) failures++;
  console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
