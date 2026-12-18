export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // JSON.stringify output is safe here once "<" is escaped, so a stray "</script>" can't break out.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
