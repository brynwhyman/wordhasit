import { NextResponse, after } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { isUnlocked, latestDraft, organiserAccess } from "@/lib/projects";
import { allowKey } from "@/lib/rate-limit";
import { claimJob, decideFlag, jobRunning, recheckRoom, runFullDraft, runSectionRewrite, saveEdits } from "@/lib/drafting";
import type { Draft, Project } from "@/lib/db/schema";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function view(project: Project, draft: Draft | null) {
  return {
    working: jobRunning(project),
    error: project.draftJobError,
    draft: draft ? { id: draft.id, version: draft.version, sections: draft.sections, flags: draft.flags } : null,
  };
}

async function load(ctx: RouteContext<"/api/projects/[id]/draft">) {
  const { id } = await ctx.params;
  const access = await organiserAccess(id);
  if (!access) return null;
  return access.project;
}

export async function GET(_req: Request, ctx: RouteContext<"/api/projects/[id]/draft">) {
  const project = await load(ctx);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!isUnlocked(project)) return NextResponse.json({ error: "Locked" }, { status: 402 });
  return NextResponse.json(view(project, await latestDraft(project.id)));
}

const Section = z.enum(["opening", "stories", "couple", "toast"]);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("generate"), fresh: z.boolean().optional() }),
  z.object({ action: z.literal("section"), section: Section }),
  z.object({ action: z.literal("save"), version: z.number(), sections: z.object({ opening: z.string().max(20000), stories: z.string().max(20000), couple: z.string().max(20000), toast: z.string().max(20000) }) }),
  z.object({ action: z.literal("flag"), flagId: z.string(), decision: z.enum(["keep", "cut"]) }),
  z.object({ action: z.literal("recheck") }),
]);

export async function POST(req: Request, ctx: RouteContext<"/api/projects/[id]/draft">) {
  const project = await load(ctx);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!isUnlocked(project)) return NextResponse.json({ error: "Locked" }, { status: 402 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const body = parsed.data;
  const draft = await latestDraft(project.id);
  // Each new version costs a model call, so cap them per project per day. Far above what a real person needs.
  const costly = (body.action === "generate" && (!draft || body.fresh)) || body.action === "section" || body.action === "recheck";
  if (costly && !(await allowKey(`draft:${project.id}`, 15, 86_400))) {
    return NextResponse.json({ error: "You've asked for a lot of new versions today. Edit this one by hand, or try again tomorrow." }, { status: 429 });
  }

  if (body.action === "generate" || body.action === "section") {
    if (body.action === "generate" && draft && !body.fresh) return NextResponse.json(view(project, draft));
    if (body.action === "section" && !draft) return NextResponse.json({ error: "No draft yet" }, { status: 409 });
    if (!(await claimJob(project.id))) return NextResponse.json({ ...view(project, draft), working: true }, { status: 202 });
    after(() => (body.action === "section" ? runSectionRewrite(project.id, body.section) : runFullDraft(project.id)));
    return NextResponse.json({ working: true, error: null, draft: draft ? view(project, draft).draft : null }, { status: 202 });
  }

  if (!draft) return NextResponse.json({ error: "No draft yet" }, { status: 409 });
  if (jobRunning(project)) return NextResponse.json({ error: "We're still writing. Give it a moment." }, { status: 409 });

  let next = draft;
  if (body.action === "save") {
    if (body.version !== draft.version) return NextResponse.json({ error: "This draft changed in another tab. Reload to see the latest." }, { status: 409 });
    next = await saveEdits(draft, body.sections);
  } else if (body.action === "flag") {
    next = await decideFlag(draft, body.flagId, body.decision);
  } else if (body.action === "recheck") {
    next = await recheckRoom(draft);
  }
  const db = await getDb();
  const fresh = (await db.query.projects.findFirst({ where: eq(schema.projects.id, project.id) }))!;
  return NextResponse.json(view(fresh, next));
}
