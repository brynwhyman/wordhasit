"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MAX_INVITE_INTRO, ROLES, inviteIntro, shortLink } from "@/lib/copy";
import type { Role } from "@/lib/db/schema";
import { claimProjectAction, createProjectAction, trackInviteAction } from "@/app/actions/organiser";
import { useToast } from "./toast";
import { isLate } from "@/lib/dates";

type Props = {
  variant?: "home" | "full" | "late";
  initial?: { honoreeName?: string; role?: Role; partnerName?: string; weddingDate?: string; organiserName?: string };
  source?: "direct" | "contributor" | "tool-ask" | "tool-questions" | "guide" | "keepsake" | "post-wedding";
  refToken?: string | null;
  host: string;
  /** The speech price in the visitor's currency, like "£25". */
  speechPrice: string;
};

/**
 * The try-it form. The group-chat message rewrites itself as you type; the
 * button creates the link, copies the message and opens the share sheet.
 * Clipboard writes on iOS must happen inside the tap, so we hand the
 * clipboard a promise that resolves once the link exists.
 */
export function StartForm({ variant = "home", initial = {}, source = "direct", refToken = null, host, speechPrice }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(initial.honoreeName ?? "");
  const [role, setRole] = useState<Role>(initial.role ?? "maid-of-honour");
  const [customRole, setCustomRole] = useState("");
  // Null until the organiser types in the message; until then it keeps rewriting itself.
  const [intro, setIntro] = useState<string | null>(null);
  const [partner, setPartner] = useState(initial.partnerName ?? "");
  const [date, setDate] = useState(initial.weddingDate ?? "");
  const [me, setMe] = useState(initial.organiserName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ projectId: string; link: string; message: string } | null>(null);
  const [email, setEmail] = useState("");
  const [pending, startTransition] = useTransition();
  const full = variant !== "home";
  const late = variant === "late" || isLate(date);

  const suggested = useMemo(() => inviteIntro({ role, honoree: name || "them", late }), [role, name, late]);
  const linkPreview = shortLink(host, `${(name || "speech").toLowerCase().replace(/[^a-z]/g, "") || "speech"}-…`);
  const edited = intro !== null && intro.trim() !== suggested;

  async function create() {
    const res = await createProjectAction({
      honoreeName: name,
      role,
      roleLabel: role === "other" ? customRole : null,
      inviteIntro: edited ? intro : null,
      partnerName: partner || null,
      weddingDate: date || null,
      organiserName: me || null,
      source,
      ref: refToken,
    });
    if (!res.ok) throw new Error(res.error);
    return res;
  }

  function onSend() {
    setError(null);
    if (!name.trim()) {
      setError("Add the name of the person the speech is for.");
      return;
    }
    if (role === "other" && !customRole.trim()) {
      setError("Tell us what you are to them, like bridesmaid or officiant.");
      return;
    }
    if (intro !== null && !intro.trim()) {
      setError("Your message is empty, so write a line or tap “Use our wording”.");
      return;
    }
    const creating = create();
    // Keep the copy inside the user's tap (Safari needs this).
    let copied: Promise<boolean>;
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        copied = navigator.clipboard
          .write([new ClipboardItem({ "text/plain": creating.then((r) => new Blob([r.message], { type: "text/plain" })) })])
          .then(() => true, () => false);
      } else {
        copied = creating.then((r) => navigator.clipboard?.writeText(r.message)).then(() => true, () => false);
      }
    } catch {
      copied = Promise.resolve(false);
    }
    startTransition(async () => {
      try {
        const res = await creating;
        const ok = await copied;
        setCreated(res);
        if (ok) trackInviteAction(res.projectId, "copied");
        if (navigator.share) {
          navigator.share({ text: res.message }).then(() => trackInviteAction(res.projectId, "shared")).catch(() => {});
        }
        toast(ok ? "Your message is copied, so paste it into the group chat." : "Your link is ready. Copy the message below to send it.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      }
    });
  }

  function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!created) return;
    setError(null);
    startTransition(async () => {
      const res = await claimProjectAction({ projectId: created.projectId, email });
      if (!res.ok) return setError(res.error);
      router.push(`/projects/${created.projectId}?saved=1`);
    });
  }

  if (created) {
    return (
      <div className="stack-lg">
        <h1 className="display h1 overprint">Your link is ready to go.</h1>
        <p>Paste the message into the group chat and the stories will start to arrive.</p>
        <div>
          <span className="label">Your message</span>
          <div className="message-box">{created.message}</div>
        </div>
        <div className="stack-sm">
          <button
            type="button"
            className="btn"
            onClick={() => {
              navigator.clipboard?.writeText(created.message).then(() => {
                toast("It's copied, so you can paste it into the group chat.");
                trackInviteAction(created.projectId, "copied");
              });
            }}
          >
            Copy the message again
          </button>
          {typeof navigator !== "undefined" && "share" in navigator ? (
            <button type="button" className="btn2" onClick={() => navigator.share({ text: created.message }).then(() => trackInviteAction(created.projectId, "shared")).catch(() => {})}>
              Share it another way
            </button>
          ) : null}
        </div>
        <hr className="perf" />
        <form onSubmit={onSave} className="stack">
          <div>
            <label className="label" htmlFor="claim-email">Where should we send the stories?</label>
            <input id="claim-email" className="input" type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <p className="field-hint">We&apos;ll save your stories and email you when new ones arrive. Links nobody saves expire after seven days.</p>
            {error ? <p className="field-error" role="alert">{error}</p> : null}
          </div>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save my stories"}
          </button>
          <a className="link-btn quiet" href={`/projects/${created.projectId}`}>I&apos;ll do this later and look at the dashboard</a>
        </form>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div>
        <label className="label" htmlFor="honoree">Who&apos;s the speech for?</label>
        <input id="honoree" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" autoCapitalize="words" maxLength={60} />
        <p className="field-hint">Their first name is plenty.</p>
      </div>
      <div>
        <span className="label" id="role-label">You&apos;re giving it as</span>
        <div className="chips" role="radiogroup" aria-labelledby="role-label">
          {ROLES.map((r) => (
            <button key={r.value} type="button" role="radio" aria-checked={role === r.value} className="chip" onClick={() => setRole(r.value)}>
              {r.label}
            </button>
          ))}
        </div>
        {role === "other" ? (
          <div style={{ marginTop: 12 }}>
            <label className="label" htmlFor="custom-role">What are you to them?</label>
            <input id="custom-role" className="input" value={customRole} onChange={(e) => setCustomRole(e.target.value)} autoComplete="off" autoCapitalize="sentences" maxLength={40} />
            <p className="field-hint">Bridesmaid, groomsman, officiant or cousin all work.</p>
          </div>
        ) : null}
      </div>
      {full ? (
        <>
          <div>
            <label className="label" htmlFor="partner">Who are they marrying?</label>
            <input id="partner" className="input" value={partner} onChange={(e) => setPartner(e.target.value)} autoComplete="off" autoCapitalize="words" maxLength={60} />
          </div>
          <div>
            <label className="label" htmlFor="date">When is the wedding?</label>
            <input id="date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="me">What&apos;s your name?</label>
            <input id="me" className="input" value={me} onChange={(e) => setMe(e.target.value)} autoComplete="given-name" maxLength={60} />
            <p className="field-hint">Friends see this when they open the link, so they know who&apos;s asking.</p>
          </div>
        </>
      ) : null}
      <div>
        <label className="label" htmlFor="invite-intro">Your message to the group chat</label>
        <textarea
          id="invite-intro"
          className="textarea"
          rows={5}
          maxLength={MAX_INVITE_INTRO}
          value={intro ?? suggested}
          onChange={(e) => setIntro(e.target.value)}
        />
        <p className="field-hint">
          Change it however you like, and we&apos;ll add your link to the end: {linkPreview}
        </p>
        {edited ? (
          <button type="button" className="link-btn quiet small" onClick={() => setIntro(null)}>
            Use our wording
          </button>
        ) : null}
      </div>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <button type="button" className="btn" onClick={onSend} disabled={pending}>
        {pending ? "Making your link…" : "Copy and send to the group"}
      </button>
      <p className="soft small">Collecting stories is free, and turning them into a speech is a one-off {speechPrice}.</p>
    </div>
  );
}
