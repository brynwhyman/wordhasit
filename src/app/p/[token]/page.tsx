import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projectByToken } from "@/lib/projects";
import { contributorView, isExpired } from "@/lib/contribute";
import { ContributorFlow } from "@/components/contributor/flow";
import { speechPhrase, possessive } from "@/lib/copy";
import { formatWeddingDate } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/p/[token]">): Promise<Metadata> {
  const { token } = await params;
  const project = await projectByToken(token);
  if (!project) return { title: "Word Has It", robots: { index: false, follow: false } };
  const phrase = speechPhrase(project.role, project.honoreeName);
  const title = `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}. Got a story?`;
  const who = project.organiserName ? `${project.organiserName}'s` : "They're";
  const when = project.weddingDate ? ` for ${formatWeddingDate(project.weddingDate, "short")}` : "";
  return {
    title: { absolute: title },
    description: `${who} collecting stories about ${project.honoreeName}${when}, and yours will only take a couple of minutes.`,
    robots: { index: false, follow: false, nocache: true },
    openGraph: { title, description: `Leave a story about ${project.honoreeName} for ${possessive(project.honoreeName)} wedding speech.` },
  };
}

export default async function ContributorPage({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  const project = await projectByToken(token);
  if (!project) notFound();
  if (isExpired(project)) {
    return (
      <main className="wrap page stack-lg">
        <h1 className="display h1 overprint">This link has expired.</h1>
        <p>Whoever sent it didn&apos;t save it in time, so it closed after a week. If you know who it was, ask them for a fresh one.</p>
        <Link className="btn" href="/">See what Word Has It is</Link>
      </main>
    );
  }
  return <ContributorFlow {...contributorView(project)} />;
}
