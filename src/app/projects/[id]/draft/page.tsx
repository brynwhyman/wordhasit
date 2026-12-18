import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOrganiser } from "@/lib/organiser-page";
import { isUnlocked } from "@/lib/projects";
import { targetWords, PRICES } from "@/lib/copy";
import { PageShell, SiteHeader } from "@/components/brand";
import { DraftEditor } from "@/components/organiser/draft-editor";
import { AwaitPayment } from "@/components/organiser/await-payment";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your draft", robots: { index: false, follow: false } };

export default async function DraftPage({ params, searchParams }: PageProps<"/projects/[id]/draft">) {
  const { id } = await params;
  const sp = await searchParams;
  const { project } = await requireOrganiser(id, `/projects/${id}/draft`);
  if (!isUnlocked(project)) {
    if (sp.paid) {
      return (
        <PageShell footer={false}>
          <div className="wrap page">
            <AwaitPayment />
          </div>
        </PageShell>
      );
    }
    redirect(`/projects/${project.id}/write`);
  }
  return (
    <PageShell
      footer={false}
      header={
        <SiteHeader
          right={
            <nav className="nav" aria-label="Project">
              <Link href={`/projects/${project.id}`}>Stories</Link>
            </nav>
          }
        />
      }
    >
      <div className="wrap page stack-xl">
        <DraftEditor projectId={project.id} target={targetWords(project.lengthMinutes ?? 3)} honoree={project.honoreeName} />
        <hr className="perf" />
        <section className="stack">
          <h2 className="display h2">Practise it out loud.</h2>
          <p>Read it through with a timer, then print cue cards so you&apos;re not reading from your phone on the day.</p>
          <Link className="btn" href={`/projects/${project.id}/rehearse`}>Rehearse with a timer</Link>
          <a className="btn2" href={`/api/projects/${project.id}/cue-cards`}>Download cue cards</a>
        </section>
        <hr className="perf" />
        <section className="stack">
          <h2 className="display h2">Next: a gift for {project.honoreeName}.</h2>
          <p>
            Give {project.honoreeName} every story their friends sent, beautifully laid out as a keepsake they can keep forever. It&apos;s {PRICES.keepsake.label}, once.
          </p>
          <Link className="btn2" href={`/projects/${project.id}/keepsake`}>{project.keepsakePaidAt ? "Open the keepsake" : "See the keepsake"}</Link>
        </section>
      </div>
    </PageShell>
  );
}
