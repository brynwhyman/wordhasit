import { allow } from "@/lib/rate-limit";
import { NextResponse, after } from "next/server";
import { and, eq } from "drizzle-orm";
import { schema } from "@/lib/db";
import { openContribution } from "@/lib/contribution-access";
import { processAnswer } from "@/lib/contribute";
import { questionsFor } from "@/lib/copy";
import { audioKey, storage } from "@/lib/storage";

export const maxDuration = 120;

const MAX_BYTES = 4 * 1024 * 1024; // under Vercel's 4.5 MB request limit; a 4-minute answer at 32 kbps is about 1 MB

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

  const mime = (audio.type || "audio/webm").slice(0, 80);
  const body = Buffer.from(await audio.arrayBuffer());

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
