import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/brand";
import { speeches } from "@/lib/content";

export const metadata: Metadata = {
  title: "Sample wedding speeches",
  description: "Real-length sample wedding speeches for maids of honour, best men, parents and friends, each built from stories other people sent in.",
  alternates: { canonical: "/speeches" },
};

export default function Speeches() {
  return (
    <PageShell>
      <div className="wrap page stack-xl">
        <div className="stack">
          <h1 className="display h1 overprint">Speeches you can learn from.</h1>
          <p>Each sample is a full speech at a real length, with notes on why it works. They&apos;re built the way Word Has It builds yours, from stories other people sent in.</p>
        </div>
        <ul className="list-plain stack">
          {speeches().map((s) => (
            <li key={`${s.speechRole}/${s.relationship}`}>
              <Link className="card-link" href={`/speeches/${s.speechRole}/${s.relationship}`}>
                <span className="h3">{s.title}</span>
                <span className="small soft">{s.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
