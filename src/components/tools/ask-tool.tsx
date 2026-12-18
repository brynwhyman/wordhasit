"use client";

import { useState } from "react";
import { askMessage, ROLES } from "@/lib/copy";
import type { Role } from "@/lib/db/schema";
import { useToast } from "../toast";
import { sendEvent } from "./client-event";

export function AskTool() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("maid-of-honour");
  const [audience, setAudience] = useState<"group" | "one">("group");
  const [late, setLate] = useState(false);
  const message = askMessage({ role, honoree: name, audience, late });
  const startHref = `/start?${new URLSearchParams({ source: "tool-ask", role, ...(name.trim() ? { name: name.trim() } : {}) })}`;
  return (
    <div className="stack-lg">
      <div>
        <label className="label" htmlFor="ask-name">Who&apos;s the speech for?</label>
        <input id="ask-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </div>
      <fieldset className="stack-sm">
        <legend className="label">You&apos;re giving it as</legend>
        <div className="chips" role="radiogroup">
          {ROLES.map((r) => (
            <button key={r.value} type="button" role="radio" aria-checked={role === r.value} className="chip" onClick={() => setRole(r.value)}>{r.label}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="stack-sm">
        <legend className="label">Who are you asking?</legend>
        <div className="chips" role="radiogroup">
          <button type="button" role="radio" aria-checked={audience === "group"} className="chip" onClick={() => setAudience("group")}>The group chat</button>
          <button type="button" role="radio" aria-checked={audience === "one"} className="chip" onClick={() => setAudience("one")}>One close friend</button>
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={late} onChange={(e) => setLate(e.target.checked)} />
        <span>The wedding is this week</span>
      </label>
      <div>
        <span className="label">Your message</span>
        <div className="message-box" aria-live="polite">{message}</div>
      </div>
      <button
        type="button"
        className="btn"
        onClick={async () => {
          await navigator.clipboard?.writeText(message);
          sendEvent("tool_message_generated", { tool: "ask", role });
          toast("It's copied, so you can paste it into the chat.");
        }}
      >
        Copy the message
      </button>
      <div className="box stack-sm">
        <h2 className="h3">Want the replies in one place?</h2>
        <p className="small">Turn this into a link, and friends can talk or type their stories straight into one private page instead of scattering them across the chat.</p>
        <a className="btn2" href={startHref} onClick={() => sendEvent("tool_converted", { tool: "ask", role })}>Turn this into a link</a>
      </div>
    </div>
  );
}
