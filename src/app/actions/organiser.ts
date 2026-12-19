"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/lib/db";
import { createProject, deleteProject, isUnlocked, latestDraft, loadStories, minStoriesFor, organiserAccess, projectByToken } from "@/lib/projects";
import { track } from "@/lib/analytics";
import { allow } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { inviteMessage, isRole, MAX_INVITE_INTRO, nudgeMessage, shortLink } from "@/lib/copy";
import { daysUntil, isLate } from "@/lib/dates";
import { TooManyLinks, redeemMagicLink, safeRedirect, sendMagicLink, signOut, startSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email/send";
import { projectSavedEmail } from "@/lib/email/templates";
import { createCheckout, paymentsMode, type CheckoutStart } from "@/lib/payments";
import type { ProjectSource, Tone } from "@/lib/db/schema";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .nullable()
  .or(z.literal(""));

const CreateSchema = z.object({
  honoreeName: z.string().trim().min(1, "Add the name of the person the speech is for.").max(60),
  role: z.string().refine(isRole, "Pick your role."),
  roleLabel: z.string().trim().max(40, "Keep your role to a few words.").optional().nullable(),
  inviteIntro: z.string().trim().max(MAX_INVITE_INTRO, "Your message is a bit long for a group chat, so try trimming it.").optional().nullable(),
  partnerName: z.string().trim().max(60).optional().nullable(),
  weddingDate: dateSchema,
  organiserName: z.string().trim().max(60).optional().nullable(),
  source: z.enum(["direct", "contributor", "tool-ask", "tool-questions", "guide", "keepsake", "post-wedding"]).optional(),
  ref: z.string().max(40).optional().nullable(),
});

export type CreateResult = { ok: true; projectId: string; link: string; message: string; late: boolean } | { ok: false; error: string };

export async function createProjectAction(input: z.input<typeof CreateSchema>): Promise<CreateResult> {
  if (!(await allow("create", 20, 3600))) return { ok: false, error: "You've made a lot of links in the last hour. Please wait a little and try again." };
  const parsed = CreateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Something's missing." };
  const d = parsed.data;
  if (d.role === "other" && !d.roleLabel) return { ok: false, error: "Tell us what you are to them, like bridesmaid or officiant." };
  let sourceProjectId: string | null = null;
  let source: ProjectSource = d.source ?? "direct";
  if (d.ref) {
    // "Start your own" from a contributor page carries that project's public token.
    const from = await projectByToken(d.ref);
    if (from) {
      sourceProjectId = from.id;
      source = d.source && d.source !== "direct" ? d.source : "contributor";
    }
  }
  const project = await createProject({
    honoreeName: d.honoreeName,
    role: d.role as never,
    roleLabel: d.roleLabel,
    inviteIntro: d.inviteIntro,
    partnerName: d.partnerName,
    weddingDate: d.weddingDate || null,
    organiserName: d.organiserName,
    source,
    sourceProjectId,
  });
  await track("project_created", { projectId: project.id, props: { source, role: project.role, from_project: sourceProjectId } });
  const link = `${env.appUrl}/p/${project.contributorToken}`;
  const late = isLate(project.weddingDate);
  return { ok: true, projectId: project.id, link, message: inviteMessage({ role: project.role, honoree: project.honoreeName, link: shortLink(env.appUrl, project.contributorToken), late, intro: project.inviteIntro }), late };
}

export async function trackInviteAction(projectId: string, how: "copied" | "shared") {
  const access = await organiserAccess(projectId);
  if (!access) return;
  await track(how === "copied" ? "invite_copied" : "invite_shared", { projectId });
}

const ClaimSchema = z.object({ projectId: z.string(), email: z.string().trim().email("That email doesn't look right.").max(200) });

export async function claimProjectAction(input: z.input<typeof ClaimSchema>): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await allow("claim", 10, 3600))) return { ok: false, error: "Too many tries. Please wait a few minutes." };
  const parsed = ClaimSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the email address." };
  const access = await organiserAccess(parsed.data.projectId);
  if (!access) return { ok: false, error: "We couldn't find that link on this device." };
  const email = parsed.data.email.toLowerCase();
  const db = await getDb();
  await db
    .update(schema.projects)
    .set({ organiserEmail: email, claimedAt: access.project.claimedAt ?? new Date() })
    .where(eq(schema.projects.id, access.project.id));
  await track("project_claimed", { projectId: access.project.id });
  const dashboard = `/projects/${access.project.id}`;
  const mail = projectSavedEmail({
    honoree: access.project.honoreeName,
    dashboardLink: `${env.appUrl}${dashboard}`,
    contributorLink: `${env.appUrl}/p/${access.project.contributorToken}`,
  });
  await sendEmail({ to: email, ...mail, kind: "project-saved" }).catch((e) => console.error(e));
  if (!access.isOwner) await sendMagicLink(email, dashboard).catch((e) => console.error(e));
  return { ok: true };
}

