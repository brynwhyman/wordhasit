import "server-only";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { TOKENS } from "../tokens";
import { registerFonts } from "./fonts";
import type { CueCard } from "../writing/types";

const s = StyleSheet.create({
  page: { backgroundColor: "#FFFFFF", paddingVertical: 24, paddingHorizontal: 0, alignItems: "center" },
  card: { width: 360, height: 216, borderWidth: 2, borderColor: TOKENS.ink, borderRadius: 4, padding: 16, marginBottom: 20 },
  num: { fontFamily: "Big Shoulders", fontWeight: 900, fontSize: 12, color: TOKENS.inkSoft, letterSpacing: 1 },
  title: { fontFamily: "Big Shoulders", fontWeight: 900, fontSize: 22, color: TOKENS.cobalt, textTransform: "uppercase", marginBottom: 8 },
  bullet: { fontFamily: "Schibsted Grotesk", fontWeight: 500, fontSize: 13, lineHeight: 1.35, color: TOKENS.ink, marginBottom: 4 },
  cut: { width: 420, borderTopWidth: 1, borderTopColor: TOKENS.greyLine, borderStyle: "dashed", marginBottom: 20 },
});

export async function cueCardsPdf(cards: CueCard[], honoree: string): Promise<Buffer> {
  registerFonts();
  const pages: CueCard[][] = [];
  for (let i = 0; i < cards.length; i += 3) pages.push(cards.slice(i, i + 3));
  const doc = (
    <Document title={`Cue cards for ${honoree}'s speech`} author="Word Has It">
      {pages.map((group, p) => (
        <Page key={p} size="A4" style={s.page}>
          {group.map((c, i) => (
            <View key={i} wrap={false}>
              <View style={s.card}>
                <Text style={s.num}>
                  CARD {p * 3 + i + 1} OF {cards.length}
                </Text>
                <Text style={s.title}>{c.title}</Text>
                {c.bullets.slice(0, 7).map((b, j) => (
                  <Text key={j} style={s.bullet}>
                    {"\u2022 "}
                    {b}
                  </Text>
                ))}
              </View>
              {i < group.length - 1 ? <View style={s.cut} /> : null}
            </View>
          ))}
        </Page>
      ))}
    </Document>
  );
  return renderToBuffer(doc);
}
