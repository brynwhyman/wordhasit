/** Wedding dates are stored as plain "YYYY-MM-DD" strings, with no time zone. */

export function todayISO(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function daysUntil(dateISO: string | null | undefined, now = new Date()): number | null {
  if (!dateISO) return null;
  const target = Date.UTC(+dateISO.slice(0, 4), +dateISO.slice(5, 7) - 1, +dateISO.slice(8, 10));
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - today) / 86_400_000);
}

export function formatWeddingDate(dateISO: string | null | undefined, style: "long" | "short" = "long"): string {
  if (!dateISO) return "";
  const d = new Date(`${dateISO}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: style === "long" ? "long" : undefined,
    day: "numeric",
    month: "long",
  });
}

export function addDays(dateISO: string, days: number): string {
  const d = new Date(`${dateISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isLate(dateISO: string | null | undefined, now = new Date()): boolean {
  const d = daysUntil(dateISO, now);
  return d !== null && d >= 0 && d < 7;
}
