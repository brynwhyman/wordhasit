import "server-only";
import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "./db";
import { env } from "./env";
import { randomId, sha256, safeEqual } from "./ids";
import { sendEmail } from "./email/send";
import { magicLinkEmail } from "./email/templates";

// In production the __Host- prefix makes the browser refuse these cookies unless they're
// Secure, host-only and site-wide, so a subdomain can never set or overwrite them.
const COOKIE_PREFIX = env.isProd ? "__Host-" : "";
const SESSION_COOKIE = `${COOKIE_PREFIX}whi_session`;
const SESSION_DAYS = 60;
const CREATOR_COOKIE_PREFIX = `${COOKIE_PREFIX}whi_creator_`;

/**
 * Organisers sign in with a magic link; there are no passwords. Sessions are
 * opaque random tokens stored hashed. (The brief suggested Supabase Auth; we
 * run our own because it is ~100 lines, works offline in development, and
 * keeps auth independent of the database host.)
 */
export async function findOrCreateUser(emailRaw: string) {
  const email = emailRaw.trim().toLowerCase();
  const db = await getDb();
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (existing) return existing;
  const [created] = await db.insert(schema.users).values({ email }).onConflictDoNothing().returning();
  return created ?? (await db.query.users.findFirst({ where: eq(schema.users.email, email) }))!;
}

export async function startSession(userId: string) {
  const token = randomId(40);
  const db = await getDb();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(schema.sessions).values({ tokenHash: sha256(token), userId, expiresAt });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: env.isProd, sameSite: "lax", path: "/", expires: expiresAt });
}

export async function currentUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const session = await db.query.sessions.findFirst({
    where: and(eq(schema.sessions.tokenHash, sha256(token)), gt(schema.sessions.expiresAt, new Date())),
  });
  if (!session) return null;
  return (await db.query.users.findFirst({ where: eq(schema.users.id, session.userId) })) ?? null;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, sha256(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export class TooManyLinks extends Error {}

export async function sendMagicLink(emailRaw: string, redirectTo = "/projects") {
  const email = emailRaw.trim().toLowerCase();
  const token = randomId(40);
  const db = await getDb();
  // At most five links an hour per address, so the form can't be used to flood someone's inbox.
  const recent = await db.query.magicLinks.findMany({
    where: and(eq(schema.magicLinks.email, email), gt(schema.magicLinks.createdAt, new Date(Date.now() - 60 * 60_000))),
    columns: { tokenHash: true },
  });
  if (recent.length >= 5) throw new TooManyLinks();
  await db.insert(schema.magicLinks).values({
    tokenHash: sha256(token),
    email,
    redirectTo: safeRedirect(redirectTo),
    expiresAt: new Date(Date.now() + 60 * 60_000),
  });
  const link = `${env.appUrl}/auth/callback?token=${token}`;
  const mail = magicLinkEmail(link);
  await sendEmail({ to: email, ...mail, kind: "magic-link" });
  return link;
}

/** Only same-site paths: "/x" is fine, "//evil.com" and "https://…" are not. */
export function safeRedirect(path: string | null | undefined, fallback = "/projects"): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  return path;
}

export async function redeemMagicLink(token: string): Promise<{ userId: string; redirectTo: string } | null> {
  const db = await getDb();
  const link = await db.query.magicLinks.findFirst({
    where: and(eq(schema.magicLinks.tokenHash, sha256(token)), isNull(schema.magicLinks.usedAt), gt(schema.magicLinks.expiresAt, new Date())),
  });
  if (!link) return null;
  // Claim the link atomically so two simultaneous clicks can't both sign in.
  const won = await db
    .update(schema.magicLinks)
    .set({ usedAt: new Date() })
    .where(and(eq(schema.magicLinks.tokenHash, link.tokenHash), isNull(schema.magicLinks.usedAt)))
    .returning({ tokenHash: schema.magicLinks.tokenHash });
  if (won.length === 0) return null;
  const user = await findOrCreateUser(link.email);
  // Projects claimed with this email become this account's once the email is proven.
  await db
    .update(schema.projects)
    .set({ userId: user.id })
    .where(and(eq(schema.projects.organiserEmail, link.email), isNull(schema.projects.userId)));
  return { userId: user.id, redirectTo: safeRedirect(link.redirectTo) };
}

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  if (!env.isProd && env.adminEmails.length === 0) return true; // local dev: everyone is admin
  return env.adminEmails.includes(email.toLowerCase());
}

/** The browser that created an unclaimed project holds a secret for it. */
export async function setCreatorSecret(projectId: string, secret: string) {
  const jar = await cookies();
  jar.set(CREATOR_COOKIE_PREFIX + projectId, secret, { httpOnly: true, secure: env.isProd, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400 });
}

export async function holdsCreatorSecret(projectId: string, secretHash: string): Promise<boolean> {
  const jar = await cookies();
  const secret = jar.get(CREATOR_COOKIE_PREFIX + projectId)?.value;
  return !!secret && safeEqual(sha256(secret), secretHash);
}
