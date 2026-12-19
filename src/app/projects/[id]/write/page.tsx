import type { Metadata } from "next";
import Link from "next/link";
import { requireOrganiser } from "@/lib/organiser-page";
import { isUnlocked, loadStories, minStoriesFor } from "@/lib/projects";
import { visitorPricing } from "@/lib/visitor-pricing";
import { PageShell } from "@/components/brand";
import { VoiceForm } from "@/components/organiser/voice-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Now it's time to write", robots: { index: false, follow: false } };

export default async function Write({ params, searchParams }: PageProps<"/projects/[id]/write">) {
  const { id } = await params;
  const sp = await searchParams;
  const { project } = await requireOrganiser(id, `/projects/${id}/write`);
  const { stories } = await loadStories(project.id);
  const usable = stories.filter((s) => !s.skipped).length;
  const min = minStoriesFor(project);
  return (
    <PageShell footer={false}>
      <div className="wrap page stack-xl">
        <Link href={`/projects/${project.id}`} className="small">Back to the stories</Link>
        <div className="stack">
          <h1 className="display h1 overprint">Now it&apos;s time to write.</h1>
          <p>
            We&apos;ll write from the {usable} {usable === 1 ? "story" : "stories"} you&apos;ve collected, and we&apos;ll never make one up. Where something&apos;s missing, we&apos;ll leave you a marked gap to fill in.
          </p>
        </div>
        {sp.cancelled ? <p className="box" role="status">Checkout didn&apos;t go through, so nothing was charged. Your stories are all still here.</p> : null}
        {usable < min ? (
          <p className="box">You need at least {min} stories to write from. Nudge the group and come back when a few more are in.</p>
        ) : (
          <VoiceForm
            projectId={project.id}
            lengthMinutes={project.lengthMinutes ?? 3}
            tone={(project.tone ?? "balanced") as "funny" | "balanced" | "heartfelt"}
            voiceSample={project.voiceSample}
            creditContributors={project.creditContributors}
            unlocked={isUnlocked(project)}
            price={(await visitorPricing()).speech.label}
          />
        )}
      </div>
    </PageShell>
  );
}