const DetailsSchema = z.object({
  projectId: z.string(),
  organiserName: z.string().trim().max(60).optional().nullable(),
  partnerName: z.string().trim().max(60).optional().nullable(),
  weddingDate: dateSchema,
});

export async function updateDetailsAction(input: z.input<typeof DetailsSchema>) {
  const parsed = DetailsSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Check the date." };
  const access = await organiserAccess(parsed.data.projectId);
  if (!access) return { ok: false as const, error: "Not found." };
  const db = await getDb();
  await db
    .update(schema.projects)
    .set({
      organiserName: parsed.data.organiserName || null,
      partnerName: parsed.data.partnerName || null,
      weddingDate: parsed.data.weddingDate || null,
    })
    .where(eq(schema.projects.id, access.project.id));
  revalidatePath(`/projects/${access.project.id}`);
  return { ok: true as const };
}

export async function nudgeAction(projectId: string, n: number): Promise<string | null> {
  const access = await organiserAccess(projectId);
  if (!access) return null;
  const { contributions, stories } = await loadStories(projectId);
  const names = contributions.map((c) => c.name).filter((x): x is string => !!x);
  await track("nudge_generated", { projectId, props: { n } });
  return nudgeMessage({
    n,
    count: stories.length,
    names,
    honoree: access.project.honoreeName,
    link: shortLink(env.appUrl, access.project.contributorToken),
    daysLeft: daysUntil(access.project.weddingDate),
  });
}

export async function setAnswerFlagsAction(input: { projectId: string; answerId: string; starred?: boolean; skipped?: boolean }) {
  const access = await organiserAccess(input.projectId);
  if (!access) return;
  const db = await getDb();
  const { stories } = await loadStories(input.projectId);
  if (!stories.some((s) => s.id === input.answerId)) return;
  const patch: { starred?: boolean; skipped?: boolean } = {};
  if (typeof input.starred === "boolean") patch.starred = input.starred;
  if (typeof input.skipped === "boolean") patch.skipped = input.skipped;
  await db.update(schema.answers).set(patch).where(eq(schema.answers.id, input.answerId));
}

export async function hideContributionAction(projectId: string, contributionId: string, hidden: boolean) {
  const access = await organiserAccess(projectId);
  if (!access) return;
  const db = await getDb();
  await db
    .update(schema.contributions)
    .set({ approved: !hidden })
    .where(and(eq(schema.contributions.id, contributionId), eq(schema.contributions.projectId, projectId)));
  revalidatePath(`/projects/${projectId}`);
}

const VoiceSchema = z.object({
  projectId: z.string(),
  lengthMinutes: z.coerce.number().int().min(3).max(5),
  tone: z.enum(["funny", "balanced", "heartfelt"]),
  voiceSample: z.string().trim().max(4000).optional().nullable(),
  creditContributors: z.boolean(),
});

