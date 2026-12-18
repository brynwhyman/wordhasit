import { NextResponse } from "next/server";
import { keepsakeByToken, keepsakeStories } from "@/lib/keepsake";
import { keepsakePdf } from "@/lib/pdf/keepsake";
import { slugifyName } from "@/lib/ids";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/k/[token]/pdf">) {
  const { token } = await ctx.params;
  const p = await keepsakeByToken(token);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { stories, people } = await keepsakeStories(p);
  const pdf = await keepsakePdf({ honoree: p.honoreeName, from: p.organiserName, stories, storyCount: stories.length, people });
  return new Response(new Uint8Array(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="word-has-it-${slugifyName(p.honoreeName)}.pdf"`, "cache-control": "private, no-store", "x-robots-tag": "noindex" },
  });
}
