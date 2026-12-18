"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { markFailed, markPaid, paymentsMode } from "@/lib/payments";

export async function simulatePaymentAction(form: FormData) {
  if (paymentsMode() !== "simulated") throw new Error("Not available");
  const id = String(form.get("id"));
  const outcome = String(form.get("outcome"));
  const db = await getDb();
  const payment = await db.query.payments.findFirst({ where: eq(schema.payments.stripeSessionId, id) });
  if (!payment || !id.startsWith("sim_")) redirect("/");
  const back = payment.product === "speech" ? `/projects/${payment.projectId}/draft` : `/projects/${payment.projectId}/keepsake`;
  if (outcome === "pay") {
    await markPaid(id);
    redirect(`${back}?paid=1`);
  }
  await markFailed(id, "failed");
  redirect(payment.product === "speech" ? `/projects/${payment.projectId}/write?cancelled=1` : `${back}?cancelled=1`);
}
