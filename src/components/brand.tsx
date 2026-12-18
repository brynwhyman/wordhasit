import Link from "next/link";

export function SiteHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="site-header">
      <div className="wrap wrap-wide">
        <Link href="/" className="brand">
          Word Has It
        </Link>
        {right ?? (
          <nav className="nav" aria-label="Main">
            <Link href="/guides" className="hide-sm">Guides</Link>
            <Link href="/blog" className="hide-sm">Blog</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/projects">Sign in</Link>
          </nav>
        )}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap wrap-wide stack-lg">
        <div className="footer-cols">
          <div className="stack-sm">
            <span className="label">Word Has It</span>
            <ul>
              <li><Link href="/start">Start collecting</Link></li>
              <li><Link href="/late">My wedding is this week</Link></li>
              <li><Link href="/pricing">Pricing</Link></li>
              <li><Link href="/projects">Your speeches</Link></li>
            </ul>
          </div>
          <div className="stack-sm">
            <span className="label">Free tools</span>
            <ul>
              <li><Link href="/tools/ask-for-stories">Ask for stories</Link></li>
              <li><Link href="/tools/speech-questions">Questions to ask</Link></li>
              <li><Link href="/speeches">Sample speeches</Link></li>
            </ul>
          </div>
          <div className="stack-sm">
            <span className="label">Reading</span>
            <ul>
              <li><Link href="/guides">Guides</Link></li>
              <li><Link href="/blog">Blog</Link></li>
              <li><Link href="/guides/how-long-should-a-wedding-speech-be">How long a speech should be</Link></li>
            </ul>
          </div>
          <div className="stack-sm">
            <span className="label">The small print</span>
            <ul>
              <li><Link href="/privacy">Privacy</Link></li>
              <li><Link href="/terms">Terms</Link></li>
            </ul>
          </div>
        </div>
        <hr className="perf" />
        <p className="soft small">Stories you collect are only ever seen by you, and they&apos;re never used to train anyone&apos;s models.</p>
      </div>
    </footer>
  );
}

export function PageShell({ children, header, footer = true }: { children: React.ReactNode; header?: React.ReactNode; footer?: boolean }) {
  return (
    <>
      {header ?? <SiteHeader />}
      <main>{children}</main>
      {footer ? <SiteFooter /> : null}
    </>
  );
}
