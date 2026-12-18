"use client";

import { useState, useTransition } from "react";
import { nudgeAction, trackInviteAction } from "@/app/actions/organiser";
import { useToast } from "../toast";

export function CopyInvite({ projectId, message, label = "Copy the message for the group" }: { projectId: string; message: string; label?: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      className="btn"
      onClick={async () => {
        try {
          if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
            await navigator.share({ text: message });
            trackInviteAction(projectId, "shared");
            return;
          }
        } catch {
          /* share sheet dismissed: fall through to copy */
        }
        await navigator.clipboard?.writeText(message);
        trackInviteAction(projectId, "copied");
        toast("It's copied, so you can paste it into the group chat.");
      }}
    >
      {label}
    </button>
  );
}

export function NudgeTool({ projectId }: { projectId: string }) {
  const toast = useToast();
  const [n, setN] = useState(0);
  const [text, setText] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="stack-sm">
      <button
        type="button"
        className={text ? "btn2" : "btn"}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const t = await nudgeAction(projectId, n);
            setN(n + 1);
            setText(t);
          })
        }
      >
        {text ? "Give me a different nudge" : "Nudge the group"}
      </button>
      {text ? (
        <div className="box-butter stack-sm">
          <span className="label">Paste this into the chat</span>
          <p className="small">{text}</p>
          <button
            type="button"
            className="btn2"
            style={{ background: "var(--surface)" }}
            onClick={async () => {
              await navigator.clipboard?.writeText(text);
              toast("It's copied, so you can paste it into the group chat.");
            }}
          >
            Copy the nudge
          </button>
        </div>
      ) : null}
    </div>
  );
}
