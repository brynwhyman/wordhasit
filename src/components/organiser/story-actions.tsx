"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { hideContributionAction, setAnswerFlagsAction } from "@/app/actions/organiser";

export function AnswerToggles({ projectId, answerId, starred, skipped }: { projectId: string; answerId: string; starred: boolean; skipped: boolean }) {
  const [s, setS] = useState({ starred, skipped });
  const [, start] = useTransition();
  const save = (patch: Partial<typeof s>) => {
    const next = { ...s, ...patch };
    setS(next);
    start(() => setAnswerFlagsAction({ projectId, answerId, ...patch }));
  };
  return (
    <div className="row-actions">
      <button type="button" className="link-btn" aria-pressed={s.starred} onClick={() => save({ starred: !s.starred })}>
        {s.starred ? "Must use this one" : "Make sure this is used"}
      </button>
      <button type="button" className="link-btn quiet" aria-pressed={s.skipped} onClick={() => save({ skipped: !s.skipped })}>
        {s.skipped ? "Put this back in" : "Leave this out"}
      </button>
    </div>
  );
}

export function HideContribution({ projectId, contributionId, hidden, name }: { projectId: string; contributionId: string; hidden: boolean; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="link-btn quiet"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await hideContributionAction(projectId, contributionId, !hidden);
          router.refresh();
        })
      }
    >
      {hidden ? `Show ${name}'s stories again` : `Hide everything from ${name}`}
    </button>
  );
}
