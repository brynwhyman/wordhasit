import { allow } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { track } from "@/lib/analytics";
import { projectByToken } from "@/lib/projects";

/** The few events only the browser can see. Keyed by public contributor token, never by internal ids. */
const Body = z.object({
  name: z.enum(["contributor_page_opened", "start_your_own_clicked", "tool_message_generated", "tool_converted"]),
  token: z.string().max(80).optional(),
  visitor: z.string().max(64).optional(),
  props: z.record(z.string(), z.union([z.string().max(200), z.number(), z.boolean()])).optional(),
});

export async function POST(req: Request) {
  if (!(await allow("events", 300, 3600))) return NextResponse.json({ ok: false }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const project = parsed.data.token ? await projectByToken(parsed.data.token) : null;
  await track(parsed.data.name, { projectId: project?.id ?? null, distinctId: parsed.data.visitor ?? null, props: parsed.data.props ?? {} });
  return NextResponse.json({ ok: true });
}
