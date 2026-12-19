import { confirmCheckout } from "@/lib/payments";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { requireOrganiser } from "@/lib/organiser-page";
import { keepsakeStories } from "@/lib/keepsake";
import { visitorPricing } from "@/lib/visitor-pricing";
import { env } from "@/lib/env";
import { PageShell } from "@/components/brand";
import { Matchbook, Napkin } from "@/components/signature";
import { BuyKeepsake, CopyLink } from "@/components/organiser/keepsake-tools";
import { AwaitPayment } from "@/components/organiser/await-payment";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "The keepsake", robots: { index: false, follow: false } };

export default async function KeepsakePage({ params, searchParams }: PageProps<"/projects/[id]/keepsake">) {
  const { id } = await params;
  const sp = await searchParams;
  const { project } = await requireOrganiser(id, `/projects/${id}/keepsake`);
  const { stories, people } = await keepsakeStories(project);
  const h = project.honoreeName;

  if (!project.keepsakePaidAt && typeof sp.session_id === "string" && (await confirmCheckout(sp.session_id, project.id))) {
    redirect(`/projects/${project.id}/keepsake`);
  }
  if (!project.keepsakePaidAt && sp.paid) {
    return (
      <PageShell footer={false}>
        <div className="wrap page"><AwaitPayment /></div>
      </PageShell>
    );
  }

  const paid = !!project.keepsakePaidAt && !!project.keepsakeToken;
  const link = paid ? `${env.appUrl}/k/${project.keepsakeToken}` : "";
  return (
    <PageShell footer={false}>
      <div className="wrap page stack-xl">
        <Link href={`/projects/${project.id}`} className="small">Back to the stories</Link>
        <div style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
          <Matchbook lines={`Word has it, ${h}…`} strip={`${stories.length} stories`} width={180} height={270} size={40} rotate={-3} />
        </div>
        {paid ? (
          <section className="stack">
            <h1 className="display h1 overprint">It&apos;s ready for {h}.</h1>
            <p>
              Send {h} this private link whenever feels right, maybe the morning after. It has every story from all {people} {people === 1 ? "person" : "people"}, and a PDF they can keep.
            </p>
            <CopyLink url={link} label={`Copy the link for ${h}`} />
            <a className="btn2" href={`/api/projects/${project.id}/keepsake`}>Download the PDF</a>
            <a className="small" href={link}>See what {h} will see</a>
          </section>
        ) : (
          <section className="stack">
            <h1 className="display h1 overprint">Give {h} every story.</h1>
            <p>
              A speech can only hold a few stories, but {people === 1 ? "one person" : `${people} people`} sent {stories.length}. The keepsake gives {h} all of them, with each friend&apos;s name, as a private page and a PDF to keep.
            </p>
            {sp.cancelled ? <p className="box" role="status">Checkout didn&apos;t go through, so nothing was charged.</p> : null}
            <BuyKeepsake projectId={project.id} label={`Add the keepsake for ${(await visitorPricing()).keepsake.label}`} />
            {stories.length > 0 ? (
              <>
                <h2 className="label">A peek inside</h2>
                <div className="napkin-list">
                  {stories.slice(0, 2).map((s) => (
                    <Napkin key={s.id} id={s.id} question={s.question} by={s.by}>
                      <p className="story-text">{s.text.length > 220 ? `${s.text.slice(0, 220).trim()}…` : s.text}</p>
                    </Napkin>
                  ))}
                </div>
              </>
            ) : null}
          </section>
        )}
      </div>
    </PageShell>
  );
}
