"use client";

import "./globals.css";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <div className="wrap page stack-lg">
          <h1 className="display h1">Something went wrong on our side.</h1>
          <p>Anything you&apos;d already saved is still safe. Please try again in a moment.</p>
          <button className="btn" type="button" onClick={() => reset()}>Try again</button>
        </div>
      </body>
    </html>
  );
}
