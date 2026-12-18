import "server-only";

/**
 * One place to read configuration. Every external service is optional in
 * development: when its key is missing the app falls back to a local
 * implementation (PGlite, local file storage, console email, Claude CLI,
 * simulated checkout). In production, `assertProductionConfig` refuses to
 * run with fallbacks that would lose data or money.
 */
function read(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() !== "" ? v.trim() : undefined;
}

export const env = {
  isProd: process.env.NODE_ENV === "production",
  appUrl: (read("APP_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
  adminEmails: (read("ADMIN_EMAILS") ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  cronSecret: read("CRON_SECRET"),

  databaseUrl: read("DATABASE_URL"),
  pgliteDir: read("PGLITE_DIR") ?? ".data/pglite",

  supabaseUrl: read("SUPABASE_URL"),
  supabaseServiceKey: read("SUPABASE_SERVICE_ROLE_KEY"),
  supabaseBucket: read("SUPABASE_AUDIO_BUCKET") ?? "audio",
  localStorageDir: read("LOCAL_STORAGE_DIR") ?? ".data/uploads",

  stripeSecretKey: read("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: read("STRIPE_WEBHOOK_SECRET"),
  stripeAutomaticTax: read("STRIPE_AUTOMATIC_TAX") === "true",
  allowFakePayments: read("ALLOW_FAKE_PAYMENTS") === "true" || process.env.NODE_ENV !== "production",

  resendApiKey: read("RESEND_API_KEY"),
  emailFrom: read("EMAIL_FROM") ?? "Word Has It <hello@wordhasit.com>",

  llmProvider: read("LLM_PROVIDER"), // "anthropic" | "claude-cli"
  anthropicApiKey: read("ANTHROPIC_API_KEY"),
  anthropicModel: read("ANTHROPIC_MODEL") ?? "claude-opus-5-5",
  claudeCliPath: read("CLAUDE_CLI_PATH") ?? "claude",

  deepgramApiKey: read("DEEPGRAM_API_KEY"),

  posthogKey: read("POSTHOG_KEY"),
  posthogHost: read("POSTHOG_HOST") ?? "https://us.i.posthog.com",
};

export function assertProductionConfig(): string[] {
  const missing: string[] = [];
  if (!env.isProd) return missing;
  if (!env.databaseUrl) missing.push("DATABASE_URL");
  if (!env.supabaseUrl || !env.supabaseServiceKey) missing.push("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  if (!env.resendApiKey) missing.push("RESEND_API_KEY");
  if (!env.anthropicApiKey) missing.push("ANTHROPIC_API_KEY");
  if (!env.deepgramApiKey) missing.push("DEEPGRAM_API_KEY");
  if (!env.stripeSecretKey || !env.stripeWebhookSecret) missing.push("STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET");
  if (!env.cronSecret) missing.push("CRON_SECRET");
  return missing;
}
