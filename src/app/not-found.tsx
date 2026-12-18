import Link from "next/link";
import { PageShell } from "@/components/brand";

export default function NotFound() {
  return (
    <PageShell>
      <div className="wrap page stack-lg">
        <h1 className="display h1 overprint">We couldn&apos;t find that page.</h1>
        <p>The link might be old, or it might have been deleted. If someone sent it to you, ask them for a fresh one.</p>
        <Link className="btn" href="/">Go to the homepage</Link>
      </div>
    </PageShell>
  );
}
