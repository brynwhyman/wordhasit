import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { contactEmail } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms",
  description: "The terms for using Word Has It to collect stories and write a wedding speech.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  const email = contactEmail();
  return (
    <PageShell>
      <article className="wrap wrap-read page stack-lg">
        <h1 className="display h1">The terms.</h1>
        <div className="prose">
          <h2>What Word Has It does</h2>
          <p>Word Has It lets you collect stories from friends and family through a link, and, if you pay, turns those stories into a draft wedding speech with tools to edit and rehearse it.</p>
          <h2>Your content</h2>
          <p>Stories belong to the people who told them. By sending a story, a contributor lets the organiser read it and use it in a speech and keepsake. Organisers are responsible for what they choose to say in their speech.</p>
          <h2>Drafts</h2>
          <p>Drafts are written by software from the stories you collected. We work hard to make sure they never invent stories, names or facts, and we mark gaps for you to fill in, but you should read your speech carefully before you give it.</p>
          <h2>Payments and refunds</h2>
          <p>The speech and the keepsake are one-off payments. If something goes wrong and the product doesn&apos;t work for you, email us within 14 days of paying and we&apos;ll refund you.</p>
          <h2>Acceptable use</h2>
          <p>Please don&apos;t use Word Has It to collect anything unlawful, to harass anyone, or to collect stories about someone without a genuine reason, such as a speech you&apos;ve actually been asked to give.</p>
          <h2>Availability</h2>
          <p>We aim to keep Word Has It running smoothly but can&apos;t promise it will never be unavailable. Keep a copy of your final speech, such as the cue cards, before the day.</p>
          <h2>Contact</h2>
          <p>
            Questions about these terms go to <a href={`mailto:${email}`}>{email}</a>.
          </p>
        </div>
      </article>
    </PageShell>
  );
}
