import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { keepsakeByToken, keepsakeStories } from "@/lib/keepsake";
import { Matchbook, Napkin } from "@/components/signature";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/k/[token]">): Promise<Metadata> {
  const { token } = await params;
  const p = await keepsakeByToken(token);
  if (!p) return { title: "Word Has It", robots: { index: false } };
  return {
    title: { absolute: `Word has it, ${p.honoreeName}…` },
    description: `The stories ${p.honoreeName}'s friends sent for the wedding speech.`,
    robots: { index: false, follow: false, nocache: true },
  };
}

export default async function HonoreeKeepsake({ params }: PageProps<"/k/[token]">) {
  const { token } = await params;
  const p = await keepsakeByToken(token);
  if (!p) notFound();
  const { stories, people } = await keepsakeStories(p);
  const from = p.organiserName?.trim();
  return (
    <main>
      <section style={{ background: "var(--cobalt-fill)", color: "var(--paper-text)" }}>
        <div className="wrap page stack-lg" style={{ alignItems: "center" }}>
          <Matchbook lines={`Word has it, ${p.honoreeName}…`} strip={`${people} ${people === 1 ? "friend" : "friends"}`} width={170} height={260} size={38} rotate={-4} />
          <p style={{ fontSize: 18, lineHeight: "28px", maxWidth: 520 }}>
            When {from ?? "your speaker"} wrote a speech for your wedding, {people === 1 ? "someone who loves you" : `${people} people who love you`} sent in their best stories. Here is every one of them, exactly as they told it.
          </p>
        </div>
      </section>
      <div className="wrap wrap-wide page stack-xl">
        <div className="napkin-list">
          {stories.map((s) => (
            <Napkin key={s.id} id={s.id} question={s.question} by={s.by}>
              <p className="story-text">{s.text}</p>
            </Napkin>
          ))}
        </div>
        <div className="stack wrap-read" style={{ margin: "0 auto", width: "100%" }}>
          <a className="btn" href={`/k/${token}/pdf`}>Download these stories as a PDF</a>
          <hr className="perf" />
          <p className="small soft">
            Made with <Link href="/">Word Has It</Link>. If you&apos;re giving a speech yourself one day, it&apos;s free to start collecting stories.
          </p>
          <Link className="btn2" href="/start?source=keepsake">Start collecting stories</Link>
        </div>
      </div>
    </main>
  );
}
