import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { PageShell, SiteHeader } from "@/components/brand";
import { SignInForm } from "@/components/auth/signin-form";
import { currentUser } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";
import { speechPhrase } from "@/lib/copy";
import { formatWeddingDate } from "@/lib/dates";
import { signOutAction } from "@/app/actions/organiser";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your speeches", robots: { index: false, follow: false } };

export default async function Projects({ searchParams }: PageProps<"/projects">) {
  const sp = await searchParams;
  const user = await currentUser();
  if (!user) {
    return (
      <PageShell>
        <div className="wrap page stack-lg">
          <h1 className="display h1 overprint">Find your stories.</h1>
          <p>There are no passwords. Pop in the email you saved your speech with and we&apos;ll send you a link.</p>
          <SignInForm />
          <p className="small soft">
            Haven&apos;t started one yet? <Link href="/start">Start collecting stories</Link>, it&apos;s free.
          </p>
        </div>
      </PageShell>
    );
  }
  const db = await getDb();
  const projects = await db.query.projects.findMany({ where: eq(schema.projects.userId, user.id), orderBy: desc(schema.projects.createdAt) });
  return (
    <PageShell
      header={
        <SiteHeader
          right={
            <form action={signOutAction} className="nav">
              <button type="submit" className="link-btn">Sign out</button>
            </form>
          }
        />
      }
    >
      <div className="wrap page stack-lg">
        {sp.deleted ? <p className="box" role="status">That project and all of its stories have been deleted.</p> : null}
        <h1 className="display h1">Your speeches.</h1>
        {projects.length === 0 ? (
          <p>You don&apos;t have any speeches on this account yet.</p>
        ) : (
          <ul className="list-plain stack">
            {projects.map((p) => (
              <li key={p.id}>
                <Link className="card-link" href={`/projects/${p.id}`}>
                  <span className="h3">{speechPhrase(p.role, p.honoreeName).replace(/^./, (c) => c.toUpperCase())}</span>
                  <span className="small soft">{p.weddingDate ? `The wedding is on ${formatWeddingDate(p.weddingDate)}.` : "No wedding date yet."}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link className="btn2" href="/start">Start another speech</Link>
      </div>
    </PageShell>
  );
}
