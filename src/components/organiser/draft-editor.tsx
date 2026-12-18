"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "../toast";

type SectionKey = "opening" | "stories" | "couple" | "toast";
type Sections = Record<SectionKey, string>;
type Flag = { id: string; section: SectionKey; quote: string; reason: string; category: string; status: "open" | "kept" | "cut" };
type DraftView = { id: string; version: number; sections: Sections; flags: Flag[] };
type State = { working: boolean; error: string | null; draft: DraftView | null };

const KEYS: SectionKey[] = ["opening", "stories", "couple", "toast"];
const LABELS: Record<SectionKey, string> = { opening: "Opening", stories: "The stories", couple: "Turning to the couple", toast: "The toast" };

function count(text: string) {
  return (text.match(/[A-Za-z0-9\u00C0-\u024F'’]+/g) ?? []).length;
}
function gaps(text: string) {
  return text.match(/\[[^\]]{2,120}\]/g) ?? [];
}

export function DraftEditor({ projectId, target, honoree }: { projectId: string; target: number; honoree: string }) {
  const toast = useToast();
  const api = `/api/projects/${projectId}/draft`;
  const [state, setState] = useState<State | null>(null);
  const [sections, setSections] = useState<Sections | null>(null);
  const [busySection, setBusySection] = useState<SectionKey | null>(null);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const dirty = useRef(false);
  const versionRef = useRef<number | null>(null);

  const apply = useCallback((s: State, replaceText: boolean) => {
    setState(s);
    if (s.draft && (replaceText || versionRef.current !== s.draft.version)) {
      setSections(s.draft.sections);
      versionRef.current = s.draft.version;
      dirty.current = false;
    }
  }, []);

  const post = useCallback(
    async (body: object) => {
      const res = await fetch(api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok && res.status !== 202) throw new Error(json.error ?? "Something went wrong.");
      return json as State;
    },
    [api],
  );

  // First load: fetch, and start writing if there's no draft yet.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(api);
      if (!res.ok) return;
      const s = (await res.json()) as State;
      if (cancelled) return;
      if (!s.draft && !s.working && !s.error) {
        apply(await post({ action: "generate" }), true);
      } else apply(s, true);
    })();
    return () => {
      cancelled = true;
    };
  }, [api, apply, post]);

  // Poll while a job is running.
  useEffect(() => {
    if (!state?.working) return;
    const t = setInterval(async () => {
      const res = await fetch(api);
      if (!res.ok) return;
      const s = (await res.json()) as State;
      if (!s.working) {
        setBusySection(null);
        apply(s, true);
        if (s.error) toast(s.error);
      } else setState(s);
    }, 3000);
    return () => clearInterval(t);
  }, [state?.working, api, apply, toast]);

  // Autosave edits after a pause.
  useEffect(() => {
    if (!dirty.current || !sections || versionRef.current === null) return;
    setSaving("saving");
    const t = setTimeout(async () => {
      try {
        const s = await post({ action: "save", version: versionRef.current, sections });
        dirty.current = false;
        setState(s);
        setSaving("saved");
      } catch (e) {
        setSaving("idle");
        toast((e as Error).message);
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [sections, post, toast]);

  if (!state || (!state.draft && state.working) || (!state.draft && !state.error)) {
    return (
      <div className="stack-lg" role="status" aria-live="polite">
        <h1 className="display h1 overprint">We&apos;re writing it now.</h1>
        <p>
          We&apos;re reading every story about {honoree} and shaping them into a speech in your voice. It usually takes a minute or two, and you can leave this page open or come back later.
        </p>
        <div className="wave" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} style={{ height: 8 + ((i * 7) % 20) }} />
          ))}
        </div>
      </div>
    );
  }

  if (!state.draft) {
    return (
      <div className="stack-lg">
        <h1 className="display h1">That didn&apos;t work.</h1>
        <p>{state.error}</p>
        <button className="btn" type="button" onClick={async () => apply(await post({ action: "generate" }), true)}>
          Try writing it again
        </button>
      </div>
    );
  }

  const s = sections ?? state.draft.sections;
  const total = KEYS.reduce((n, k) => n + count(s[k]), 0);
  const ratio = total / target;
  const minutes = (total / 130).toFixed(1);
  const allGaps = KEYS.flatMap((k) => gaps(s[k]));
  const openFlags = state.draft.flags.filter((f) => f.status === "open");

  const edit = (k: SectionKey, v: string) => {
    dirty.current = true;
    setSections({ ...s, [k]: v });
  };

  const rewrite = async (k: SectionKey) => {
    if (dirty.current) {
      toast("Give it a second to save your edits first.");
      return;
    }
    setBusySection(k);
    try {
      apply(await post({ action: "section", section: k }), false);
    } catch (e) {
      setBusySection(null);
      toast((e as Error).message);
    }
  };

  const decide = async (flagId: string, decision: "keep" | "cut") => {
    if (dirty.current) {
      toast("Give it a second to save your edits first.");
      return;
    }
    try {
      apply(await post({ action: "flag", flagId, decision }), true);
      toast(decision === "cut" ? "That line is gone." : "You're keeping that line.");
    } catch (e) {
      toast((e as Error).message);
    }
  };

  return (
    <div className="stack-xl">
      <div className="stack">
        <h1 className="display h1 overprint">Here&apos;s your draft.</h1>
        <p>
          Every story in it came from someone who knows {honoree}. Change anything you like, and it saves as you go.
          {allGaps.length > 0
            ? ` There ${allGaps.length === 1 ? "is one gap" : `are ${allGaps.length} gaps`} in square brackets for you to fill in, because we'd rather leave a space than make something up.`
            : ""}
        </p>
        <div className="stack-sm">
          <div className={`meter ${ratio > 1.1 ? "over" : ""}`} aria-hidden>
            <span style={{ width: `${Math.min(100, ratio * 100)}%` }} />
          </div>
          <p className="small soft" aria-live="polite">
            {total} words, which is about {minutes} minutes out loud. You asked for about {target}.{" "}
            {saving === "saving" ? "Saving…" : saving === "saved" ? "Saved." : ""}
          </p>
        </div>
        {openFlags.length > 0 ? (
          <p className="small">
            We&apos;ve flagged {openFlags.length === 1 ? "one line" : `${openFlags.length} lines`} that might not land with everyone in the room. It&apos;s your call each time.
          </p>
        ) : null}
      </div>

      {KEYS.map((k) => {
        const flags = state.draft!.flags.filter((f) => f.section === k && f.status === "open");
        return (
          <section key={k} className="stack-sm">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
              <label className="label" htmlFor={`sec-${k}`}>{LABELS[k]}</label>
              <span className="small soft">{count(s[k])} words</span>
            </div>
            <textarea
              id={`sec-${k}`}
              className="textarea"
              value={s[k]}
              rows={Math.max(4, Math.ceil(s[k].length / 42))}
              onChange={(e) => edit(k, e.target.value)}
              disabled={busySection === k || state.working}
              style={{ fontSize: 18, lineHeight: "28px" }}
            />
            {flags.map((f) => (
              <div key={f.id} className="flag stack-sm">
                <p className="small">
                  <mark>{f.quote}</mark>
                </p>
                <p className="small soft">{f.reason}</p>
                <div className="row-actions" style={{ marginTop: 0 }}>
                  <button type="button" className="btn2 btn-inline" onClick={() => decide(f.id, "keep")}>Keep it</button>
                  <button type="button" className="btn-danger btn-inline" onClick={() => decide(f.id, "cut")}>Cut it</button>
                </div>
              </div>
            ))}
            <button type="button" className="link-btn" onClick={() => rewrite(k)} disabled={state.working}>
              {busySection === k ? "Writing another version…" : "Try another version"}
            </button>
          </section>
        );
      })}

      <div className="stack-sm">
        <button
          type="button"
          className="link-btn quiet"
          disabled={state.working}
          onClick={async () => {
            if (!window.confirm("This writes a whole new draft from the stories and replaces what's here. Your current draft is kept as an earlier version. Go ahead?")) return;
            apply(await post({ action: "generate", fresh: true }), false);
          }}
        >
          Start again with a completely new draft
        </button>
      </div>
    </div>
  );
}
