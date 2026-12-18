import { keepsakeByToken } from "@/lib/keepsake";
import { matchbookCard, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Word Has It keepsake";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await keepsakeByToken(token);
  if (!p) return matchbookCard({ headline: "Word has it…" });
  return matchbookCard({ headline: `Word has it, ${p.honoreeName}…`, sub: `The stories ${p.honoreeName}'s friends sent for the wedding speech.` });
}
