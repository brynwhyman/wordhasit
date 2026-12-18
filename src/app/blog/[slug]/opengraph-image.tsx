import { post } from "@/lib/content";
import { matchbookCard, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Word Has It blog";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = post((await params).slug);
  return matchbookCard({ headline: p?.title ?? "The Word Has It blog", sub: p?.description });
}
