/** Public site URL, safe to import anywhere (no secrets). */
export function siteUrl(): string {
  return (process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function siteHost(): string {
  return siteUrl().replace(/^https?:\/\//, "");
}

/** Where people write to us, including deletion requests. */
export function contactEmail(): string {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@wordhasit.app";
}
