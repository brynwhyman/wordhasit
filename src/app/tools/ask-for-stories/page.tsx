import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { AskTool } from "@/components/tools/ask-tool";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Ask friends for wedding speech stories: free message writer",
  description: "Write the message that gets friends to send you stories for a maid of honour, best man or family wedding speech. Free, and no account needed.",
  alternates: { canonical: "/tools/ask-for-stories" },
};

export default function AskForStories() {
  return (
    <PageShell>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "Ask for stories", url: `${siteUrl()}/tools/ask-for-stories`, applicationCategory: "UtilitiesApplication", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }} />
      <div className="wrap page stack-xl">
        <div className="stack">
          <h1 className="display h1 overprint">Ask for the stories you need.</h1>
          <p>Tell us who the speech is for and we&apos;ll write the message that gets people replying. Copy it straight into the chat.</p>
        </div>
        <AskTool />
      </div>
    </PageShell>
  );
}
