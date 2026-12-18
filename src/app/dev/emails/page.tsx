import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { desc } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { PageShell } from "@/components/brand";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Outbox", robots: { index: false } };

export default async function DevEmails() {
  if (env.isProd) notFound();
  const db = await getDb();
  const rows = await db.query.emailOutbox.findMany({ orderBy: desc(schema.emailOutbox.createdAt), limit: 30 });
  return (
    <PageShell footer={false}>
      <div className="wrap wrap-wide page stack-lg">
        <h1 className="display h1">Outbox.</h1>
        <p>These are the last 30 emails the app tried to send on this machine.</p>
        {rows.map((r) => (
          <details key={r.id} className="box">
            <summary>
              <strong>{r.subject}</strong> <span className="small soft">to {r.to}, {r.kind}, {r.createdAt.toISOString()}</span>
            </summary>
            <iframe title={r.subject} srcDoc={r.html} style={{ width: "100%", height: 560, border: 0, marginTop: 12 }} sandbox="" />
          </details>
        ))}
      </div>
    </PageShell>
  );
}
