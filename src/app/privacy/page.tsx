import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { contactEmail } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Only the person who sends the link sees the stories. We never train models on them, and we delete them twelve months after the wedding.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  const email = contactEmail();
  return (
    <PageShell>
      <article className="wrap wrap-read page stack-lg">
        <h1 className="display h1">Privacy, in plain words.</h1>
        <p className="lede">People trust us with stories about someone they love. Here&apos;s exactly what we do with them.</p>
        <div className="prose">
          <h2>Who sees the stories</h2>
          <p>Only the person who sent the link, who we call the organiser, can see the stories sent to it. Other friends can&apos;t see each other&apos;s stories, and the person the speech is about only sees them if the organiser gives them the keepsake.</p>
          <h2>Recording your voice</h2>
          <p>We only record after you tap the record button, and your browser asks your permission first. We turn your recording into text so the organiser can read it, and we tidy that text by removing ums, false starts and repeats. We never add words you didn&apos;t say. We keep the original transcript alongside the tidied version, and the recording itself, until the project is deleted.</p>
          <h2>What we use to do this</h2>
          <p>We use a speech-to-text service to transcribe recordings and an AI model to tidy answers and draft the speech. These providers process the content only to give us the result, and we have chosen providers that don&apos;t train their models on what we send. We never use your stories to train any model, and we never sell them.</p>
          <h2>How long we keep things</h2>
          <p>Everything in a project, including stories and recordings, is deleted twelve months after the wedding date. If no wedding date was ever set, we delete it eighteen months after it was started. Links that nobody saved with an email address are deleted a little over a week after they were made.</p>
          <p>Organisers can delete a project and everything in it at any time from their dashboard. It happens straight away.</p>
          <h2>Contributors&apos; email addresses</h2>
          <p>If you&apos;re a friend who left a story, we only ask for your email if you&apos;d like to hear how the speech went. We use it to send that one email, about a week after the wedding, and then we delete the address.</p>
          <h2>Organisers&apos; email addresses</h2>
          <p>We use your email to sign you in, to send you a digest on days when new stories arrive (at most once a day), and to send receipts. We don&apos;t send marketing emails.</p>
          <h2>Payments</h2>
          <p>Payments are handled by Stripe. We never see or store your card details.</p>
          <h2>Analytics</h2>
          <p>We count things like how many links are opened and how many stories are sent, so we can improve the product. We don&apos;t put the content of stories into analytics.</p>
          <h2>Asking us to delete something</h2>
          <p>
            If you sent a story and want it removed, or want anything else deleted, email <a href={`mailto:${email}`}>{email}</a> and we&apos;ll do it.
          </p>
        </div>
      </article>
    </PageShell>
  );
}
