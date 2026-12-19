/**
 * Checks blog posts against the publishing rules. With no arguments it checks
 * every post, guide and sample speech; pass slugs to check only those posts. Exits non-zero if any fail.
 *   npm run check:posts -- my-new-post
 */
import { allPosts, guides, speeches } from "../src/lib/content";
import { checkEvergreen, checkPost } from "../src/lib/content-checks";

const only = process.argv.slice(2);
const pages = [
  ...allPosts().map((doc) => ({ kind: "blog", doc })),
  ...guides().map((doc) => ({ kind: "guide", doc })),
  ...speeches().map((doc) => ({ kind: "speech", doc })),
];
let failed = 0;
for (const post of allPosts()) {
  if (only.length && !only.includes(post.slug)) continue;
  const report = checkPost(post, pages.filter((p) => !(p.kind === "blog" && p.doc.slug === post.slug)));
  const status = report.errors.length ? "FAIL" : "ok  ";
  console.log(`${status} ${post.date} ${post.slug}`);
  for (const e of report.errors) console.log(`     - ${e}`);
  for (const w of report.warnings) console.log(`     ~ ${w}`);
  if (report.errors.length) failed++;
}
// Guides and sample speeches are live already, so their links must work today.
if (!only.length) {
  const today = new Date().toISOString().slice(0, 10);
  for (const page of pages.filter((p) => p.kind !== "blog")) {
    const report = checkEvergreen(page, pages, today);
    console.log(`${report.errors.length ? "FAIL" : "ok  "} ${report.slug}`);
    for (const e of report.errors) console.log(`     - ${e}`);
    for (const w of report.warnings) console.log(`     ~ ${w}`);
    if (report.errors.length) failed++;
  }
}
if (only.length && !allPosts().some((p) => only.includes(p.slug))) {
  console.log(`No post found for: ${only.join(", ")}`);
  process.exit(1);
}
process.exit(failed ? 1 : 0);
