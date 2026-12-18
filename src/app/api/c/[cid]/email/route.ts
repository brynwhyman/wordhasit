import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { schema } from "@/lib/db";
import { openContribution } from "@/lib/contribution-access";

/** Opt in to the single post-wedding email. Used for nothing else. */
export async function POST(req: Request, ctx: RouteContext<"/api/c/[cid]/email">) {
  const { cid } = await ctx.params;
  const open = await openContribution(cid);
  if (!open) return NextResponse.json({ error: "not found" }, { status: 404 });
  const parsed = z.object({ email: z.string().trim().email().max(200) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
  await open.db.update(schema.contributions).set({ email: parsed.data.email.toLowerCase() }).where(eq(schema.contributions.id, cid));
  return NextResponse.json({ ok: true });
}
