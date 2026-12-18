import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { StartCta } from "@/components/content-cta";
import { speech, speeches } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return speeches().map((s) => ({ role: s.speechRole!, relationship: s.relationship! }));
}

export async function generateMetadata({ params }: PageProps<"/speeches/[role]/[relationship]">): Promise<Metadata> {
  const { role, relationship } = await params;
  const s = speech(role, relationship);
  if (!s) return {};
  return { title: s.title, description: s.description, alternates: { canonical: `/speeches/${role}/${relationship}` } };
}

export default async function SpeechPage({ params }: PageProps<"/speeches/[role]/[relationship]">) {
  const { role, relationship } = await params;
  const s = speech(role, relationship);
  if (!s) notFound();
  return (
    <PageShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: s.title,
          description: s.description,
          datePublished: s.date,
          mainEntityOfPage: `${siteUrl()}/speeches/${role}/${relationship}`,
          author: { "@type": "Organization", name: "Word Has It" },
        }}
      />
      <article className="wrap wrap-read page stack-lg">
        <Link href="/speeches" className="small">All sample speeches</Link>
        <h1 className="display h1">{s.title}</h1>
        <p className="lede">{s.description}</p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: s.html }} />
        <StartCta role={s.role} headline="Get stories like these for your speech." />
      </article>
    </PageShell>
  );
}
