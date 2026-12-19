"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { MicIcon } from "../icons";
import { Recorder, canRecord, type Recording } from "./recorder";
import { napkinRotationClient } from "@/lib/rotation";

const noopSubscribe = () => () => {};
const MAX_ANSWER_SECONDS = 240;

type Question = { key: string; text: string; hint: string };
export type ContributorViewProps = {
  token: string;
  headline: string;
  intro: string;
  organiser: string | null;
  honoree: string;
  questions: Question[];
};

type Screen = "intro" | "q" | "review" | "done" | "sent-before";
type Mode = "talk" | "type";
type ServerAnswer = { questionKey: string; status: "processing" | "ready" | "failed" | "typed"; text: string | null; exact?: string | null };

function visitorId(): string {
  try {
    let v = localStorage.getItem("whi:v");
    if (!v) {
      v = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("whi:v", v);
    }
    return v;
  } catch {
    return "anon";
  }
}

const storeKey = (token: string) => `whi:c:${token}`;
const draftKey = (token: string) => `whi:t:${token}`;

async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
  return data;
}

export function ContributorFlow(props: ContributorViewProps) {
  const { token, questions } = props;
  const who = props.organiser ?? "them";
  const [screen, setScreen] = useState<Screen>("intro");
  const [qi, setQi] = useState(0);
  const [mode, setMode] = useState<Mode>("talk");
  const [answerMode, setAnswerMode] = useState<Record<string, Mode>>({});
  // Assume recording works (true almost everywhere) so the server render matches, then check in the browser.
  const recordable = useSyncExternalStore(noopSubscribe, canRecord, () => true);
  const [redoing, setRedoing] = useState(false);
  const [cid, setCid] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const [levels, setLevels] = useState<number[]>(Array(12).fill(0.15));
  const [micError, setMicError] = useState<string | null>(null);
  const [answered, setAnswered] = useState<Record<string, "uploading" | "uploaded" | "upload-failed" | "skipped" | "typed">>({});
  const [server, setServer] = useState<Record<string, ServerAnswer>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touchedRef = useRef(touched);
  const recBtn = useRef<HTMLButtonElement>(null);
  const answerModeRef = useRef(answerMode);
  useEffect(() => {
    touchedRef.current = touched;
    answerModeRef.current = answerMode;
  }, [touched, answerMode]);
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [resumable, setResumable] = useState(false);
  const [email, setEmail] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);
  const recorder = useRef<Recorder | null>(null);
  const failedBlobs = useRef<Record<string, Recording>>({});
  const raf = useRef<number | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollTop = () => window.scrollTo({ top: 0 });

  // Page-open event, once per visitor per session; and resume an unfinished contribution.
  useEffect(() => {
    const v = visitorId();
    try {
      const k = `whi:opened:${token}`;
      if (!sessionStorage.getItem(k)) {
        sessionStorage.setItem(k, "1");
        postJSON("/api/events", { name: "contributor_page_opened", token, visitor: v }).catch(() => {});
      }
      // Typed answers live on this phone until they're sent, so closing the tab loses nothing.
      const draft = localStorage.getItem(draftKey(token));
      if (draft) {
        const d = JSON.parse(draft) as { texts?: Record<string, string>; modes?: Record<string, Mode> };
        if (d.texts && Object.values(d.texts).some((t) => t.trim())) {
          // localStorage only exists in the browser, so this has to happen after the first render.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setTexts(d.texts);
          setTouched(Object.fromEntries(Object.keys(d.texts).map((k) => [k, true])));
          setAnswerMode(d.modes ?? {});
          setResumable(true);
        }
      }
      const saved = localStorage.getItem(storeKey(token));
      if (saved) {
        fetch(`/api/c/${saved}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d: { submitted: boolean; answers: ServerAnswer[] } | null) => {
            if (!d) return localStorage.removeItem(storeKey(token));
            if (d.submitted) return setScreen("sent-before");
            setCid(saved);
            if (d.answers.length) {
              setServer(Object.fromEntries(d.answers.map((a) => [a.questionKey, a])));
              setAnswered(Object.fromEntries(d.answers.map((a) => [a.questionKey, "uploaded" as const])));
              setResumable(true);
            }
          })
          .catch(() => {});
      }
    } catch {
      /* storage blocked; carry on without resume */
    }
  }, [token]);

  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      if (tick.current) clearInterval(tick.current);
      recorder.current?.release();
    },
    [],
  );

  // One contribution per visit, even if two taps race to create it.
  const pendingCid = useRef<Promise<string> | null>(null);
  const ensureContribution = useCallback(
    (m: Mode) => {
      if (cid) return Promise.resolve(cid);
      pendingCid.current ??= postJSON<{ contributionId: string }>("/api/c/start", { token, mode: m, visitor: visitorId() })
        .then((res) => {
          setCid(res.contributionId);
          try {
            localStorage.setItem(storeKey(token), res.contributionId);
          } catch {}
          return res.contributionId;
        })
        .catch((e) => {
          pendingCid.current = null;
          throw e;
        });
      return pendingCid.current;
    },
    [cid, token],
  );

  useEffect(() => {
    const typed = Object.fromEntries(Object.entries(texts).filter(([k]) => answerMode[k] === "type"));
    try {
      if (Object.keys(typed).length) localStorage.setItem(draftKey(token), JSON.stringify({ texts: typed, modes: answerMode }));
    } catch {}
  }, [texts, answerMode, token]);

  // Poll for tidied answers on the review screen.
  const anyProcessing = Object.values(server).some((a) => a.status === "processing");
  const anyUploading = Object.values(answered).some((s) => s === "uploading");
  useEffect(() => {
    if (screen !== "review" || !cid) return;
    let stop = false;
    const load = async () => {
      const r = await fetch(`/api/c/${cid}`).catch(() => null);
      if (!r?.ok || stop) return;
      const d = (await r.json()) as { answers: ServerAnswer[] };
      const fresh = Object.fromEntries(d.answers.map((a) => [a.questionKey, a]));
      setServer(fresh);
      // Fill text boxes from the server unless the contributor has started editing.
      setTexts((prev) => {
        const next = { ...prev };
        for (const [k, a] of Object.entries(fresh)) if (!touchedRef.current[k] && a.text !== null && answerModeRef.current[k] !== "type") next[k] = a.text;
        return next;
      });
    };
    load();
    if (!anyProcessing && !anyUploading) return;
    const t = setInterval(load, 2000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [screen, cid, anyProcessing, anyUploading]);


  async function upload(key: string, rec: Recording, contribution: string) {
    setAnswered((s) => ({ ...s, [key]: "uploading" }));
    const form = new FormData();
    form.set("questionKey", key);
    form.set("durationMs", String(rec.durationMs));
    form.set("audio", rec.blob, `answer.${rec.mime.includes("mp4") ? "m4a" : "webm"}`);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(`/api/c/${contribution}/answers`, { method: "POST", body: form });
        if (res.status === 429 || res.status === 413 || res.status === 415) {
          // Refused, so retrying won't help. Ask for this answer in writing instead.
          setAnswerMode((m) => ({ ...m, [key]: "type" }));
          setAnswered((s) => ({ ...s, [key]: "typed" }));
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        delete failedBlobs.current[key];
        setAnswered((s) => ({ ...s, [key]: "uploaded" }));
        setServer((s) => ({ ...s, [key]: { questionKey: key, status: "processing", text: null } }));
        setTouched((t) => ({ ...t, [key]: false }));
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
    failedBlobs.current[key] = rec;
    setAnswered((s) => ({ ...s, [key]: "upload-failed" }));
  }

  function advance() {
    setRecording(false);
    setSecs(0);
    if (redoing || qi >= questions.length - 1) {
      setRedoing(false);
      setScreen("review");
    } else {
      setQi(qi + 1);
    }
    scrollTop();
  }

  function animate() {
    if (!recorder.current) return;
    setLevels(recorder.current.levels(12));
    raf.current = requestAnimationFrame(animate);
  }

  async function toggleRecord() {
    setMicError(null);
    const q = questions[qi];
    if (!recording) {
      try {
        recorder.current ??= new Recorder();
        const contribution = await ensureContribution("talk");
        void contribution;
        await recorder.current.start();
        setRecording(true);
        setSecs(0);
        const started = Date.now();
        tick.current = setInterval(() => {
          const elapsed = Math.floor((Date.now() - started) / 1000);
          setSecs(elapsed);
          // Keep each answer small enough to upload on a weak connection.
          if (elapsed >= MAX_ANSWER_SECONDS) {
            if (tick.current) clearInterval(tick.current);
            recBtn.current?.click();
          }
        }, 250);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduce) raf.current = requestAnimationFrame(animate);
      } catch (e) {
        const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
        setMicError(denied ? "Your phone didn't let us use the microphone. You can allow it in your browser settings, or write this one instead." : "We couldn't start recording on this device, so you could write this one instead.");
      }
      return;
    }
    if (tick.current) clearInterval(tick.current);
    if (raf.current) cancelAnimationFrame(raf.current);
    setLevels(Array(12).fill(0.15));
    try {
      const rec = await recorder.current!.stop();
      const contribution = await ensureContribution("talk");
      if (rec.blob.size > 0) {
        setAnswerMode((m) => ({ ...m, [q.key]: "talk" }));
        void upload(q.key, rec, contribution);
      }
    } catch {
      setMicError("That recording didn't work. Please try once more.");
      setRecording(false);
      return;
    }
    advance();
  }

  function skip() {
    if (recording) return;
    const q = questions[qi];
    setAnswered((s) => (s[q.key] === "uploaded" ? s : { ...s, [q.key]: "skipped" }));
    if (modeFor(q.key) === "type") setTexts((t) => ({ ...t, [q.key]: "" }));
    advance();
  }

  function modeFor(key: string): Mode {
    return answerMode[key] ?? (recordable ? mode : "type");
  }

  function switchMode(key: string, to: Mode) {
    setMicError(null);
    setAnswerMode((m) => ({ ...m, [key]: to }));
  }

  function begin(m: Mode) {
    setMode(m);
    setQi(0);
    setScreen("q");
    scrollTop();
    if (m === "type") void ensureContribution("type").catch(() => {});
  }

  function nextTyped() {
    const q = questions[qi];
    const t = (texts[q.key] ?? "").trim();
    setTouched((x) => ({ ...x, [q.key]: true }));
    setAnswered((s) => ({ ...s, [q.key]: t ? "typed" : "skipped" }));
    advance();
  }

  async function send() {
    setError(null);
    if (!name.trim()) return setError(`Add your name so ${who} knows who it's from.`);
    setSending(true);
    try {
      const contribution = await ensureContribution(mode);
      await postJSON(`/api/c/${contribution}/submit`, {
        name,
        relationship,
        visitor: visitorId(),
        answers: questions.map((q) => ({ questionKey: q.key, text: texts[q.key] ?? "" })),
      });
      recorder.current?.release();
      try {
        localStorage.removeItem(draftKey(token));
      } catch {}
      setScreen("done");
      scrollTop();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't send. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function saveEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!cid) return;
    try {
      await postJSON(`/api/c/${cid}/email`, { email });
      setEmailSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That email didn't save.");
    }
  }

  const stepIdx = screen === "q" ? qi : screen === "review" ? questions.length : -1;
  const header = (
    <header className="site-header">
      <div className="wrap" style={{ height: 52 }}>
        <span className="brand" style={{ fontSize: 20 }}>Word Has It</span>
        {screen === "q" || screen === "review" ? (
          <div className="steps" aria-label={screen === "q" ? `Question ${qi + 1} of ${questions.length}` : "Review"}>
            {questions.map((_, i) => (
              <span key={i} className={i < stepIdx ? "done" : i === stepIdx ? "current" : ""} />
            ))}
          </div>
        ) : null}
      </div>
    </header>
  );

  const q = questions[qi];
  const firstText = questions.map((x) => texts[x.key]).find((t) => t && t.trim());

  return (
    <>
      {header}
      <main className="wrap" style={{ padding: "20px 16px 40px" }}>
        {screen === "intro" && (
          <div className="stack">
            <h1 className="display overprint" style={{ fontSize: 46, lineHeight: "43px" }}>{props.headline}</h1>
            <p>{props.intro}</p>
            {resumable ? (
              <div className="box-butter stack-sm">
                <p>You&apos;ve already answered some of the questions on this phone.</p>
                <button type="button" className="btn2" style={{ background: "var(--surface)" }} onClick={() => { setScreen("review"); scrollTop(); }}>
                  Pick up where you left off
                </button>
              </div>
            ) : null}
            <div className="stack-sm" style={{ marginTop: 4 }}>
              <h2 className="h3">There are three short questions. Would you rather talk or write?</h2>
              {recordable ? (
                <button type="button" className="btn" onClick={() => begin("talk")}>
                  <MicIcon color="var(--paper-text)" /> Talk it through
                </button>
              ) : null}
              <button type="button" className={recordable ? "btn2" : "btn"} onClick={() => begin("type")}>
                I&apos;d rather write it
              </button>
              <p className="soft" style={{ fontSize: 15, lineHeight: "21px" }}>
                {recordable
                  ? `Talking is quickest. We ask one question at a time, and you'll read everything before ${who} sees it. You can switch to writing for any question.`
                  : `We ask one question at a time, and you'll read everything before ${who} sees it.`}
              </p>
            </div>
          </div>
        )}

        {screen === "q" && q && (
          <div className="stack">
            <span className="label">Question {qi + 1} of {questions.length}</span>
            <h1 className="display" style={{ fontSize: 46, lineHeight: "43px" }}>{q.text}</h1>
            <p className="soft">{q.hint}</p>
            {modeFor(q.key) === "talk" ? (
              <>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "12px 0 4px" }}>
                  <div className={`wave ${recording ? "" : "idle"}`} aria-hidden>
                    {levels.map((l, i) => (
                      <span key={i} style={recording ? { transform: `scaleY(${l})` } : undefined} />
                    ))}
                  </div>
                  <span className="num timer" aria-live="off" style={{ visibility: recording ? "visible" : "hidden" }}>
                    {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
                  </span>
                  <button ref={recBtn} type="button" className={`rec-btn ${recording ? "recording" : ""}`} onClick={toggleRecord} aria-label={recording ? "I'm done with this answer" : "Start recording your answer"}>
                    {recording ? <span className="rec-stop" /> : <MicIcon size={34} color="var(--paper-text)" />}
                  </button>
                  <p className="soft" style={{ textAlign: "center", maxWidth: 300, fontSize: 15, lineHeight: "21px" }}>
                    {recording
                      ? "Tap the square when you've finished, and we'll move on to the next question."
                      : !Object.values(answered).some((a) => a === "uploaded" || a === "uploading")
                        ? "Tap the microphone and answer out loud. Your phone will ask to use the microphone, and we only record while the button is red."
                        : "Tap the microphone when you're ready to answer."}
                  </p>
                  {micError ? (
                    <div className="stack-sm" style={{ width: "100%" }}>
                      <p className="field-error" role="alert">{micError}</p>
                    </div>
                  ) : null}
                </div>
                {!recording ? (
                  <div className="stack-sm" style={{ alignItems: "center" }}>
                    <button type="button" className="link-btn" onClick={() => switchMode(q.key, "type")}>I&apos;d rather write this one</button>
                    <button type="button" className="link-btn quiet" onClick={skip}>Skip this question</button>
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <label className="sr-only" htmlFor={`t-${q.key}`}>{q.text}</label>
                <textarea
                  id={`t-${q.key}`}
                  className="textarea"
                  rows={6}
                  value={texts[q.key] ?? ""}
                  onChange={(e) => setTexts((t) => ({ ...t, [q.key]: e.target.value }))}
                  autoFocus
                />
                <button type="button" className="btn" onClick={nextTyped}>
                  {qi >= questions.length - 1 || redoing ? "That's everything" : "Next question"}
                </button>
                <div className="stack-sm" style={{ alignItems: "center" }}>
                  {recordable ? <button type="button" className="link-btn" onClick={() => switchMode(q.key, "talk")}>I&apos;d rather say this one out loud</button> : null}
                  <button type="button" className="link-btn quiet" onClick={skip}>Skip this question</button>
                </div>
              </>
            )}
          </div>
        )}

        {screen === "review" && (
          <div className="stack">
            <h1 className="display h1">Here&apos;s what {who} will see.</h1>
            <p>
              {questions.some((x) => modeFor(x.key) === "talk" && server[x.key]?.status === "ready")
                ? "We've written out what you said and taken out the ums and repeats, nothing more. Change anything you like before it's sent."
                : "Read it over and change anything you like before it's sent."}
            </p>
            {questions.map((x, i) => {
              const up = answered[x.key];
              const sv: ServerAnswer | undefined = server[x.key];
              const typed = modeFor(x.key) === "type" || (!sv && !!(texts[x.key] ?? "").trim());
              const status: string = typed
                ? (texts[x.key] ?? "").trim() || up === "typed" ? "typed" : "none"
                : up === "uploading" ? "uploading" : up === "upload-failed" ? "upload-failed" : sv?.status ?? (up === "skipped" || !up ? "none" : "processing");
              const exact = sv?.exact?.trim();
              const showExact = status === "ready" && exact && exact !== (texts[x.key] ?? "").trim();
              return (
                <div key={x.key} className="napkin">
                  <label className="napkin-q" htmlFor={`a-${x.key}`}>{x.text}</label>
                  {status === "none" ? (
                    <p className="soft">You skipped this one.</p>
                  ) : status === "uploading" ? (
                    <p className="soft">Sending your answer…</p>
                  ) : status === "processing" ? (
                    <p className="soft">We&apos;re writing this one out, which takes a few seconds.</p>
                  ) : status === "upload-failed" ? (
                    <div className="stack-sm">
                      <p className="field-error">This answer didn&apos;t send because the connection dropped.</p>
                      <button type="button" className="btn2" onClick={() => cid && failedBlobs.current[x.key] && upload(x.key, failedBlobs.current[x.key], cid)}>Try sending it again</button>
                    </div>
                  ) : (
                    <>
                      {status === "failed" ? <p className="soft" style={{ marginBottom: 6 }}>We couldn&apos;t write this one out, so could you type what you said?</p> : null}
                      {up === "typed" && !(texts[x.key] ?? "").trim() ? <p className="soft" style={{ marginBottom: 6 }}>We can&apos;t take more recordings today, so could you type what you said?</p> : null}
                      <textarea
                        id={`a-${x.key}`}
                        className="textarea"
                        rows={5}
                        value={texts[x.key] ?? ""}
                        onChange={(e) => {
                          setTexts((t) => ({ ...t, [x.key]: e.target.value }));
                          setTouched((t) => ({ ...t, [x.key]: true }));
                        }}
                        style={{ fontWeight: 500 }}
                      />
                      {showExact ? (
                        <button
                          type="button"
                          className="link-btn quiet"
                          style={{ fontSize: 15 }}
                          onClick={() => {
                            setTexts((t) => ({ ...t, [x.key]: exact }));
                            setTouched((t) => ({ ...t, [x.key]: true }));
                          }}
                        >
                          Use my exact words instead
                        </button>
                      ) : null}
                    </>
                  )}
                  <button
                    type="button"
                    className="link-btn"
                    style={{ marginTop: 6, fontSize: 15 }}
                    disabled={status === "uploading"}
                    onClick={() => { setQi(i); setRedoing(true); setScreen("q"); scrollTop(); }}
                  >
                    {status === "none" ? "Answer it now" : typed ? "Go back to this question" : "Record this one again"}
                  </button>
                </div>
              );
            })}
            <div className="grid-2">
              <div>
                <label className="label" htmlFor="c-name">Your name</label>
                <input id="c-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} />
              </div>
              <div>
                <label className="label" htmlFor="c-rel">How you know {props.honoree}</label>
                <input id="c-rel" className="input" value={relationship} onChange={(e) => setRelationship(e.target.value)} maxLength={80} />
              </div>
            </div>
            {anyProcessing ? <p className="soft small">If you send it now, anything still being written out will follow on its own.</p> : null}
            {error ? <p className="field-error" role="alert">{error}</p> : null}
            <button type="button" className="btn" disabled={sending || anyUploading} onClick={() => send()}>
              {sending ? "Sending…" : `Send it to ${who}`}
            </button>
          </div>
        )}

        {screen === "done" && (
          <div className="stack-lg">
            <h1 className="display hero overprint" style={{ marginTop: 8 }}>Thanks, {name.trim() || "friend"}.</h1>
            {firstText ? (
              <div className="napkin drop-in" style={{ transform: `rotate(${napkinRotationClient(cid ?? "x")}deg)` }}>
                <p className="story-text">{firstText.length > 280 ? firstText.slice(0, 277).trimEnd() + "…" : firstText}</p>
                <span className="label napkin-by">{name}{relationship ? ` · ${relationship}` : ""}</span>
              </div>
            ) : null}
            <p>It&apos;s with {who} now, and nobody else will see it, including {props.honoree} and the group chat.</p>
            {emailSaved ? (
              <p className="box-butter">We&apos;ll send you one email after the wedding, and that&apos;s all.</p>
            ) : (
              <form onSubmit={saveEmail} className="stack-sm">
                <label className="label" htmlFor="c-email">Would you like to hear how the speech went?</label>
                <input id="c-email" className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <p className="field-hint" style={{ marginTop: 0 }}>We&apos;ll send you one email after the wedding, and nothing else.</p>
                <button type="submit" className="btn2">Let me know how it went</button>
              </form>
            )}
            <hr className="perf" />
            <p className="small">If you&apos;re giving a speech yourself one day, Word Has It is free to start.</p>
            <Link
              className="link-btn"
              href={`/start?ref=${encodeURIComponent(token)}`}
              onClick={() => { postJSON("/api/events", { name: "start_your_own_clicked", token, visitor: visitorId() }).catch(() => {}); }}
            >
              Start your own →
            </Link>
          </div>
        )}

        {screen === "sent-before" && (
          <div className="stack-lg">
            <h1 className="display h1 overprint">You&apos;ve already sent your story.</h1>
            <p>It&apos;s with {who}, and nobody else can see it. If you&apos;ve thought of another one, you can send that too.</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                try { localStorage.removeItem(storeKey(token)); } catch {}
                pendingCid.current = null; setCid(null); setServer({}); setAnswered({}); setTexts({}); setTouched({}); setAnswerMode({}); setResumable(false);
                setScreen("intro");
              }}
            >
              Send another story
            </button>
          </div>
        )}
      </main>
    </>
  );
}
