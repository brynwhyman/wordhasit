import Link from "next/link";
import type { Role } from "@/lib/db/schema";

/** The start button at the end of every guide, speech and post. */
export function StartCta({ role, source = "guide", headline = "Get the stories in one place." }: { role?: Role; source?: string; headline?: string }) {
  const q = new URLSearchParams({ source });
  if (role) q.set("role", role);
  return (
    <aside className="box-cobalt stack" style={{ marginTop: 16 }}>
      <h2 className="display h2" style={{ color: "var(--paper-text)" }}>{headline}</h2>
      <p style={{ color: "var(--paper-text)" }}>
        Send one link to the group chat. Friends talk or type their stories in a couple of minutes, only you see them, and collecting is free.
      </p>
      <Link className="btn" href={`/start?${q}`} style={{ background: "var(--butter)", color: "var(--on-butter)" }}>
        Start collecting stories
      </Link>
    </aside>
  );
}
