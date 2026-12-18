"use client";

import { useState, useTransition } from "react";
import { saveVoiceAndContinueAction } from "@/app/actions/organiser";
import { LENGTHS, TONES, targetWords } from "@/lib/copy";
import { StripeCheckoutForm } from "./await-payment";

export function VoiceForm(props: {
  projectId: string;
  lengthMinutes: number;
  tone: "funny" | "balanced" | "heartfelt";
  voiceSample: string | null;
  creditContributors: boolean;
  unlocked: boolean;
  price: string;
}) {
  const [length, setLength] = useState(props.lengthMinutes);
  const [tone, setTone] = useState(props.tone);
  const [sample, setSample] = useState(props.voiceSample ?? "");
  const [credit, setCredit] = useState(props.creditContributors);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  if (clientSecret) {
    return (
      <div className="stack">
        <h2 className="h3">Pay {props.price} to unlock your draft.</h2>
        <StripeCheckoutForm clientSecret={clientSecret} />
      </div>
    );
  }

  return (
    <form
      className="stack-xl"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await saveVoiceAndContinueAction({ projectId: props.projectId, lengthMinutes: length, tone, voiceSample: sample, creditContributors: credit });
          if (!res.ok) return setError(res.error);
          if ("clientSecret" in res) return setClientSecret(res.clientSecret);
          window.location.assign(res.url);
        });
      }}
    >
      <fieldset className="stack-sm">
        <legend className="label">How long should it be?</legend>
        <div className="chips" role="radiogroup" aria-label="Length">
          {LENGTHS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={length === m} className="chip" onClick={() => setLength(m)}>
              {m} minutes
            </button>
          ))}
        </div>
        <p className="field-hint">That&apos;s about {targetWords(length)} words when you read it at a comfortable pace.</p>
      </fieldset>

      <fieldset className="stack-sm">
        <legend className="label">What should it feel like?</legend>
        <div className="chips" role="radiogroup" aria-label="Tone">
          {TONES.map((t) => (
            <button key={t.value} type="button" role="radio" aria-checked={tone === t.value} className="chip" onClick={() => setTone(t.value)}>
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="stack-sm">
        <label className="label" htmlFor="voice">Make it sound like you</label>
        <p className="field-hint" style={{ marginTop: 0 }}>Paste something you&apos;ve written, like a text to a friend. We only use it to match how you talk.</p>
        <textarea id="voice" className="textarea" rows={5} value={sample} onChange={(e) => setSample(e.target.value)} maxLength={4000} />
      </div>

      <label className="check">
        <input type="checkbox" checked={credit} onChange={(e) => setCredit(e.target.checked)} />
        <span>Credit the people who told each story, like &ldquo;Dan tells me that&hellip;&rdquo;</span>
      </label>

      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "One moment…" : props.unlocked ? "Write my speech" : `Unlock the draft for ${props.price}`}
      </button>
      {!props.unlocked ? <p className="small soft">It&apos;s a one-off payment with no subscription. If it doesn&apos;t work out for you, email us within 14 days and we&apos;ll refund you.</p> : null}
    </form>
  );
}
