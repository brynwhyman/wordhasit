import "server-only";
import { getDb, schema } from "../db";
import { env } from "../env";
import { eq } from "drizzle-orm";

export type Email = { to: string; subject: string; html: string; text: string; kind: string };

/**
 * Every email is written to the outbox first, then sent through Resend.
 * Without a Resend key (local dev) it stays in the outbox, which you can read
 * at /dev/emails, and the text version is logged to the console.
 */
export async function sendEmail(email: Email): Promise<void> {
  const db = await getDb();
  const [row] = await db.insert(schema.emailOutbox).values(email).returning({ id: schema.emailOutbox.id });
  if (!env.resendApiKey) {
    console.log(`\n[email:${email.kind}] to ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.emailFrom, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) throw new Error(body.message ?? `Resend ${res.status}`);
    await db.update(schema.emailOutbox).set({ sentAt: new Date(), providerId: body.id ?? null }).where(eq(schema.emailOutbox.id, row.id));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.update(schema.emailOutbox).set({ error: message }).where(eq(schema.emailOutbox.id, row.id));
    throw err;
  }
}
