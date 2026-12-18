import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOrganiser } from "@/lib/organiser-page";
import { isUnlocked, latestDraft } from "@/lib/projects";
import { PageShell } from "@/components/brand";
import { Rehearse } from "@/components/organiser/rehearse";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rehearse", robots: { index: false, follow: false } };

export default async function RehearsePage({ params }: PageProps<"/projects/[id]/rehearse">) {
  const { id } = await params;
  const { project } = await requireOrganiser(id, `/projects/${id}/rehearse`);
  const draft = isUnlocked(project) ? await latestDraft(project.id) : null;
  if (!draft) redirect(`/projects/${project.id}/draft`);
  const text = [draft.sections.opening, draft.sections.stories, draft.sections.couple, draft.sections.toast].map((s) => s.trim()).join("\n\n");
  return (
    <PageShell footer={false}>
      <div className="wrap page stack-lg">
        <Link href={`/projects/${project.id}/draft`} className="small">Back to the draft</Link>
        <h1 className="display h1">Read it out loud.</h1>
        <p>Start the timer and read at the pace you&apos;d use in the room. The screen stays on while the timer runs.</p>
        <Rehearse text={text} targetMinutes={project.lengthMinutes ?? 3} />
      </div>
    </PageShell>
  );
}
