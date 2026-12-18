"use client";

import { useEffect, useRef, useState } from "react";

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function Rehearse({ text, targetMinutes }: { text: string; targetMinutes: number }) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const startedAt = useRef<number | null>(null);
  const base = useRef(0);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed(base.current + (Date.now() - (startedAt.current ?? Date.now()))), 250);
    return () => clearInterval(t);
  }, [running]);

  const toggle = async () => {
    if (running) {
      base.current = elapsed;
      setRunning(false);
      await wake.current?.release().catch(() => {});
      wake.current = null;
      return;
    }
    startedAt.current = Date.now();
    setRunning(true);
    try {
      // Keep the screen on while they read.
      const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
      wake.current = (await nav.wakeLock?.request("screen")) ?? null;
    } catch {
      /* not supported */
    }
  };

  const reset = () => {
    if (elapsed > 5000) setLaps([elapsed, ...laps].slice(0, 5));
    base.current = 0;
    setElapsed(0);
    setRunning(false);
  };

  const target = targetMinutes * 60_000;
  const over = elapsed > target * 1.1;

  return (
    <div className="stack-xl">
      <div className="box stack-sm" style={{ position: "sticky", top: 8, zIndex: 5 }}>
        <span className="label">Aim for {targetMinutes} minutes</span>
        <span className="num" style={{ display: "block", fontSize: 56, color: over ? "var(--cherry)" : "var(--cobalt)" }} aria-live="off">
          {fmt(elapsed)}
        </span>
        <div className="row-actions" style={{ marginTop: 0 }}>
          <button type="button" className="btn btn-inline" onClick={toggle}>{running ? "Pause" : elapsed ? "Keep going" : "Start the timer"}</button>
          {elapsed > 0 ? <button type="button" className="btn2 btn-inline" onClick={reset}>Start over</button> : null}
        </div>
        {over ? <p className="small">You&apos;re running long. Most speeches land best when they finish a little early.</p> : null}
        {laps.length ? <p className="small soft">Earlier run-throughs: {laps.map(fmt).join(", ")}</p> : null}
      </div>
      <div className="teleprompter">{text}</div>
    </div>
  );
}
