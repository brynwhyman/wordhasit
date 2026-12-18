import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { currentUser, isAdmin } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { loopMetrics } from "@/lib/metrics";
import { PageShell } from "@/components/brand";
import { compAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const pct = (v: number | null) => (v === null ? "No data yet" : `${Math.round(v * 100)}%`);

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="box stack-sm">
      <span className="label">{label}</span>
      <span className="num" style={{ fontSize: 44, color: "var(--cobalt)" }}>{value}</span>
      <span className="small soft">{note}</span>
    </div>
  );
}

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  const user = await currentUser();
  if (!user) redirect("/signin?next=/admin");
  if (!isAdmin(user.email)) notFound();
  const sp = await searchParams;
  const days = Number(sp.days) > 0 ? Math.min(365, Number(sp.days)) : 30;
  const m = await loopMetrics(days);
  const db = await getDb();
  const recent = await db.query.projects.findMany({ orderBy: desc(schema.projects.createdAt), limit: 20 });
  return (
    <PageShell footer={false}>
      <div className="wrap wrap-wide page stack-xl">
        <div className="stack-sm">
          <h1 className="display h1">The loop, last {days} days.</h1>
          <p className="small soft">
            <a href="/admin?days=7">7 days</a> · <a href="/admin?days=30">30 days</a> · <a href="/admin?days=90">90 days</a>
          </p>
        </div>
        <div className="grid-2">
          <Stat label="Open to submit" value={pct(m.openToSubmit)} note={`${m.submitted} stories sent from ${m.opened} contributor page opens. The goal is over 50%.`} />
          <Stat label="Median stories" value={String(m.medianStories)} note={`Across ${m.projects} new projects, ${m.projectsWithStories} of which have at least one story.`} />
          <Stat label="Unlock rate" value={pct(m.unlockRate)} note={`${m.unlocked} projects unlocked, out of those with two or more stories.`} />
          <Stat label="From contributors" value={String(m.newFromContributors)} note={`New projects started from a contributor page or the post-wedding email, ${pct(m.loopShare)} of all new projects. ${m.startYourOwnClicks} clicks on "start your own".`} />
          <Stat label="Keepsakes" value={String(m.keepsakes)} note="Keepsakes bought." />
          <Stat label="Invites and nudges" value={`${m.invitesCopied} / ${m.nudges}`} note={`Invite copies or shares, then nudges generated. ${m.toolConversions} projects came from the free tools.`} />
        </div>
        <hr className="perf" />
        <section className="stack">
          <h2 className="display h2">Unlock without paying.</h2>
          <p className="small">Paste a project id, a dashboard link or a contributor link. This stays available after Stripe is live, for support and testing.</p>
          <form action={compAction} className="stack-sm">
            <label className="label" htmlFor="comp">Project</label>
            <input id="comp" name="project" className="input" required />
            <input type="hidden" name="on" value="1" />
            <button className="btn">Unlock this project</button>
          </form>
        </section>
        <section className="stack">
          <h2 className="display h2">Newest projects.</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr><th>Speech</th><th>Source</th><th>Created</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {recent.map((p) => (
                  <tr key={p.id}>
                    <td>{p.honoreeName} ({p.role})</td>
                    <td>{p.source}</td>
                    <td>{p.createdAt.toISOString().slice(0, 10)}</td>
                    <td>{p.paidAt ? "Paid" : p.comped ? "Comped" : p.claimedAt ? "Saved" : "Unsaved"}</td>
                    <td>
                      <form action={compAction}>
                        <input type="hidden" name="project" value={p.id} />
                        <input type="hidden" name="on" value={p.comped ? "0" : "1"} />
                        <button className="link-btn">{p.comped ? "Remove comp" : "Comp"}</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
