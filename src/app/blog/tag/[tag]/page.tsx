import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/brand";
import { JsonLd } from "@/components/json-ld";
import { PostList } from "@/components/post-list";
import { postsTagged, TAGS } from "@/lib/content";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(TAGS).map((tag) => ({ tag }));
}

export async function generateMetadata({ params }: PageProps<"/blog/tag/[tag]">): Promise<Metadata> {
  const { tag } = await params;
  const t = TAGS[tag];
  if (!t) return {};
  const empty = postsTagged(tag).length === 0;
  return {
    title: `${t.name}: wedding speech advice`,
    description: t.description,
    alternates: { canonical: `/blog/tag/${tag}` },
    robots: empty ? { index: false, follow: true } : undefined,
  };
}

export default async function TagPage({ params }: PageProps<"/blog/tag/[tag]">) {
  const { tag } = await params;
  const t = TAGS[tag];
  if (!t) notFound();
  const list = postsTagged(tag);
  const base = siteUrl();
  return (
    <PageShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t.name,
          description: t.description,
          url: `${base}/blog/tag/${tag}`,
          hasPart: list.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${base}/blog/${p.slug}` })),
        }}
      />
      <div className="wrap page stack-xl">
        <div className="stack">
          <Link href="/blog" className="small">All posts</Link>
          <h1 className="display h1">{t.name}.</h1>
          <p>{t.description}</p>
        </div>
        {list.length ? <PostList posts={list} /> : <p>There aren&apos;t any posts on this yet. A new one goes up every week.</p>}
      </div>
    </PageShell>
  );
}
