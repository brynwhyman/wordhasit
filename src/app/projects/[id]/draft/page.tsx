import { confirmCheckout } from "@/lib/payments";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOrganiser } from "@/lib/organiser-page";
import { isUnlocked, loadStories } from "@/lib/projects";
import { targetWords, questionsFor } from "@/lib/copy";
import { visitorPricing } from "@/lib/visitor-pricing";
import { PageShell, SiteHeader } from "@/components/brand";
import { DraftEditor } from "@/components/organiser/draft-editor";
import { AwaitPayment } from "@/components/organiser/await-payment";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your draft", robots: { index: false, follow: false } };

export default async function DraftPage({ params, searchParams }: PageProps<"/projects/[id]/draft">) {
  const { id } = await params;
  const sp = await searchParams;
  const { project } = await requireOrganiser(id, `/projects/${id}/draft`);
  if (!isUnlocked(project) && typeof sp.session_id === "string" && (await confirmCheckout(sp.session_id, project.id))) {
    redirect(`/projects/${project.id}/draft`);
  }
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
  const { stories } = await loadStories(project.id);
  const questions = questionsFor(project.role, project.honoreeName, project.partnerName);
  const used = stories.filter((s) => !s.skipped).sort((a, b) => Number(b.starred) - Number(a.starred));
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
        {used.length > 0 && (
          <details className="details">
            <summary>Read the stories you&apos;re writing from ({used.length})</summary>
            <div className="stack" style={{ marginTop: 12 }}>
              <p className="soft">These are their own words, so you can borrow a line exactly as they said it.</p>
              {used.map((s) => (
                <div key={s.id} className="napkin">
                  <span className="napkin-q">{questions.find((q) => q.key === s.questionKey)?.text ?? ""}</span>
                  <p className="story-text">{s.text}</p>
                  <p className="label napkin-by">{s.contributor.name ?? "No name left"}{s.contributor.relationship ? `, ${s.contributor.relationship}` : ""}{s.starred ? " · Starred" : ""}</p>
                </div>
              ))}
            </div>
          </details>
        )}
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
            Give {project.honoreeName} every story their friends sent, beautifully laid out as a keepsake they can keep forever. It&apos;s {(await visitorPricing()).keepsake.label}, once.
          </p>
          <Link className="btn2" href={`/projects/${project.id}/keepsake`}>{project.keepsakePaidAt ? "Open the keepsake" : "See the keepsake"}</Link>
        </section>
      </div>
    </PageShell>
  );
}
