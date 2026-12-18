"use client";

import { useState, useTransition } from "react";
import { buyKeepsakeAction } from "@/app/actions/organiser";
import { useToast } from "../toast";
import { StripeCheckoutForm } from "./await-payment";

export function BuyKeepsake({ projectId, label }: { projectId: string; label: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  if (clientSecret) return <StripeCheckoutForm clientSecret={clientSecret} />;
  return (
    <div className="stack-sm">
      <button
        type="button"
        className="btn"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await buyKeepsakeAction(projectId);
            if (!res.ok) return setError(res.error);
            if ("clientSecret" in res) return setClientSecret(res.clientSecret);
            window.location.assign(res.url);
          })
        }
      >
        {pending ? "One moment…" : label}
      </button>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
    </div>
  );
}

export function CopyLink({ url, label }: { url: string; label: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      className="btn"
      onClick={async () => {
        await navigator.clipboard?.writeText(url);
        toast("The link is copied, so you can send it whenever you're ready.");
      }}
    >
      {label}
    </button>
  );
}
