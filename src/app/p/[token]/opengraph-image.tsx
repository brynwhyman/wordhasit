import { projectByToken } from "@/lib/projects";
import { matchbookCard, OG_SIZE } from "@/lib/og";
import { speechPhrase } from "@/lib/copy";
import { formatWeddingDate } from "@/lib/dates";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Word Has It: got a story?";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const project = await projectByToken(token);
  if (!project) return matchbookCard({ headline: "Got a story about them?" });
  const phrase = speechPhrase(project.role, project.honoreeName);
  const headline = `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}.`;
  const who = project.organiserName ? `${project.organiserName}'s collecting stories` : "Stories are being collected";
  const when = project.weddingDate ? ` for ${formatWeddingDate(project.weddingDate, "short")}` : "";
  return matchbookCard({ headline, sub: `${who}${when}, and yours will only take a couple of minutes.` });
}
