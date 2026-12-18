import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { StartCta } from "@/components/content-cta";
import { PostList, formatPostDate } from "@/components/post-list";
import { post, posts, relatedPosts, TAGS } from "@/lib/content";
import { siteUrl } from "@/lib/site";

// Scheduled posts aren't built until their day; hourly revalidation picks them up.
export const revalidate = 3600;
export const dynamicParams = true;
export function generateStaticParams() {
  return posts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const p = post((await params).slug);
  if (!p) return { robots: { index: false } };
  return {
    title: p.title,
    description: p.description,
    keywords: [p.keyword, ...p.tags.map((t) => TAGS[t].name)].filter(Boolean) as string[],
    authors: [{ name: p.author }],
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: {
      type: "article",
      title: p.title,
      description: p.description,
      publishedTime: p.date,
      modifiedTime: p.updated ?? p.date,
      authors: [p.author],
      tags: p.tags.map((t) => TAGS[t].name),
      url: `/blog/${p.slug}`,
    },
    twitter: { card: "summary_large_image", title: p.title, description: p.description },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const p = post((await params).slug);
  if (!p) notFound();
  const base = siteUrl();
  const url = `${base}/blog/${p.slug}`;
  const related = relatedPosts(p);
  return (
    <PageShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: p.title,
          description: p.description,
          datePublished: p.date,
          dateModified: p.updated ?? p.date,
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          url,
          image: `${url}/opengraph-image`,
          wordCount: p.words,
          keywords: [p.keyword, ...p.tags.map((t) => TAGS[t].name)].filter(Boolean).join(", "),
          articleSection: p.tags[0] ? TAGS[p.tags[0]].name : undefined,
          inLanguage: "en-GB",
          author: { "@type": "Organization", name: p.author, url: base },
          publisher: { "@type": "Organization", name: "Word Has It", url: base, logo: { "@type": "ImageObject", url: `${base}/icon` } },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: base },
            { "@type": "ListItem", position: 2, name: "Blog", item: `${base}/blog` },
            { "@type": "ListItem", position: 3, name: p.title, item: url },
          ],
        }}
      />
      <article className="wrap wrap-read page stack-lg">
        <nav aria-label="Breadcrumb" className="small">
          <Link href="/blog">Blog</Link>
          {p.tags[0] ? (
            <>
              {" / "}
              <Link href={`/blog/tag/${p.tags[0]}`}>{TAGS[p.tags[0]].name}</Link>
            </>
          ) : null}
        </nav>
        <h1 className="display h1">{p.title}</h1>
        <p className="lede">{p.description}</p>
        <p className="small soft">
          <time dateTime={p.date}>{formatPostDate(p.date)}</time> · {p.readingMinutes} min read · {p.author}
        </p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: p.html }} />
        {p.tags.length ? (
          <ul className="chips list-plain" aria-label="Topics">
            {p.tags.map((t) => (
              <li key={t}>
                <Link href={`/blog/tag/${t}`} className="chip" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
                  {TAGS[t].name}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <StartCta source="guide" />
        {related.length ? (
          <section className="stack">
            <h2 className="display h2">Read next.</h2>
            <PostList posts={related} />
          </section>
        ) : null}
      </article>
    </PageShell>
  );
}
