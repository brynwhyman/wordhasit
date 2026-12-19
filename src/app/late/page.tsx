import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { StartForm } from "@/components/start-form";
import { siteHost } from "@/lib/site";
import { visitorPricing } from "@/lib/visitor-pricing";

export const metadata: Metadata = {
  title: "My wedding speech is this week",
  description: "The wedding is days away and the speech isn't written. Send one link to your three closest people tonight and write from what comes back.",
  alternates: { canonical: "/late" },
};

export default async function LatePage() {
  const pricing = await visitorPricing();
  return (
    <PageShell>
      <div className="wrap page stack-lg">
        <h1 className="display hero overprint">There&apos;s still time, and plenty of it.</h1>
        <p className="lede">Lots of good speeches are written in the last week. Here&apos;s the fast way to do it.</p>
        <ol className="stack" style={{ paddingLeft: 22, margin: 0 }}>
          <li>Make your link below, and tonight send it straight to the three people who know them best, not the whole group.</li>
          <li>Ask them to talk rather than type. Most people can tell a story out loud in about a minute.</li>
          <li>Once two stories are in, you can write the draft. Your countdown sits at the top of the dashboard.</li>
        </ol>
        <hr className="perf" />
          <StartForm variant="late" host={siteHost()} speechPrice={pricing.speech.label} />
      </div>
    </PageShell>
  );
}
