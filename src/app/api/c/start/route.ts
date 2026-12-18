import { allow } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { projectByToken } from "@/lib/projects";
import { isExpired } from "@/lib/contribute";
import { randomId } from "@/lib/ids";
import { track } from "@/lib/analytics";

const Body = z.object({ token: z.string().max(80), mode: z.enum(["talk", "type"]), visitor: z.string().max(64).optional() });

export async function POST(req: Request) {
  if (!(await allow("c-start", 30, 3600))) return NextResponse.json({ error: "Too many tries from this connection. Please wait a few minutes and try again." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const project = await projectByToken(parsed.data.token);
  if (!project || isExpired(project)) return NextResponse.json({ error: "This link has expired." }, { status: 404 });
  const db = await getDb();
  const id = randomId(24);
  await db.insert(schema.contributions).values({ id, projectId: project.id, mode: parsed.data.mode });
  await track("story_started", { projectId: project.id, distinctId: parsed.data.visitor ?? id, props: { mode: parsed.data.mode } });
  return NextResponse.json({ contributionId: id });
}