/** Save the three voice answers, then either go straight to the draft (paid/comped) or to checkout. */
export async function saveVoiceAndContinueAction(input: z.input<typeof VoiceSchema>): Promise<{ ok: false; error: string } | ({ ok: true } & CheckoutStart)> {
  const parsed = VoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Pick a length and a mix." };
  const access = await organiserAccess(parsed.data.projectId);
  if (!access) return { ok: false, error: "Not found." };
  const { project } = access;
  const { stories } = await loadStories(project.id);
  const usable = stories.filter((s) => !s.skipped);
  const min = minStoriesFor(project);
  if (usable.length < min) return { ok: false, error: `You need at least ${min} stories to write from, and you have ${usable.length} so far.` };
  const db = await getDb();
  await db
    .update(schema.projects)
    .set({
      lengthMinutes: parsed.data.lengthMinutes,
      tone: parsed.data.tone as Tone,
      voiceSample: parsed.data.voiceSample || null,
      creditContributors: parsed.data.creditContributors,
    })
    .where(eq(schema.projects.id, project.id));
  if (isUnlocked(project)) return { ok: true, url: `/projects/${project.id}/draft` };
  if (paymentsMode() === "off") return { ok: false, error: "Payments aren't switched on yet. Please try again soon." };
  return { ok: true, ...(await createCheckout({ projectId: project.id, product: "speech", customerEmail: project.organiserEmail, honoree: project.honoreeName })) };
}

export async function buyKeepsakeAction(projectId: string): Promise<{ ok: false; error: string } | ({ ok: true } & CheckoutStart)> {
  const access = await organiserAccess(projectId);
  if (!access) return { ok: false, error: "Not found." };
  if (access.project.keepsakePaidAt) return { ok: true, url: `/projects/${projectId}/keepsake` };
  if (paymentsMode() === "off") return { ok: false, error: "Payments aren't switched on yet." };
  return { ok: true, ...(await createCheckout({ projectId, product: "keepsake", customerEmail: access.project.organiserEmail, honoree: access.project.honoreeName })) };
}

export async function deleteProjectAction(projectId: string, confirmName: string) {
  const access = await organiserAccess(projectId);
  if (!access) return { ok: false as const, error: "Not found." };
  if (confirmName.trim().toLowerCase() !== access.project.honoreeName.trim().toLowerCase()) {
    return { ok: false as const, error: `Type ${access.project.honoreeName} to confirm.` };
  }
  await deleteProject(projectId);
  redirect("/projects?deleted=1");
}

export async function requestSignInAction(_prev: unknown, form: FormData): Promise<{ sent: boolean; error?: string; devLink?: string }> {
  if (!(await allow("signin", 10, 3600))) return { sent: false, error: "Too many tries from this connection. Please wait a few minutes." };
  const email = String(form.get("email") ?? "").trim();
  const next = String(form.get("next") ?? "/projects");
  if (!z.string().email().safeParse(email).success) return { sent: false, error: "That email doesn't look right." };
  let link: string;
  try {
    link = await sendMagicLink(email, safeRedirect(next));
  } catch (e) {
    if (e instanceof TooManyLinks) return { sent: false, error: "We've sent a few links to that address already. Check your inbox, or try again in an hour." };
    throw e;
  }
  // In local development without email, show the link so you can click it.
  return { sent: true, devLink: env.brevoApiKey || env.isProd ? undefined : link };
}

export async function signOutAction() {
  await signOut();
  redirect("/");
}

export async function draftExists(projectId: string) {
  return !!(await latestDraft(projectId));
}

/** Magic links land on a page with a button, so email scanners that pre-open links can't use them up. */
export async function redeemSignInAction(form: FormData) {
  const token = String(form.get("token") ?? "");
  const res = await redeemMagicLink(token);
  if (!res) redirect("/signin?expired=1");
  await startSession(res.userId);
  redirect(res.redirectTo);
}
