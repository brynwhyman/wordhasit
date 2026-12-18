import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "./db";

type Row = Record<string, unknown>;
const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

/** The loop numbers from the brief, over the last `days` days. */
export async function loopMetrics(days = 30) {
  const db = await getDb();
  const since = new Date(Date.now() - days * 86_400_000);
  // postgres-js returns an array; PGlite returns { rows }.
  const one = async (q: ReturnType<typeof sql>): Promise<unknown> => db.execute(q);
  const rows = (r: unknown): Row[] => (Array.isArray(r) ? (r as Row[]) : ((r as { rows?: Row[] }).rows ?? []));

  const ev = rows(
    await one(sql`select name, count(*)::int as n, count(distinct distinct_id)::int as people from events where created_at >= ${since.toISOString()}::timestamptz group by name`),
  );
  const count = (name: string) => num(ev.find((e) => e.name === name)?.n);

  const perProject = rows(
    await one(sql`
      select p.id, p.source, p.paid_at is not null or p.comped as unlocked,
        (select count(*) from answers a join contributions c on c.id = a.contribution_id
          where c.project_id = p.id and c.submitted_at is not null and c.approved and coalesce(a.edited_text, a.tidied_text, '') <> '')::int as stories
      from projects p where p.created_at >= ${since}`),
  );
  const storyCounts = perProject.map((p) => num(p.stories)).sort((a, b) => a - b);
  const median = storyCounts.length ? (storyCounts.length % 2 ? storyCounts[(storyCounts.length - 1) / 2] : (storyCounts[storyCounts.length / 2 - 1] + storyCounts[storyCounts.length / 2]) / 2) : 0;
  const ready = perProject.filter((p) => num(p.stories) >= 2);
  const unlocked = perProject.filter((p) => p.unlocked === true);
  const fromContributor = perProject.filter((p) => p.source === "contributor" || p.source === "post-wedding").length;

  const opened = count("contributor_page_opened");
  const submitted = count("story_submitted");
  return {
    days,
    projects: perProject.length,
    opened,
    submitted,
    openToSubmit: opened ? submitted / opened : null,
    medianStories: median,
    projectsWithStories: perProject.filter((p) => num(p.stories) > 0).length,
    unlockRate: ready.length ? unlocked.length / ready.length : null,
    unlocked: unlocked.length,
    keepsakes: count("keepsake_bought"),
    startYourOwnClicks: count("start_your_own_clicked"),
    newFromContributors: fromContributor,
    loopShare: perProject.length ? fromContributor / perProject.length : null,
    invitesCopied: count("invite_copied") + count("invite_shared"),
    nudges: count("nudge_generated"),
    toolConversions: count("tool_converted"),
  };
}
