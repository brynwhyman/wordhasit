import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  date,
  uuid,
  bigserial,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type Role = "maid-of-honour" | "best-man" | "parent" | "sibling" | "friend" | "other";
export type Tone = "funny" | "balanced" | "heartfelt";
export type ProjectSource = "direct" | "contributor" | "tool-ask" | "tool-questions" | "guide" | "keepsake" | "post-wedding";

export type DraftSections = {
  opening: string;
  stories: string;
  couple: string;
  toast: string;
};
export type SectionKey = keyof DraftSections;

export type RoomFlag = {
  id: string;
  section: SectionKey;
  quote: string;
  reason: string;
  category: string;
  status: "open" | "kept" | "cut";
};

export type CueCard = { section: SectionKey; title: string; bullets: string[] };

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  name: text("name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("users_email_idx").on(t.email)]);

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const magicLinks = pgTable("magic_links", {
  tokenHash: text("token_hash").primaryKey(),
  email: text("email").notNull(),
  redirectTo: text("redirect_to"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projects = pgTable("projects", {
  id: text("id").primaryKey(),
  /** The public slug in /p/[token]; looks like "priya-k8f2". */
  contributorToken: text("contributor_token").notNull(),
  /** Hash of a secret held in the creator's browser, so only they can claim an unclaimed link. */
  creatorSecretHash: text("creator_secret_hash").notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  organiserEmail: text("organiser_email"),
  organiserName: text("organiser_name"),
  /** "wedding" for v1; kept so other occasions can be added without a migration. */
  occasion: text("occasion").notNull().default("wedding"),
  role: text("role").$type<Role>().notNull(),
  /** What the organiser typed when none of the role chips fit ("Bridesmaid", "Officiant"). Only set when role is "other". */
  roleLabel: text("role_label"),
  /** The organiser's own wording for the group-chat message; the link is always added after it. */
  inviteIntro: text("invite_intro"),
  honoreeName: text("honoree_name").notNull(),
  partnerName: text("partner_name"),
  weddingDate: date("wedding_date"),
  tone: text("tone").$type<Tone>(),
  lengthMinutes: integer("length_minutes"),
  voiceSample: text("voice_sample"),
  creditContributors: boolean("credit_contributors").notNull().default(true),
  claimedAt: timestamp("claimed_at", { withTimezone: true }),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  comped: boolean("comped").notNull().default(false),
  keepsakePaidAt: timestamp("keepsake_paid_at", { withTimezone: true }),
  keepsakeToken: text("keepsake_token"),
  source: text("source").$type<ProjectSource>().notNull().default("direct"),
  sourceProjectId: text("source_project_id"),
  /** Set while a draft or section is being written, so a reload doesn't start a second one. */
  draftJobStartedAt: timestamp("draft_job_started_at", { withTimezone: true }),
  draftJobError: text("draft_job_error"),
  lastDigestAt: timestamp("last_digest_at", { withTimezone: true }),
  postWeddingSentAt: timestamp("post_wedding_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("projects_contributor_token_idx").on(t.contributorToken),
  uniqueIndex("projects_keepsake_token_idx").on(t.keepsakeToken),
  index("projects_user_idx").on(t.userId),
]);

export const contributions = pgTable("contributions", {
  /** Long random id: knowing it is what lets a contributor resume and edit their own answers. */
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  name: text("name"),
  relationship: text("relationship"),
  mode: text("mode").$type<"talk" | "type">().notNull(),
  email: text("email"),
  /** Organiser can hide a contribution from the dashboard and draft. */
  approved: boolean("approved").notNull().default(true),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  postWeddingSentAt: timestamp("post_wedding_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("contributions_project_idx").on(t.projectId)]);

export type AnswerStatus = "processing" | "ready" | "failed" | "typed";

export const answers = pgTable("answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  contributionId: text("contribution_id").notNull().references(() => contributions.id, { onDelete: "cascade" }),
  questionKey: text("question_key").notNull(),
  questionText: text("question_text").notNull(),
  audioKey: text("audio_key"),
  audioMime: text("audio_mime"),
  durationMs: integer("duration_ms"),
  status: text("status").$type<AnswerStatus>().notNull(),
  rawTranscript: text("raw_transcript"),
  tidiedText: text("tidied_text"),
  editedText: text("edited_text"),
  starred: boolean("starred").notNull().default(false),
  skipped: boolean("skipped").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("answers_contribution_idx").on(t.contributionId)]);

export const drafts = pgTable("drafts", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  version: integer("version").notNull(),
  sections: jsonb("sections").$type<DraftSections>().notNull(),
  flags: jsonb("flags").$type<RoomFlag[]>().notNull().default([]),
  roomCheckedAt: timestamp("room_checked_at", { withTimezone: true }),
  cueCards: jsonb("cue_cards").$type<CueCard[] | null>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("drafts_project_idx").on(t.projectId)]);

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: text("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  stripeSessionId: text("stripe_session_id").notNull(),
  product: text("product").$type<"speech" | "keepsake">().notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull().default("usd"),
  status: text("status").$type<"pending" | "paid" | "failed" | "expired" | "refunded">().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("payments_session_idx").on(t.stripeSessionId)]);

export const events = pgTable("events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: text("name").notNull(),
  projectId: text("project_id"),
  distinctId: text("distinct_id"),
  props: jsonb("props").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("events_name_idx").on(t.name, t.createdAt), index("events_project_idx").on(t.projectId)]);

/** Fixed-window counters for rate limiting public endpoints, keyed by action and IP. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
});

export const emailOutbox = pgTable("email_outbox", {
  id: uuid("id").primaryKey().defaultRandom(),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  html: text("html").notNull(),
  text: text("text").notNull(),
  kind: text("kind").notNull(),
  providerId: text("provider_id"),
  error: text("error"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Project = typeof projects.$inferSelect;
export type Contribution = typeof contributions.$inferSelect;
export type Answer = typeof answers.$inferSelect;
export type Draft = typeof drafts.$inferSelect;
