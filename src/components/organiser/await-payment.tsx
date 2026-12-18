"use client";

import { useEffect, useState } from "react";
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
