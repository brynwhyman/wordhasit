import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/brand";
import { posts, TAGS } from "@/lib/content";
import { PostList } from "@/components/post-list";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "The Word Has It blog: wedding speech advice",
  description: "Practical advice on wedding speeches: collecting stories from friends, writing it, the toast, nerves and etiquette. A new post every week.",
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function Blog() {
  const list = posts();
  return (
    <PageShell>
      <div className="wrap page stack-xl">
        <div className="stack">
          <h1 className="display h1 overprint">The blog.</h1>
          <p>Practical notes on wedding speeches, with a new one every week.</p>
          <nav aria-label="Topics" className="chips">
            {Object.entries(TAGS).map(([slug, t]) => (
              <Link key={slug} href={`/blog/tag/${slug}`} className="chip" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
                {t.name}
              </Link>
            ))}
          </nav>
        </div>
        <PostList posts={list} />
      </div>
    </PageShell>
  );
}
