import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { schema } from "@/lib/db";
import { openContribution } from "@/lib/contribution-access";
import { questionsFor } from "@/lib/copy";
import { track } from "@/lib/analytics";

const Body = z.object({
  name: z.string().trim().min(1).max(60),
  relationship: z.string().trim().max(80).optional().default(""),
  answers: z.array(z.object({ questionKey: z.string().max(40), text: z.string().max(8000) })).max(10),
  visitor: z.string().max(64).optional(),
});

/** Nothing reaches the organiser until this is called. */
export async function POST(req: Request, ctx: RouteContext<"/api/c/[cid]/submit">) {
  const { cid } = await ctx.params;
  const open = await openContribution(cid);
  if (!open) return NextResponse.json({ error: "not found" }, { status: 404 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Add your name so they know who it's from." }, { status: 400 });
  const { db, contribution, project } = open;
  if (contribution.submittedAt) return NextResponse.json({ ok: true });

  const questions = questionsFor(project.role, project.honoreeName, project.partnerName);
  const existing = await db.query.answers.findMany({ where: eq(schema.answers.contributionId, cid) });
  let count = 0;
  for (const q of questions) {
    const incoming = parsed.data.answers.find((a) => a.questionKey === q.key);
    const text = incoming?.text.trim() ?? "";
    const prev = existing.find((a) => a.questionKey === q.key);
    if (prev) {
      // Keep the tidied version as-is; store the contributor's edit only if they changed it.
      const base = (prev.tidiedText ?? "").trim();
      await db
        .update(schema.answers)
        .set({ editedText: text === base ? null : text, updatedAt: new Date() })
        .where(and(eq(schema.answers.id, prev.id), eq(schema.answers.contributionId, cid)));
      // Still being written out: it will arrive once processing finishes.
      if (text || prev.status === "processing") count++;
    } else if (text) {
      await db.insert(schema.answers).values({ contributionId: cid, questionKey: q.key, questionText: q.text, status: "typed", tidiedText: text });
      count++;
    }
  }
  if (count === 0) return NextResponse.json({ error: "Answer at least one question before sending." }, { status: 400 });

  await db
    .update(schema.contributions)
    .set({ name: parsed.data.name, relationship: parsed.data.relationship || null, submittedAt: new Date() })
    .where(eq(schema.contributions.id, cid));
  await track("story_submitted", { projectId: project.id, distinctId: parsed.data.visitor ?? cid, props: { mode: contribution.mode, answers: count } });
  return NextResponse.json({ ok: true });
}
