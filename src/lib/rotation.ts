/** Stable rotation between −1.5° and +1.5°, derived from a story id, identical on server and client. */
export function napkinRotationClient(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.round(((((h >>> 0) % 301) / 100) - 1.5) * 10) / 10;
}
