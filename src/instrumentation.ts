/** Runs once when the server starts. In production, shout about missing configuration rather than failing quietly later. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { assertProductionConfig } = await import("./lib/env");
  const missing = assertProductionConfig();
  if (missing.length) console.error(`[config] Missing production settings: ${missing.join(", ")}. Features that need them will fall back or fail.`);
}
