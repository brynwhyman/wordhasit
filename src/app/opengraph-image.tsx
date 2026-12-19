import { matchbookCard, OG_SIZE } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Word Has It: get everyone in on your wedding speech.";

export default async function Image() {
  return matchbookCard({ headline: "Get everyone in on your wedding speech.", sub: "Their friends and family add stories with one link, and you turn them into your speech." });
}
