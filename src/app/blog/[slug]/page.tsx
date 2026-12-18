import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { StartCta } from "@/components/content-cta";
import { post, posts } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() {
  return posts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const p = post((await params).slug);
  if (!p) return {};
  return { title: p.title, description: p.description, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: "article", title: p.title, description: p.description, publishedTime: p.date } };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const p = post((await params).slug);
  if (!p) notFound();
  return (
    <PageShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: p.title,
          description: p.description,
          datePublished: p.date,
          mainEntityOfPage: `${siteUrl()}/blog/${p.slug}`,
          author: { "@type": "Organization", name: "Word Has It" },
        }}
      />
      <article className="wrap wrap-read page stack-lg">
        <Link href="/blog" className="small">All posts</Link>
        <h1 className="display h1">{p.title}</h1>
        <p className="lede">{p.description}</p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: p.html }} />
        <StartCta source="guide" />
      </article>
    </PageShell>
  );
}
