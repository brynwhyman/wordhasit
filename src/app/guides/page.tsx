import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/brand";
import { guides } from "@/lib/content";

export const metadata: Metadata = {
  title: "Wedding speech guides",
  description: "Practical, honest guides to writing a maid of honour, best man or family wedding speech, with working samples.",
  alternates: { canonical: "/guides" },
};

export default function Guides() {
  const list = guides();
  return (
    <PageShell>
      <div className="wrap page stack-xl">
        <div className="stack">
          <h1 className="display h1 overprint">Guides that get you writing.</h1>
          <p>Each one has real advice and a working sample you can borrow from, and none of them will waste your time.</p>
        </div>
        <ul className="list-plain stack">
          {list.map((g) => (
            <li key={g.slug}>
              <Link className="card-link" href={`/guides/${g.slug}`}>
                <span className="h3">{g.title}</span>
                <span className="small soft">{g.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
