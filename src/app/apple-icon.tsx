import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { TOKENS as T } from "@/lib/tokens";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Apple touch icon: the matchbook with "WHI" stacked, square so iOS can round it. */
export default async function AppleIcon() {
  const font = await readFile(join(process.cwd(), "src/assets/fonts/BigShoulders-Black.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: 180, height: 180, display: "flex", flexDirection: "column", background: T.cobalt,  overflow: "hidden" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "Big Shoulders", fontSize: 50, lineHeight: 0.85, color: T.paper }}>
          <span>W</span>
          <span>H</span>
          <span>I</span>
        </div>
        <div style={{ height: 30, background: T.butter, borderTop: `6px solid ${T.ink}` }} />
      </div>
    ),
    { ...size, fonts: [{ name: "Big Shoulders", data: font, weight: 900, style: "normal" }] },
  );
}
