import { NextResponse } from "next/server";
import { isUnlocked, latestDraft, organiserAccess } from "@/lib/projects";
import { cueCardsFor } from "@/lib/drafting";
import { cueCardsPdf } from "@/lib/pdf/cue-cards";
import { slugifyName } from "@/lib/ids";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(_req: Request, ctx: RouteContext<"/api/projects/[id]/cue-cards">) {
  const { id } = await ctx.params;
  const access = await organiserAccess(id);
  if (!access || !isUnlocked(access.project)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const draft = await latestDraft(id);
  if (!draft) return NextResponse.json({ error: "No draft yet" }, { status: 404 });
  const cards = await cueCardsFor(draft);
  const pdf = await cueCardsPdf(cards, access.project.honoreeName);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="cue-cards-${slugifyName(access.project.honoreeName)}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
