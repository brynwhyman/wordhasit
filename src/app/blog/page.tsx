import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/brand";
import { posts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on wedding speeches, group chats, toasts and getting the best stories out of people.",
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function Blog() {
  return (
    <PageShell>
      <div className="wrap page stack-xl">
        <h1 className="display h1 overprint">The blog.</h1>
        <ul className="list-plain stack">
          {posts().map((p) => (
            <li key={p.slug}>
              <Link className="card-link" href={`/blog/${p.slug}`}>
                <span className="label soft">{new Date(p.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</span>
                <span className="h3">{p.title}</span>
                <span className="small soft">{p.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
