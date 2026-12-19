import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { StartForm } from "@/components/start-form";
import { isRole } from "@/lib/copy";
import { siteHost } from "@/lib/site";
import { visitorPricing } from "@/lib/visitor-pricing";

export const metadata: Metadata = {
  title: "Start collecting stories",
  description: "Five quick questions and you'll have a link to send to the group chat. No account needed.",
  alternates: { canonical: "/start" },
};

const SOURCES = ["direct", "contributor", "tool-ask", "tool-questions", "guide", "keepsake", "post-wedding"] as const;
type Source = (typeof SOURCES)[number];

export default async function StartPage({ searchParams }: PageProps<"/start">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const role = get("role");
  const sourceParam = get("source");
  const source: Source = SOURCES.includes(sourceParam as Source) ? (sourceParam as Source) : get("ref") ? "contributor" : "direct";
  const ref = get("ref") ?? null;
  const pricing = await visitorPricing();
  return (
    <PageShell>
      <div className="wrap page stack-lg">
        <h1 className="display h1 overprint">Let&apos;s get the stories coming in.</h1>
        <p>Answer five quick questions and you&apos;ll have a link to send to the group chat. You won&apos;t need an account.</p>
          <StartForm
            variant="full"
            host={siteHost()}
            speechPrice={pricing.speech.label}
            source={source}
            refToken={ref}
            initial={{ honoreeName: get("name"), role: isRole(role) ? role : undefined, partnerName: get("partner"), weddingDate: get("date") }}
          />
      </div>
    </PageShell>
  );
}
