import { allow, allowKey } from "@/lib/rate-limit";
import { NextResponse, after } from "next/server";
import { and, eq } from "drizzle-orm";
import { schema } from "@/lib/db";
import { openContribution } from "@/lib/contribution-access";
import { processAnswer } from "@/lib/contribute";
import { questionsFor } from "@/lib/copy";
import { audioKey, storage } from "@/lib/storage";

export const maxDuration = 120;

const AUDIO_TYPES = new Set(["audio/webm", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/ogg", "audio/mpeg", "audio/wav"]);
/** Check the file's own signature rather than trusting the type the browser sent. */
function looksLikeAudio(b: Buffer): boolean {
  if (b.length < 12) return false;
  const ascii = (start: number, end: number) => b.toString("latin1", start, end);
  return (
    (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) || // WebM / Matroska
    ascii(4, 8) === "ftyp" || // MP4 / M4A
    ascii(0, 4) === "OggS" ||
    ascii(0, 4) === "RIFF" || // WAV
    ascii(0, 3) === "ID3" ||
    (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) // MPEG or ADTS AAC frame
  );
}

const MAX_BYTES = 3 * 1024 * 1024; // a 4-minute answer is about 1 MB at 32 kbps; Safari may record AAC at up to about 2 MB

/** Upload one spoken answer the moment the contributor taps done. Re-recording replaces the previous take. */
export async function POST(req: Request, ctx: RouteContext<"/api/c/[cid]/answers">) {
  const { cid } = await ctx.params;
  if (!(await allow("c-answer", 60, 3600))) return NextResponse.json({ error: "Too many tries from this connection. Please wait a few minutes and try again." }, { status: 429 });
  const open = await openContribution(cid);
  if (!open) return NextResponse.json({ error: "not found" }, { status: 404 });
  const { db, contribution, project } = open;
  if (contribution.submittedAt) return NextResponse.json({ error: "already sent" }, { status: 409 });

  const form = await req.formData().catch(() => null);
  const questionKey = String(form?.get("questionKey") ?? "");
  const audio = form?.get("audio");
  const durationMs = Number(form?.get("durationMs") ?? 0) || null;
  const question = questionsFor(project.role, project.honoreeName, project.partnerName).find((q) => q.key === questionKey);
  if (!question || !(audio instanceof Blob)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  if (audio.size === 0 || audio.size > MAX_BYTES) return NextResponse.json({ error: "That recording is too long or empty." }, { status: 413 });

  // Each recording costs money to transcribe and tidy, so cap them per link and
  // across the whole site per day, whatever IP addresses the requests come from.
  // Typed answers cost nothing and stay open.
  const capped = "We've had a lot of recordings today. Please type this answer instead.";
  if (!(await allowKey(`answers:${project.id}`, 150, 86_400))) return NextResponse.json({ error: capped }, { status: 429 });
  if (!(await allowKey("answers:all", 1500, 86_400))) return NextResponse.json({ error: capped }, { status: 429 });

  // Only audio from the browser's recorder. The type is the browser's claim, so we keep just the base type.
  const mime = (audio.type || "audio/webm").split(";")[0].trim().toLowerCase();
  if (!AUDIO_TYPES.has(mime)) return NextResponse.json({ error: "That recording format isn't supported." }, { status: 415 });
  const body = Buffer.from(await audio.arrayBuffer());
  if (!looksLikeAudio(body)) return NextResponse.json({ error: "That recording format isn't supported." }, { status: 415 });

  // Replace any earlier take for this question.
  const old = await db.query.answers.findMany({
    where: and(eq(schema.answers.contributionId, cid), eq(schema.answers.questionKey, questionKey)),
  });
  const [answer] = await db
    .insert(schema.answers)
    .values({ contributionId: cid, questionKey, questionText: question.text, status: "processing", audioMime: mime, durationMs })
    .returning();
  const key = audioKey(project.id, cid, answer.id, mime);
  await storage().put(key, body, mime);
  await db.update(schema.answers).set({ audioKey: key }).where(eq(schema.answers.id, answer.id));
  for (const o of old) await db.delete(schema.answers).where(eq(schema.answers.id, o.id));

  after(() => processAnswer(answer.id));
  return NextResponse.json({ answerId: answer.id });
}
