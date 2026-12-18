import Link from "next/link";
import type { Doc } from "@/lib/content";

export function formatPostDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function PostList({ posts }: { posts: Doc[] }) {
  return (
    <ul className="list-plain stack">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link className="card-link" href={`/blog/${p.slug}`}>
            <span className="label soft">
              <time dateTime={p.date}>{formatPostDate(p.date)}</time> · {p.readingMinutes} min read
            </span>
            <span className="h3">{p.title}</span>
            <span className="small soft">{p.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
