"use client";

import { useState } from "react";
import { extraQuestions, questionsFor, ROLES } from "@/lib/copy";
import type { Role } from "@/lib/db/schema";
import { useToast } from "../toast";
import { sendEvent } from "./client-event";

export function QuestionsTool({ initialRole = "best-man" as Role }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>(initialRole);
  const nm = name.trim() || (role === "best-man" ? "Tom" : "Priya");
  const main = questionsFor(role, nm);
  const extra = extraQuestions(role, nm);
  const startHref = `/start?${new URLSearchParams({ source: "tool-questions", role, ...(name.trim() ? { name: name.trim() } : {}) })}`;
  const asText = [...main.map((q) => q.text), ...extra].map((q, i) => `${i + 1}. ${q}`).join("\n");
  return (
    <div className="stack-lg">
      <div>
        <label className="label" htmlFor="q-name">Who&apos;s the speech for?</label>
        <input id="q-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </div>
      <fieldset className="stack-sm">
        <legend className="label">You&apos;re giving it as</legend>
        <div className="chips" role="radiogroup">
          {ROLES.map((r) => (
            <button key={r.value} type="button" role="radio" aria-checked={role === r.value} className="chip" onClick={() => setRole(r.value)}>{r.label}</button>
          ))}
        </div>
      </fieldset>
      <div className="stack-sm">
        <h2 className="h3">Start with these three</h2>
        <ol className="stack-sm" style={{ paddingLeft: 24, margin: 0 }}>
          {main.map((q) => (
            <li key={q.key}>
              <strong>{q.text}</strong>
              <br />
              <span className="small soft">{q.hint}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="stack-sm">
        <h2 className="h3">Then, for people who know {nm} well</h2>
        <ul className="stack-sm" style={{ paddingLeft: 24, margin: 0 }}>
          {extra.map((q) => <li key={q}>{q}</li>)}
        </ul>
      </div>
      <a className="btn" href={startHref} onClick={() => sendEvent("tool_converted", { tool: "questions", role })}>Send these to friends</a>
      <button
        type="button"
        className="btn2"
        onClick={async () => {
          await navigator.clipboard?.writeText(asText);
          sendEvent("tool_message_generated", { tool: "questions", role });
          toast("The questions are copied.");
        }}
      >
        Copy the questions
      </button>
      <p className="small soft">&ldquo;Send these to friends&rdquo; makes you a free link that asks the first three questions, one at a time, and collects the answers in one place.</p>
    </div>
  );
}
