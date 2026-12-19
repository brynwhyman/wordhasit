import Link from "next/link";
import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { MatchbookPile } from "@/components/signature";
import { StartForm } from "@/components/start-form";
import { siteHost, siteUrl } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import { visitorPricing } from "@/lib/visitor-pricing";

export const metadata: Metadata = {
  title: { absolute: "Word Has It: collect stories for your wedding speech" },
  description: "Get everyone in on your wedding speech. Send one link to the group chat, their friends and family add a story or two, and you turn them into a speech in your own voice.",
  alternates: { canonical: "/" },
};

export default async function Home() {
  const pricing = await visitorPricing();
  return (
    <PageShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Word Has It",
          url: siteUrl(),
          applicationCategory: "LifestyleApplication",
          operatingSystem: "Any",
          offers: [
            { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Collecting stories" },
            { "@type": "Offer", price: "39", priceCurrency: "USD", description: "The speech: draft, edits, rehearsal tools and cue cards" },
          ],
        }}
      />
      <section className="wrap" style={{ minHeight: "calc(100svh - 58px)", display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, padding: "24px 16px 32px" }}>
        <h1 className="display hero overprint">Get everyone in on your wedding speech.</h1>
        <p className="lede">Send one link to the group chat, their friends and family add a story or two, and we&apos;ll help you turn them into a speech in your own voice.</p>
        <MatchbookPile />
        <div className="stack-sm">
          <a className="btn" href="#start">Try it now — it&apos;s free</a>
          <Link className="link-btn" href="/late" style={{ alignSelf: "center" }}>
            Is the wedding this week? Start here instead.
          </Link>
        </div>
      </section>
      <section className="wrap stack-lg" style={{ paddingBottom: 24 }}>
        <hr className="perf" />
        <h2 id="start" className="display h2" style={{ scrollMarginTop: 16 }}>Start collecting stories</h2>
        <p>You can start right here, and you won&apos;t need an account to do it.</p>
          <StartForm variant="home" host={siteHost()} speechPrice={pricing.speech.label} />
      </section>
      <section className="wrap stack-lg" style={{ paddingTop: 40 }}>
        <hr className="perf" />
        <h2 className="display h2">Here&apos;s how it goes.</h2>
        <ol className="stack" style={{ paddingLeft: 22, margin: 0 }}>
          <li>You send one link to the group chat, and friends tap it and leave a story in a minute or two, by talking or typing.</li>
          <li>The stories pile up on your dashboard, labelled with who sent them, and you can nudge the group whenever it goes quiet.</li>
          <li>When you&apos;re ready, we draft a speech in your voice from those stories, crediting each person, without inventing a thing.</li>
          <li>You edit it, check it for anything Grandma shouldn&apos;t hear, rehearse with a timer and print cue cards.</li>
        </ol>
        <p className="soft">
          Want to see what friends get asked first? Have a look at <Link href="/tools/speech-questions">the questions</Link> or read <Link href="/speeches">a few sample speeches</Link>.
        </p>
      </section>
    </PageShell>
  );
}
