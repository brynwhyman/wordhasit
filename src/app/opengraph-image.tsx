import { matchbookCard, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Word Has It: the best stories about them aren't yours.";

export default async function Image() {
  return matchbookCard({ headline: "The best stories about them aren't yours.", sub: "Collect them with one link, and turn them into your speech." });
}
