"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { claimProjectAction, deleteProjectAction, updateDetailsAction } from "@/app/actions/organiser";
import { useToast } from "../toast";

export function ClaimForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="stack-sm"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await claimProjectAction({ projectId, email });
          if (!res.ok) return setError(res.error);
          router.replace(`/projects/${projectId}?saved=1`);
          router.refresh();
        });
      }}
    >
      <label className="label" htmlFor="claim">Where should we send the stories?</label>
      <input id="claim" className="input" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <button type="submit" className="btn" disabled={pending}>{pending ? "Saving…" : "Save my stories"}</button>
    </form>
  );
}

export function DetailsForm(props: { projectId: string; organiserName: string | null; partnerName: string | null; weddingDate: string | null; honoree: string }) {
  const toast = useToast();
  const router = useRouter();
  const [me, setMe] = useState(props.organiserName ?? "");
  const [partner, setPartner] = useState(props.partnerName ?? "");
  const [date, setDate] = useState(props.weddingDate ?? "");
  const [pending, start] = useTransition();
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateDetailsAction({ projectId: props.projectId, organiserName: me, partnerName: partner, weddingDate: date });
          toast(res.ok ? "Your details are saved." : res.error);
          router.refresh();
        });
      }}
    >
      <div>
        <label className="label" htmlFor="d-me">Your name</label>
        <input id="d-me" className="input" value={me} onChange={(e) => setMe(e.target.value)} maxLength={60} autoComplete="given-name" />
        <p className="field-hint">Friends see this on the link, so they know who&apos;s asking.</p>
      </div>
      <div>
        <label className="label" htmlFor="d-partner">Who {props.honoree} is marrying</label>
        <input id="d-partner" className="input" value={partner} onChange={(e) => setPartner(e.target.value)} maxLength={60} />
      </div>
      <div>
        <label className="label" htmlFor="d-date">Wedding date</label>
        <input id="d-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <button type="submit" className="btn2" disabled={pending}>{pending ? "Saving…" : "Save these details"}</button>
    </form>
  );
}

export function DeleteForm({ projectId, honoree }: { projectId: string; honoree: string }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open) {
    return (
      <button type="button" className="link-btn quiet" onClick={() => setOpen(true)}>
        Delete this project and every story in it
      </button>
    );
  }
  return (
    <form
      className="stack-sm"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await deleteProjectAction(projectId, confirm);
          if (res && !res.ok) setError(res.error);
        });
      }}
    >
      <p className="small">This deletes every story and recording straight away, and it can&apos;t be undone. Type {honoree} to confirm.</p>
      <label className="sr-only" htmlFor="del">Type {honoree} to confirm</label>
      <input id="del" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
      {error ? <p className="field-error">{error}</p> : null}
      <button type="submit" className="btn-danger" disabled={pending}>{pending ? "Deleting…" : "Delete it all now"}</button>
    </form>
  );
}

/** Quietly refresh the dashboard so new stories appear without a reload. */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}

export function SavedNotice() {
  const toast = useToast();
  useEffect(() => {
    toast("Your stories are saved. We've emailed you a link so you can open them on any device.");
  }, [toast]);
  return null;
}
