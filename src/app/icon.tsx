import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { TOKENS as T } from "@/lib/tokens";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Favicon: a tiny matchbook with "WHI" stacked. */
export default async function Icon() {
  const font = await readFile(join(process.cwd(), "src/assets/fonts/BigShoulders-Black.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: 64, height: 64, display: "flex", flexDirection: "column", background: T.cobalt, border: `3px solid ${T.ink}`, borderRadius: 6, overflow: "hidden" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "Big Shoulders", fontSize: 17, lineHeight: 0.85, color: T.paper }}>
          <span>W</span>
          <span>H</span>
          <span>I</span>
        </div>
        <div style={{ height: 11, background: T.butter, borderTop: `3px solid ${T.ink}` }} />
      </div>
    ),
    { ...size, fonts: [{ name: "Big Shoulders", data: font, weight: 900, style: "normal" }] },
  );
}
