import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { paymentsMode } from "@/lib/payments";
import { formatPrice, type Currency } from "@/lib/pricing";
import { PageShell } from "@/components/brand";
import { simulatePaymentAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pretend checkout", robots: { index: false } };

export default async function DevCheckout({ params }: PageProps<"/dev/checkout/[id]">) {
  if (paymentsMode() !== "simulated") notFound();
  const { id } = await params;
  const db = await getDb();
  const payment = await db.query.payments.findFirst({ where: eq(schema.payments.stripeSessionId, id) });
  if (!payment) notFound();
  return (
    <PageShell footer={false}>
      <div className="wrap page stack-lg">
        <h1 className="display h1">This is a pretend checkout.</h1>
        <p>
          Stripe isn&apos;t set up on this machine, so you can choose what happens. This {payment.product} costs {formatPrice(payment.currency as Currency, payment.amountCents)}.
        </p>
        <form action={simulatePaymentAction} className="stack">
          <input type="hidden" name="id" value={id} />
          <button className="btn" name="outcome" value="pay">Pretend the payment went through</button>
          <button className="btn2" name="outcome" value="fail">Pretend the card was declined</button>
        </form>
      </div>
    </PageShell>
  );
}
