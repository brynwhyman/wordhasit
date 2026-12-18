import "server-only";
import Stripe from "stripe";
import { and, eq, ne } from "drizzle-orm";
import { sendEmail } from "./email/send";
import { keepsakeReadyEmail } from "./email/templates";
import { env } from "./env";
import { getDb, schema } from "./db";
import { PRICES } from "./copy";
import { track } from "./analytics";
import { randomId } from "./ids";

export type Product = "speech" | "keepsake";

let stripe: Stripe | null = null;
export function stripeClient(): Stripe | null {
  if (!env.stripeSecretKey) return null;
  stripe ??= new Stripe(env.stripeSecretKey);
  return stripe;
}

export function paymentsMode(): "stripe" | "simulated" | "off" {
  if (env.stripeSecretKey) return "stripe";
  return env.allowFakePayments ? "simulated" : "off";
}

/**
 * Start a checkout. With Stripe configured this returns a Stripe Checkout URL.
 * In development without a key it records a pending payment and returns a
 * local page that simulates the webhook, so the full flow can be exercised.
 */
export async function createCheckout(opts: { projectId: string; product: Product; customerEmail?: string | null; honoree: string }): Promise<string> {
  const db = await getDb();
  const price = PRICES[opts.product];
  const back = opts.product === "speech" ? `/projects/${opts.projectId}/draft` : `/projects/${opts.projectId}/keepsake`;
  const s = stripeClient();
  if (s) {
    const session = await s.checkout.sessions.create({
      mode: "payment",
      customer_email: opts.customerEmail ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: price.cents,
            product_data: {
              name: opts.product === "speech" ? `Speech for ${opts.honoree}` : `Keepsake for ${opts.honoree}`,
              description: opts.product === "speech" ? "Draft, edits, room check, rehearsal timer and cue cards." : "Every story in a designed PDF and a private link for the honoree.",
            },
          },
        },
      ],
      metadata: { projectId: opts.projectId, product: opts.product },
      success_url: `${env.appUrl}${back}?paid=1`,
      cancel_url: `${env.appUrl}${opts.product === "speech" ? `/projects/${opts.projectId}/write` : back}?cancelled=1`,
    });
    await db.insert(schema.payments).values({ projectId: opts.projectId, stripeSessionId: session.id, product: opts.product, amountCents: price.cents, status: "pending" });
    return session.url!;
  }
  if (paymentsMode() === "off") throw new Error("Payments are not configured.");
  const fakeId = `sim_${randomId(16)}`;
  await db.insert(schema.payments).values({ projectId: opts.projectId, stripeSessionId: fakeId, product: opts.product, amountCents: price.cents, status: "pending" });
  return `/dev/checkout/${fakeId}`;
}

/** Called from the Stripe webhook (or the simulated checkout). Idempotent, and safe if Stripe retries at the same moment. */
export async function markPaid(sessionId: string): Promise<{ projectId: string; product: Product } | null> {
  const db = await getDb();
  const payment = await db.query.payments.findFirst({ where: eq(schema.payments.stripeSessionId, sessionId) });
  if (!payment) return null;
  const won = await db
    .update(schema.payments)
    .set({ status: "paid" })
    .where(and(eq(schema.payments.stripeSessionId, sessionId), ne(schema.payments.status, "paid")))
    .returning({ id: schema.payments.id });
  if (won.length > 0) {
    if (payment.product === "speech") {
      await db.update(schema.projects).set({ paidAt: new Date() }).where(eq(schema.projects.id, payment.projectId));
      await track("draft_unlocked", { projectId: payment.projectId, props: { via: "payment" } });
    } else {
      const token = randomId(24);
      const [project] = await db
        .update(schema.projects)
        .set({ keepsakePaidAt: new Date(), keepsakeToken: token })
        .where(eq(schema.projects.id, payment.projectId))
        .returning();
      await track("keepsake_bought", { projectId: payment.projectId });
      if (project?.organiserEmail) {
        const mail = keepsakeReadyEmail({ honoree: project.honoreeName, keepsakeLink: `${env.appUrl}/k/${token}` });
        await sendEmail({ to: project.organiserEmail, ...mail, kind: "keepsake-ready" }).catch((e) => console.error(e));
      }
    }
  }
  return { projectId: payment.projectId, product: payment.product };
}

export async function markFailed(sessionId: string, status: "failed" | "expired") {
  const db = await getDb();
  await db.update(schema.payments).set({ status }).where(and(eq(schema.payments.stripeSessionId, sessionId), eq(schema.payments.status, "pending")));
}
