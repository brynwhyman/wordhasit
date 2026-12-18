import "server-only";
import { getDb, schema } from "../db";
import { env } from "../env";
import { eq } from "drizzle-orm";

export type Email = { to: string; subject: string; html: string; text: string; kind: string };

/**
 * Every email is written to the outbox first, then sent through Brevo's
 * transactional API. Without a Brevo key (local dev) it stays in the outbox, which you can read
 * at /dev/emails, and the text version is logged to the console.
 */
export async function sendEmail(email: Email): Promise<void> {
  const db = await getDb();
  const [row] = await db.insert(schema.emailOutbox).values(email).returning({ id: schema.emailOutbox.id });
  if (!env.brevoApiKey) {
    console.log(`\n[email:${email.kind}] to ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
    return;
  }
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.brevoApiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: parseSender(env.emailFrom),
        to: [{ email: email.to }],
        subject: email.subject,
        htmlContent: email.html,
        textContent: email.text,
        tags: [email.kind],
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string };
    if (!res.ok) throw new Error(body.message ?? `Brevo ${res.status}`);
    await db.update(schema.emailOutbox).set({ sentAt: new Date(), providerId: body.messageId ?? null }).where(eq(schema.emailOutbox.id, row.id));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.update(schema.emailOutbox).set({ error: message }).where(eq(schema.emailOutbox.id, row.id));
    throw err;
  }
}

/** "Word Has It <hello@example.com>" becomes Brevo's { name, email }. */
export function parseSender(from: string): { name?: string; email: string } {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (!m) return { email: from.trim() };
  const name = m[1].replace(/^"|"$/g, "").trim();
  return name ? { name, email: m[2].trim() } : { email: m[2].trim() };
}
