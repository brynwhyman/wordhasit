import "server-only";
import Stripe from "stripe";
import { and, eq, isNull, ne } from "drizzle-orm";
import { sendEmail } from "./email/send";
import { keepsakeReadyEmail } from "./email/templates";
import { env } from "./env";
import { getDb, schema } from "./db";
import { visitorPricing } from "./visitor-pricing";
import type { Product } from "./pricing";
import { track } from "./analytics";
import { randomId } from "./ids";

export type { Product };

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
/** Stripe returns a client secret for the embedded form; the local simulated checkout returns a page to go to. */
export type CheckoutStart = { clientSecret: string } | { url: string };

export async function createCheckout(opts: { projectId: string; product: Product; customerEmail?: string | null; honoree: string }): Promise<CheckoutStart> {
  const db = await getDb();
  // Charge in the visitor's currency at the price the site showed them.
  const price = (await visitorPricing())[opts.product];
  const back = opts.product === "speech" ? `/projects/${opts.projectId}/draft` : `/projects/${opts.projectId}/keepsake`;
  const s = stripeClient();
  if (s) {
    const session = await s.checkout.sessions.create({
      ui_mode: "form",
      integration_identifier: "custom_embedded_web_0001",
      mode: "payment",
      customer_email: opts.customerEmail ?? undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: price.currency,
            unit_amount: price.amount,
            // The price shown already includes any VAT or GST.
            tax_behavior: "inclusive",
            product_data: {
              // General electronically supplied services.
              tax_code: "txcd_10000000",
              name: opts.product === "speech" ? `Speech for ${opts.honoree}` : `Keepsake for ${opts.honoree}`,
              description: opts.product === "speech" ? "Draft, edits, room check, rehearsal timer and cue cards." : "Every story in a designed PDF and a private link for the honoree.",
            },
          },
        },
      ],
      metadata: { projectId: opts.projectId, product: opts.product },
      // Referral and launch codes are created in the Stripe dashboard; this just shows the box.
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      phone_number_collection: { enabled: false },
      // Off until Stripe Tax has a head office address and registrations in the dashboard;
      // without the address Stripe refuses to create the session.
      automatic_tax: env.stripeAutomaticTax ? { enabled: true, address_collection_precision: "minimal" } : { enabled: false },
      submit_type: "auto",
      return_url: `${env.appUrl}${back}?paid=1&session_id={CHECKOUT_SESSION_ID}`,
    });
    await db.insert(schema.payments).values({ projectId: opts.projectId, stripeSessionId: session.id, product: opts.product, amountCents: price.amount, currency: price.currency, status: "pending" });
    return { clientSecret: session.client_secret! };
  }
  if (paymentsMode() === "off") throw new Error("Payments are not configured.");
  const fakeId = `sim_${randomId(16)}`;
  await db.insert(schema.payments).values({ projectId: opts.projectId, stripeSessionId: fakeId, product: opts.product, amountCents: price.amount, currency: price.currency, status: "pending" });
  return { url: `/dev/checkout/${fakeId}` };
}

/** Called from the Stripe webhook (or the simulated checkout). Idempotent, and safe if Stripe retries at the same moment. */
/**
 * Called when the buyer lands back from Stripe. We ask Stripe directly rather
 * than trusting the redirect, so the page can unlock straight away even if the
 * webhook is a few seconds behind. The webhook remains the backstop.
 */
export async function confirmCheckout(sessionId: string, projectId: string): Promise<boolean> {
  const s = stripeClient();
  if (!s || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return false;
  try {
    const session = await s.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.projectId !== projectId || session.payment_status !== "paid") return false;
    return !!(await markPaid(session.id, session.customer_details?.email ?? null));
  } catch (e) {
    console.error("confirmCheckout", e);
    return false;
  }
}

export async function markPaid(sessionId: string, payerEmail: string | null = null): Promise<{ projectId: string; product: Product } | null> {
  const db = await getDb();
  const payment = await db.query.payments.findFirst({ where: eq(schema.payments.stripeSessionId, sessionId) });
  if (!payment) return null;
  const won = await db
    .update(schema.payments)
    .set({ status: "paid" })
    .where(and(eq(schema.payments.stripeSessionId, sessionId), ne(schema.payments.status, "paid")))
    .returning({ id: schema.payments.id });
  if (won.length > 0) {
    // Someone can pay before saving the project to an email. Save it to the
    // address they paid with, so it isn't cleared away as an unsaved link and
    // they can sign in to it from another device. It doesn't sign anyone in.
    if (payerEmail) {
      await db
        .update(schema.projects)
        .set({ organiserEmail: payerEmail.trim().toLowerCase(), claimedAt: new Date() })
        .where(and(eq(schema.projects.id, payment.projectId), isNull(schema.projects.organiserEmail)));
    }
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

/** A refund in Stripe is recorded for the numbers. Access stays: we'd rather be kind than claw back a speech. */
export async function markRefunded(paymentIntentId: string) {
  const s = stripeClient();
  if (!s) return;
  const sessions = await s.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 });
  const id = sessions.data[0]?.id;
  if (!id) return;
  const db = await getDb();
  await db.update(schema.payments).set({ status: "refunded" }).where(eq(schema.payments.stripeSessionId, id));
}

export async function markFailed(sessionId: string, status: "failed" | "expired") {
  const db = await getDb();
  await db.update(schema.payments).set({ status }).where(and(eq(schema.payments.stripeSessionId, sessionId), eq(schema.payments.status, "pending")));
}
