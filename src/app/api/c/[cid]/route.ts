import { NextResponse, after } from "next/server";
import { eq } from "drizzle-orm";
import { schema } from "@/lib/db";
import { openContribution } from "@/lib/contribution-access";
import { processAnswer } from "@/lib/contribute";

export const maxDuration = 120;

const STUCK_MS = 90_000;

/**
 * Status for the review screen. Never a live transcript: only text for answers
 * that have finished, tidied plus the exact words so the contributor can pick. Re-queues anything stuck in processing,
 * because background work after a response is best-effort.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/c/[cid]">) {
  const { cid } = await ctx.params;
  const open = await openContribution(cid);
  if (!open) return NextResponse.json({ error: "not found" }, { status: 404 });
  const { db, contribution } = open;
  const answers = await db.query.answers.findMany({ where: eq(schema.answers.contributionId, cid) });
  const now = Date.now();
  for (const a of answers) {
    if (a.status === "processing" && now - a.updatedAt.getTime() > STUCK_MS) {
      await db.update(schema.answers).set({ updatedAt: new Date() }).where(eq(schema.answers.id, a.id));
      after(() => processAnswer(a.id));
    }
  }
  return NextResponse.json({
    submitted: !!contribution.submittedAt,
    name: contribution.name,
    relationship: contribution.relationship,
    answers: answers.map((a) => ({
      questionKey: a.questionKey,
      status: a.status,
      text: a.status === "processing" ? null : (a.editedText ?? a.tidiedText ?? ""),
      // Their own words before tidying, so they can choose to send exactly what they said.
      exact: a.status === "ready" ? (a.rawTranscript ?? null) : null,
    })),
  });
}
