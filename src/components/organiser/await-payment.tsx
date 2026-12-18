"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Stripe's confirmation can land a few seconds after the redirect, so we wait for it here. */
export function AwaitPayment() {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries > 40) return;
    const t = setTimeout(() => {
      setTries((n) => n + 1);
      router.refresh();
    }, 2000);
    return () => clearTimeout(t);
  }, [tries, router]);
  return (
    <div className="stack-lg" role="status" aria-live="polite">
      <h1 className="display h1">Thanks, we&apos;re just confirming that.</h1>
      <p>
        {tries > 40
          ? "This is taking longer than it should. Your stories are safe. Refresh in a minute, and if it still hasn't worked, email us and we'll sort it out straight away."
          : "As soon as the payment goes through, we'll start writing. It only takes a few seconds."}
      </p>
    </div>
  );
}

// Stripe.js is loaded from js.stripe.com at runtime (never bundled), so we describe only what we call.
type StripeFormSdk = {
  createForm(opts: { layout: "expanded" }): { mount(selector: string): void; on(event: "confirm", cb: (event: unknown) => void): void };
  loadActions(): Promise<{ type: "success"; actions: { confirm(opts: { formConfirmEvent: unknown }): Promise<unknown> } } | { type: "error" }>;
};
type StripeJs = { initCheckoutFormSdk(opts: { clientSecret: string | Promise<string>; appearance: object }): StripeFormSdk };
declare global {
  interface Window {
    Stripe?: (publishableKey: string) => StripeJs;
  }
}

const STRIPE_JS = "https://js.stripe.com/dahlia/stripe.js";

/** Adds Stripe.js to the page head once and resolves when it has loaded. */
function loadStripeJs(): Promise<NonNullable<Window["Stripe"]>> {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  return new Promise((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(`script[src="${STRIPE_JS}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = STRIPE_JS;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", () => (window.Stripe ? resolve(window.Stripe) : reject(new Error("Stripe.js did not load"))));
    script.addEventListener("error", () => reject(new Error("Stripe.js did not load")));
  });
}

// The appearance configured in Checkout Studio.
const appearance = {
  theme: "stripe",
  labels: "auto",
  inputs: "spaced",
  variables: {
    borderRadius: "4px",
    colorBackground: "#ffffff",
    colorDanger: "#df1b41",
    colorPrimary: "#0570de",
    colorSuccess: "#00c853",
    colorText: "#30313d",
    fontFamily: "default",
    fontSizeBase: "16px",
    spacingUnit: "4px",
  },
};

/**
 * Stripe's embedded payment form, mounted in place on the page. After a
 * successful payment Stripe sends the buyer to the session's return_url, where
 * the page confirms the payment with Stripe and unlocks straight away.
 */
export function StripeCheckoutForm({ clientSecret }: { clientSecret: string }) {
  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const [error, setError] = useState<string | null>(key ? null : "Payments aren't set up yet. Please try again soon.");
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current || !key) return;
    mounted.current = true;
    (async () => {
      const Stripe = await loadStripeJs();
      const stripe = Stripe(key);
      const checkout = stripe.initCheckoutFormSdk({ clientSecret, appearance });
      const form = checkout.createForm({ layout: "expanded" });
      form.mount("#checkout-form");
      const loadActionsResult = await checkout.loadActions();
      if (loadActionsResult.type === "success") {
        form.on("confirm", async (event) => {
          try {
            await loadActionsResult.actions.confirm({ formConfirmEvent: event });
          } catch (err) {
            console.error("Payment confirmation error:", err);
          }
        });
      }
    })().catch((err) => {
      console.error(err);
      setError("The payment form didn't load. Check your connection and refresh the page.");
    });
  }, [clientSecret, key]);
  return (
    <div className="stack-sm">
      <div id="checkout-form" />
      {error ? <p className="field-error" role="alert">{error}</p> : null}
    </div>
  );
}
