import { guide } from "@/lib/content";
import { matchbookCard, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Word Has It guide";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const g = guide((await params).slug);
  return matchbookCard({ headline: g?.title ?? "Wedding speech guides", sub: g?.description });
}
