import "server-only";
import { getDb, schema } from "./db";
import { env } from "./env";

export const EVENTS = [
  "project_created",
  "project_claimed",
  "invite_copied",
  "invite_shared",
  "contributor_page_opened",
  "story_started",
  "story_submitted",
  "nudge_generated",
  "draft_unlocked",
  "keepsake_bought",
  "start_your_own_clicked",
  "tool_message_generated",
  "tool_converted",
] as const;
export type EventName = (typeof EVENTS)[number];

/**
 * Events go to our own table (the admin loop numbers are computed from it,
 * so they work without PostHog) and, when configured, on to PostHog.
 */
export async function track(name: EventName, opts: { projectId?: string | null; distinctId?: string | null; props?: Record<string, unknown> } = {}) {
  try {
    const db = await getDb();
    await db.insert(schema.events).values({
      name,
      projectId: opts.projectId ?? null,
      distinctId: opts.distinctId ?? null,
      props: opts.props ?? {},
    });
  } catch (err) {
    console.error("[analytics] failed to record", name, err);
  }
  if (env.posthogKey) {
    fetch(`${env.posthogHost}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: env.posthogKey,
        event: name,
        distinct_id: opts.distinctId ?? opts.projectId ?? "anonymous",
        properties: { ...opts.props, project_id: opts.projectId ?? undefined, $process_person_profile: false },
      }),
    }).catch((err) => console.error("[analytics] posthog", err));
  }
}
