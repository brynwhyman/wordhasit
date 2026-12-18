import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { env } from "@/lib/env";
import { markFailed, markPaid, markRefunded, stripeClient } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Stripe is the only thing that can unlock a draft or keepsake. We trust the
 * signed event, not the redirect back from checkout.
 */
export async function POST(req: Request) {
  const stripe = stripeClient();
  if (!stripe || !env.stripeWebhookSecret) return NextResponse.json({ error: "Stripe is not configured" }, { status: 501 });
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig ?? "", env.stripeWebhookSecret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === "paid") await markPaid(session.id, session.customer_details?.email ?? null);
      break;
    }
    case "checkout.session.async_payment_failed":
      await markFailed((event.data.object as Stripe.Checkout.Session).id, "failed");
      break;
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      if (charge.refunded && typeof charge.payment_intent === "string") await markRefunded(charge.payment_intent);
      break;
    }
    case "checkout.session.expired":
      await markFailed((event.data.object as Stripe.Checkout.Session).id, "expired");
      break;
  }
  return NextResponse.json({ received: true });
}
