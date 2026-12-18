import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { TOKENS as T } from "./tokens";
import { siteHost } from "./site";

export const OG_SIZE = { width: 1200, height: 630 };

const fontDir = join(process.cwd(), "src/assets/fonts");
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 900; style: "normal" }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(join(fontDir, "BigShoulders-Black.ttf")).then((data) => ({ name: "Big Shoulders", data, weight: 900 as const, style: "normal" as const })),
    readFile(join(fontDir, "SchibstedGrotesk-Medium.ttf")).then((data) => ({ name: "Schibsted Grotesk", data, weight: 500 as const, style: "normal" as const })),
    readFile(join(fontDir, "SchibstedGrotesk-Bold.ttf")).then((data) => ({ name: "Schibsted Grotesk", data, weight: 700 as const, style: "normal" as const })),
  ]);
  return fonts;
}

/**
 * The share card: the matchbook on the left, the line on the right, big
 * enough to read at thumbnail size in iMessage and WhatsApp.
 */
export async function matchbookCard(opts: { headline: string; sub?: string; matchTop?: string; matchStrip?: string }) {
  const len = opts.headline.length;
  const size = len > 56 ? 66 : len > 44 ? 76 : len > 30 ? 88 : 100;
  // Long descriptions would push the card off the bottom, so cut at a word boundary.
  const sub = opts.sub && opts.sub.length > 130 ? `${opts.sub.slice(0, 130).replace(/\s+\S*$/, "")}…` : opts.sub;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64, padding: "0 72px", background: T.paper, fontFamily: "Schibsted Grotesk", color: T.ink }}>
        <div
          style={{
            width: 300, height: 470, flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "space-between",
            background: T.cobalt, border: `4px solid ${T.ink}`, borderRadius: 8, overflow: "hidden", transform: "rotate(-3deg)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", padding: "30px 26px 0", gap: 18 }}>
            <div style={{ display: "flex", flexDirection: "column", fontFamily: "Big Shoulders", fontWeight: 900, fontSize: 92, lineHeight: 0.86, color: T.paper, textTransform: "uppercase" }}>
              {(opts.matchTop ?? "Word has it").split(" ").map((w, i) => (
                <span key={i}>{w}</span>
              ))}
            </div>
            <div style={{ width: 64, borderTop: `4px dashed ${T.butter}` }} />
          </div>
          <div style={{ display: "flex", background: T.butter, borderTop: `4px solid ${T.ink}`, padding: "18px 26px", fontFamily: "Big Shoulders", fontWeight: 900, fontSize: 34, color: T.ink, textTransform: "uppercase" }}>
            {opts.matchStrip ?? "Got a story?"}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", fontFamily: "Big Shoulders", fontWeight: 900, fontSize: size, lineHeight: 0.9, color: T.cobalt, textTransform: "uppercase", textShadow: `5px 5px 0 ${T.butter}` }}>
            {opts.headline}
          </div>
          {sub ? <div style={{ display: "flex", fontSize: 32, lineHeight: 1.3, fontWeight: 500 }}>{sub}</div> : null}
          <div style={{ display: "flex", fontSize: 24, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: T.inkSoft }}>{siteHost()}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
