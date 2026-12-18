import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { StartCta } from "@/components/content-cta";
import { guide, guides } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return guides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const g = guide((await params).slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { type: "article", title: g.title, description: g.description, publishedTime: g.date },
  };
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const g = guide((await params).slug);
  if (!g) notFound();
  const url = `${siteUrl()}/guides/${g.slug}`;
  const others = guides().filter((x) => x.slug !== g.slug).slice(0, 3);
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    datePublished: g.date,
    dateModified: g.updated ?? g.date,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: "Word Has It" },
    publisher: { "@type": "Organization", name: "Word Has It" },
  };
  const howTo = g.steps?.length
    ? {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: g.title,
        description: g.description,
        step: g.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text })),
      }
    : null;
  return (
    <PageShell>
      <JsonLd data={article} />
      {howTo ? <JsonLd data={howTo} /> : null}
      <article className="wrap wrap-read page stack-lg">
        <Link href="/guides" className="small">All guides</Link>
        <h1 className="display h1">{g.title}</h1>
        <p className="lede">{g.description}</p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: g.html }} />
        <StartCta role={g.role} />
        <hr className="perf" />
        <nav aria-label="More guides" className="stack-sm">
          <span className="label">Keep reading</span>
          {others.map((o) => (
            <Link key={o.slug} href={`/guides/${o.slug}`}>{o.title}</Link>
          ))}
        </nav>
      </article>
    </PageShell>
  );
}
