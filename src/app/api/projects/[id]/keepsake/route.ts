import { NextResponse } from "next/server";
import { organiserAccess } from "@/lib/projects";
import { keepsakeStories } from "@/lib/keepsake";
import { keepsakePdf } from "@/lib/pdf/keepsake";
import { slugifyName } from "@/lib/ids";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/projects/[id]/keepsake">) {
  const { id } = await ctx.params;
  const access = await organiserAccess(id);
  if (!access || !access.project.keepsakePaidAt) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const p = access.project;
  const { stories, people } = await keepsakeStories(p);
  const pdf = await keepsakePdf({ honoree: p.honoreeName, from: p.organiserName, stories, storyCount: stories.length, people });
  return new Response(new Uint8Array(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="word-has-it-${slugifyName(p.honoreeName)}.pdf"`, "cache-control": "private, no-store" },
  });
}
