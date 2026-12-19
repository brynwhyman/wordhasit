import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { pruneRateLimits } from "@/lib/rate-limit";
import { pingNewPosts } from "@/lib/indexnow";
import { safeEqual } from "@/lib/ids";
import { enforceRetention, expireUnclaimed, pruneAuth, retryStuckAnswers, sendDigests, sendPostWedding } from "@/lib/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Vercel Cron calls this once a day with `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  if (env.cronSecret ? !safeEqual(auth, `Bearer ${env.cronSecret}`) : env.isProd) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  const results: Record<string, number | string> = {};
  const run = async (name: string, fn: () => Promise<number | void>) => {
    try {
      results[name] = (await fn()) ?? "ok";
    } catch (e) {
      console.error(`[cron] ${name} failed`, e);
      results[name] = "failed";
    }
  };
  await run("retryStuckAnswers", retryStuckAnswers);
  await run("digests", sendDigests);
  await run("postWedding", sendPostWedding);
  await run("expireUnclaimed", expireUnclaimed);
  await run("retention", enforceRetention);
  await run("pruneAuth", pruneAuth);
  await run("pruneRateLimits", () => pruneRateLimits());
  // Runs at 17:00 UTC, so a post that went live at midnight UTC today is announced the same day.
  if (env.isProd) await run("indexNow", () => pingNewPosts());
  return NextResponse.json(results);
}
