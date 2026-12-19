import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { visitorPricing } from "@/lib/visitor-pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Collecting stories is free. Turning them into a speech is a one-off price in your own currency, and so is the keepsake for the couple. No subscriptions.",
  alternates: { canonical: "/pricing" },
};

const faqs = [
  { q: "Do my friends need to pay or sign up?", a: "No. Friends open your link, talk or type their stories and send them. They never need an account and never pay anything." },
  { q: "When do I pay?", a: "Only when you're ready to turn the stories into a speech. Collecting is free for as long as you like." },
  { q: "Is it a subscription?", a: "No. It's a one-off payment per speech, and nothing renews." },
  { q: "What if the payment fails?", a: "Nothing is lost. Your stories stay exactly where they are, and you can try again whenever you like." },
  { q: "Can I keep editing after I unlock it?", a: "Yes. You can edit, rewrite sections, rehearse and print cue cards right up to the day." },
];

export default async function Pricing() {
  const pricing = await visitorPricing();
  return (
    <PageShell>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <div className="wrap page stack-xl">
        <div className="stack">
          <h1 className="display h1 overprint">Free to collect, then one price.</h1>
          <p>You only pay once you&apos;ve got stories worth writing from, and you only pay once.</p>
        </div>
        <div className="stack">
          <div className="box stack-sm">
            <span className="label">Collecting stories</span>
            <span className="price-big">Free</span>
            <p className="small">Your link, unlimited stories from as many friends as you like, voice or text, a daily digest and nudges for the group.</p>
          </div>
          <div className="box stack-sm">
            <span className="label">The speech</span>
            <span className="price-big">{pricing.speech.label}</span>
            <p className="small">A draft in your voice built only from the stories you collected, section-by-section rewrites, a room check for lines that might not land, a rehearsal timer and printable cue cards.</p>
          </div>
          <div className="box stack-sm">
            <span className="label">The keepsake</span>
            <span className="price-big">{pricing.keepsake.label}</span>
            <p className="small">Every story, with every friend&apos;s name, as a private page for the couple and a designed PDF they can keep.</p>
          </div>
        </div>
        <Link className="btn" href="/start">Start collecting stories</Link>
        <hr className="perf" />
        <section className="stack-lg">
          <h2 className="display h2">Questions people ask.</h2>
          {faqs.map((f) => (
            <div key={f.q} className="stack-sm">
              <h3 className="h3">{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
      </div>
    </PageShell>
  );
}
