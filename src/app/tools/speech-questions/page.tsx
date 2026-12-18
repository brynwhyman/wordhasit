import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { QuestionsTool } from "@/components/tools/questions-tool";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Questions to ask for a wedding speech: free tool",
  description: "The questions that get the best stories for a best man, maid of honour, parent or sibling speech, written for the person you're speaking about.",
  alternates: { canonical: "/tools/speech-questions" },
};

export default function SpeechQuestions() {
  return (
    <PageShell>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "Speech questions", url: `${siteUrl()}/tools/speech-questions`, applicationCategory: "UtilitiesApplication", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }} />
      <div className="wrap page stack-xl">
        <div className="stack">
          <h1 className="display h1 overprint">The questions that get good stories.</h1>
          <p>Pick your role and we&apos;ll give you the questions to ask, written for the person you&apos;re speaking about.</p>
        </div>
        <QuestionsTool />
      </div>
    </PageShell>
  );
}
