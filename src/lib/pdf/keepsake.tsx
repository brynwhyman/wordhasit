import "server-only";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { TOKENS } from "../tokens";
import { registerFonts } from "./fonts";

export type KeepsakeStory = { id: string; question: string; text: string; by: string };

const s = StyleSheet.create({
  cover: { backgroundColor: TOKENS.cobalt, padding: 0 },
  coverInner: { flexGrow: 1, padding: 40, justifyContent: "center" },
  coverTitle: { fontFamily: "Big Shoulders", fontWeight: 900, fontSize: 54, lineHeight: 0.95, color: TOKENS.paper, textTransform: "uppercase" },
  strip: { backgroundColor: TOKENS.butter, height: 90, paddingHorizontal: 40, justifyContent: "center" },
  stripText: { fontFamily: "Big Shoulders", fontWeight: 900, fontSize: 20, color: TOKENS.ink, textTransform: "uppercase" },
  page: { backgroundColor: TOKENS.paper, padding: 36, fontFamily: "Schibsted Grotesk", color: TOKENS.ink },
  h: { fontFamily: "Big Shoulders", fontWeight: 900, fontSize: 32, lineHeight: 1, color: TOKENS.cobalt, textTransform: "uppercase", marginBottom: 14 },
  body: { fontSize: 13, lineHeight: 1.5, marginBottom: 10 },
  napkin: { backgroundColor: "#FFFFFF", borderWidth: 2, borderColor: TOKENS.ink, borderRadius: 4, padding: 16, marginBottom: 16 },
  q: { fontSize: 11, fontWeight: 700, color: TOKENS.cobalt, marginBottom: 8 },
  story: { fontSize: 13, fontWeight: 500, lineHeight: 1.5 },
  by: { fontSize: 9, fontWeight: 700, color: TOKENS.inkSoft, letterSpacing: 0.8, textTransform: "uppercase", marginTop: 10 },
  footer: { position: "absolute", bottom: 20, left: 36, right: 36, fontSize: 9, color: TOKENS.inkSoft, textAlign: "center" },
});

export async function keepsakePdf(opts: { honoree: string; from: string | null; stories: KeepsakeStory[]; storyCount: number; people: number }): Promise<Buffer> {
  registerFonts();
  const { honoree, from, stories } = opts;
  const doc = (
    <Document title={`Word has it, ${honoree}`} author="Word Has It">
      <Page size="A5" style={s.cover}>
        <View style={s.coverInner}>
          <Text style={s.coverTitle}>Word has it,</Text>
          <Text style={s.coverTitle}>{honoree}…</Text>
        </View>
        <View style={s.strip}>
          <Text style={s.stripText}>
            {opts.storyCount} stories from {opts.people} people
          </Text>
        </View>
      </Page>
      <Page size="A5" style={s.page}>
        <Text style={s.h}>For {honoree}.</Text>
        <Text style={s.body}>
          When {from ?? "your speaker"} started writing a speech for your wedding, they asked the people who love you for their best stories. These are the stories they sent, exactly as they told them.
        </Text>
        <Text style={s.body}>Some made it into the speech, and some were too good, too long or too private for a room full of guests. All of them are yours to keep.</Text>
        <Text style={s.footer}>Made with Word Has It</Text>
      </Page>
      <Page size="A5" style={s.page} wrap>
        {stories.map((st) => (
          <View key={st.id} style={s.napkin} wrap={st.text.length > 1200}>
            <Text style={s.q}>{st.question}</Text>
            <Text style={s.story}>{st.text}</Text>
            <Text style={s.by}>{st.by}</Text>
          </View>
        ))}
        <Text style={s.footer} fixed>
          Made with Word Has It
        </Text>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
