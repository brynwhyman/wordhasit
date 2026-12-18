"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap page stack-lg">
      <h1 className="display h1 overprint">Something went wrong on our side.</h1>
      <p>Nothing you did caused this, and anything you&apos;d already saved is still safe. Try again, and if it keeps happening, email us and we&apos;ll sort it out.</p>
      <div className="row-actions">
        <button className="btn" type="button" onClick={() => reset()}>Try again</button>
        <Link className="btn2" href="/">Go to the homepage</Link>
      </div>
    </div>
  );
}
