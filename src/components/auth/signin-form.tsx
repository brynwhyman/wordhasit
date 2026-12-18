"use client";

import { useActionState } from "react";
import { requestSignInAction } from "@/app/actions/organiser";

export function SignInForm({ next = "/projects" }: { next?: string }) {
  const [state, action, pending] = useActionState(requestSignInAction, { sent: false } as Awaited<ReturnType<typeof requestSignInAction>>);
  if (state.sent) {
    return (
      <div className="box stack-sm" role="status">
        <h2 className="h3">Check your email.</h2>
        <p className="small">We&apos;ve sent you a link that signs you in. It works for the next hour.</p>
        {state.devLink ? (
          <p className="small soft">
            Email isn&apos;t set up on this machine, so here&apos;s the link: <a href={state.devLink}>sign in</a>
          </p>
        ) : null}
      </div>
    );
  }
  return (
    <form action={action} className="stack-sm">
      <input type="hidden" name="next" value={next} />
      <label className="label" htmlFor="signin-email">Your email</label>
      <input id="signin-email" name="email" className="input" type="email" inputMode="email" autoComplete="email" required />
      {state.error ? <p className="field-error" role="alert">{state.error}</p> : null}
      <button type="submit" className="btn" disabled={pending}>{pending ? "Sending…" : "Email me a sign-in link"}</button>
    </form>
  );
}
