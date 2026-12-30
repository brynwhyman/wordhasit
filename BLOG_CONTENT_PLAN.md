# Word Has It content and SEO plan

This is the working plan for everything Word Has It publishes to win search traffic: the guides, the sample speeches and the blog. It sets out who we write for, how pages are grouped and linked, what gets published when, the checks every post passes, and how publishing runs week to week.

The scheduled writer task and `npm run check:posts` follow this plan. Where this plan and `CONTENT_CALENDAR.md` disagree, this plan wins; the calendar file will be folded into section 4 once the plan is agreed.

**Status: agreed by the owner on 19 December 2026. Phase 0 is done; Phase 1 runs from 22 December.**

---

## 1. Strategy

**Who we write for.** Someone who has just been asked to give a speech at a wedding, usually a maid of honour or best man, sometimes a parent or sibling. They're often nervous, short of time, and worried they don't have enough material. Most of them search in the weeks before the wedding.

**What the content is for.**
1. Answer the questions people search for when they're writing a wedding speech, better than anyone else.
2. Build authority on a few themes, so search engines trust the site on wedding speeches as a whole.
3. Lead readers naturally to the product: collecting stories from friends with a link, then turning them into a speech.

**How we win: topic clusters.** Each theme has one **pillar page**, an evergreen guide that covers the theme broadly. Blog posts each answer one narrower question, link **up** to their pillar and **sideways** to their siblings, and the pillar links back **down** to them. That concentrates link strength on the pillars and makes the structure easy for search engines to read.

**What we have today (19 December 2026).**
- 10 guides and 6 sample speeches. They're good evergreen pages, but **none of them link to any other page in their text**. That's the biggest SEO gap on the site, and it costs nothing to fix.
- 2 blog posts that meet the bar (one live, one going live on 22 December), and 10 held back because they're too short (215 to 460 words) and have no links.
- No pillar exists yet for writing a wedding speech in general, which is the biggest search term in the space, or for family speeches.

---

## 2. Clusters and pillar pages

| Cluster | Blog tags | Pillar page | Supporting evergreen pages |
| --- | --- | --- | --- |
| Maid of honour | `maid-of-honour` | `/guides/maid-of-honour-speech-in-a-week` | `/guides/questions-to-ask-for-a-maid-of-honour-speech`, `/guides/dont-know-the-groom-that-well`, the maid of honour samples |
| Best man | `best-man` | `/guides/best-man-speech-in-a-week` | `/guides/questions-to-ask-for-a-best-man-speech`, `/guides/how-to-get-stories-from-groomsmen`, `/guides/dont-know-the-bride-that-well`, the best man samples |
| Collecting stories | `collecting-stories` | `/guides/turn-friends-stories-into-a-speech` | `/tools/ask-for-stories`, `/tools/speech-questions`, both "questions to ask" guides |
| Writing the speech | `writing` | `/guides/how-to-write-a-wedding-speech` | `/guides/funny-wedding-speech-stories`, `/guides/how-long-should-a-wedding-speech-be`, `/speeches` |
| Family speeches | `family-speeches` | **To build:** `/guides/family-wedding-speeches` (parents and siblings) | `/speeches/parent/mother-of-the-bride` and future family samples |
| On the day | `on-the-day`, `etiquette` | `/guides/how-long-should-a-wedding-speech-be` until a delivery guide exists | none yet |

The product pages every cluster can point to are `/start` (the main call to action), `/pricing` and the two free tools.

Each blog post has one cluster, which is its first tag. It may carry one more tag from another cluster.

---

## 3. Internal linking rules

Every post must:

1. **Link up** to its cluster's pillar once, with descriptive anchor text such as "a week-by-week plan for a [maid of honour speech](/guides/maid-of-honour-speech-in-a-week)".
2. **Link sideways** to one to three sibling posts or evergreen pages in the same cluster.
3. **Link to a sample speech** where one fits, because readers want to see the finished thing.
4. **Use one call to action** to `/start` (or a free tool), once, near the end, in a full sentence. No hard sell.
5. Have **3 to 6 internal links** in total, never "click here", and never the same page twice.
6. **Never link to a page that isn't live yet.** Leave the link out and record it under "Pending links" in section 9.
7. **Get links back, not just give them.** Once a post is live, add an in-text link to it from its pillar and from one or two related live pages. Because posts go live on Tuesday and the writer runs on Wednesday, each week's pull request adds the links pointing to the post that went live the day before. Inbound links from older pages carry more weight than the related-posts list at the foot of each post.

Pillars and guides follow the same rules, except they may have up to 15 links because they link down to every post in their cluster.

---

## 4. Calendar

One post a week, live at 00:00 UTC each Tuesday. One a week is deliberate: search engines reward pages that fully answer a question and penalise large amounts of thin content, and a steady pace that a person reviews is safe. New pages usually take three to six months to rank, and searches for speech help rise ahead of the April to September wedding season, so posts from January to April are timed for it.

### Phase 0: fix the foundations (done 19 December)

These are one-off pull requests, not weekly posts.

| # | Task | Status |
| --- | --- | --- |
| 0.1 | Add 3 to 6 in-text links to each of the 10 guides and 6 sample speeches, following section 3 | Done: every guide and sample now has 3 to 5 |
| 0.2 | Write the pillar `/guides/how-to-write-a-wedding-speech` | Done: about 1,500 words, linked from three guides |
| 0.3 | Settle the overlaps listed below | Done: partner post dropped (the live post's link to it now points at the two guides); the other two are narrowed when they're upgraded |
| 0.4 | Teach `check:posts` the rules in sections 3 and 5 | Done: 3 to 6 links, a link to the cluster's pillar, no links to missing or not-yet-live pages; guides and samples are checked too |

**Overlaps found in the held posts:**
- `what-to-say-about-the-partner` covers the same question as the guides on not knowing the bride or groom well. **Proposal: drop the post** and strengthen those two guides instead.
- `funny-best-man-speech-without-being-cruel` overlaps `/guides/funny-wedding-speech-stories`. **Proposal: keep it,** but narrow it to best man jokes and where teasing stops, and leave choosing stories to the guide.
- `sister-of-the-bride-speech` overlaps the sample "Maid of honour speech from a sister". **Proposal: keep it,** but aim it at a sister who isn't the maid of honour, and link to the sample.

### Phase 1: upgrade the held posts (Tuesdays, 22 December to 9 March)

| Date | Cluster | Post | Pillar | Siblings to link |
| --- | --- | --- | --- | --- |
| 19 Dec | Collecting stories | why-the-best-stories-arent-yours (live) | turn-friends-stories-into-a-speech | questions guides |
| 22 Dec | Maid of honour | how-to-start-a-maid-of-honour-speech (ready) | maid-of-honour-speech-in-a-week | MOH samples |
| 29 Dec | Collecting stories | how-to-nudge-the-group-chat | turn-friends-stories-into-a-speech | why-the-best-stories-arent-yours, /tools/ask-for-stories |
| 5 Jan | On the day | wedding-speech-nerves | how-long-should-a-wedding-speech-be | none live yet |
| 12 Jan | Best man | funny-best-man-speech-without-being-cruel (narrowed, upgraded 30 Dec) | best-man-speech-in-a-week | funny-wedding-speech-stories, BM samples |
| 19 Jan | Best man | **new:** how-to-start-a-best-man-speech (written 30 Dec) | best-man-speech-in-a-week | funny-best-man post, how-to-start-a-maid-of-honour-speech |
| 26 Jan | On the day | what-to-say-in-a-wedding-toast | how-long-should-a-wedding-speech-be | wedding-speech-nerves |
| 2 Feb | Family speeches | father-of-the-bride-speech | family pillar once built, else /speeches | mother of the bride sample |
| 9 Feb | Collecting stories | collect-stories-secretly | turn-friends-stories-into-a-speech | how-to-nudge-the-group-chat |
| 16 Feb | On the day | wedding-speech-order | how-long-should-a-wedding-speech-be | what-to-say-in-a-wedding-toast, father-of-the-bride-speech |
| 23 Feb | Family speeches | sister-of-the-bride-speech (re-aimed) | family pillar | MOH sister sample, father-of-the-bride-speech |
| 2 Mar | On the day | reading-wedding-speech-from-phone | how-long-should-a-wedding-speech-be | wedding-speech-nerves |

This replaces the dropped partner post with a best man post, because best man is the biggest audience and had only one post. Each post is upgraded to 800 to 1,200 words in the writer run three weeks before its date.

### Phase 2: fill the thin clusters (from 9 March)

Cluster count after Phase 1: Collecting stories 4, On the day 5, Best man 2, Family 2, Maid of honour 1, Writing 0 (plus its new pillar). Phase 2 leads with maid of honour, best man and writing, using the topics in `CONTENT_CALENDAR.md` "Next up", and re-checks each keyword against every live page when it's planned. After every 6 posts, recount the clusters and extend this table; don't let it go stale.

---

## 5. Per-post SEO checklist

`check:posts` enforces the items marked with a tick; the writer and the reviewer check the rest.

- ✓ Title holds the main keyword near the front and is 60 characters or fewer.
- ✓ Slug is lowercase, hyphenated, holds the keyword, and never changes once live.
- ✓ Description is 70 to 160 characters (aim for 140 to 160) and holds the keyword.
- ✓ Keyword's main words appear in the title and the first 120 words.
- ✓ At least one `##` heading; aim for the keyword in one of them.
- ✓ 800 words or more (the check's floor is 600 for now); warning above 2,200.
- ✓ 3 to 6 internal links, including the pillar, every one pointing at a page that's live on the post's date.
- ✓ Not a Tuesday clash, duplicate slug, title or keyword, or a keyword another page targets.
- ✓ House style: no banned words, slogans or fragments.
- A short "Questions people ask" section with `###` question headings, where it fits.
- One or two tags from the list, the first being the cluster.
- Author is "The Word Has It team" until the author bio in issue 7 exists.
- Before writing, read every live page in the same cluster, and differentiate the angle rather than repeat one. If the overlap is heavy and the right call isn't clear, stop and ask in the pull request.

---

## 6. Tone and honesty

Write like a friend who has given a few speeches and is glad to help: calm, practical, a little funny, in full sentences.

- Follow the house style in the design skill: no slogans, no "magic", no drinking, pub or sport references, never "mate".
- Default examples are Maya, maid of honour, writing about Priya, who is marrying Dev, with the best man version close by. Example names are clearly examples.
- **Never invent** testimonials, customer stories, quotes, statistics or survey results. Use honest ranges and general advice ("most speeches run three to five minutes").
- Mention the product lightly, once, as a useful option, not the point of the post.

---

## 7. Publishing workflow

1. **Wednesday, writer task.** Reads this plan and section 9. In one pull request it:
   - adds the inbound links for the post that went live the day before (rule 3.7), and clears any pending links whose target is now live;
   - upgrades the next held post due within three weeks, or writes the next new one from section 4;
   - runs `npm run check:posts` and `npm test`;
   - updates section 9.
   It opens the pull request and notifies the owner with the merge deadline. If anything fails, it opens an issue instead.
2. **By Monday, owner merges.** Nothing goes live without a person reading it.
3. **Tuesday 00:00 UTC, live.** Pages revalidate hourly. A held post never shows.
4. **Tuesday, publish-day check.** Confirms the post is live, in the sitemap and RSS, with the right canonical link, that nothing leaked early, and that next week's post is ready. It opens or updates an issue if something's wrong.
5. **Daily, IndexNow ping** at 17:00 UTC for Bing and others. Google finds posts through the sitemap in Search Console (issue 1).

---

## 8. Measuring and maintaining

- **Monthly** (after Search Console is set up): look at the queries each page is shown for, pick Phase 2 topics people are actually searching for, and note pages that get impressions but few clicks, which usually need a better title or description.
- **Quarterly:** refresh the top pages, add links to newer siblings, and set `updated` only on real changes. The first refresh is due in March 2027 for the guides.
- **Backlog, not weekly work:** a delivery guide to become the "On the day" pillar, more sample speeches (best man from a friend, father of the bride, mother of the groom), and the author bio (issue 7).

---

## 9. Publish log

| Date | Page | Status | Links out | Links in |
| --- | --- | --- | --- | --- |
| 19 Dec | /blog/why-the-best-stories-arent-yours | Live | 6 | 5 guides and samples |
| 19 Dec | /guides/how-to-write-a-wedding-speech (pillar) | Live | 14 | 3 guides |
| 22 Dec | /blog/how-to-start-a-maid-of-honour-speech | Live | 4 | maid-of-honour-speech-in-a-week, moh-sister sample, wedding-speech-nerves |
| 29 Dec | /blog/how-to-nudge-the-group-chat | Upgraded 29 Dec (922 words), live once merged | 4 | turn-friends-stories-into-a-speech, how-to-get-stories-from-groomsmen |
| 5 Jan | /blog/wedding-speech-nerves | Upgraded 29 Dec (954 words) | 4 | none yet |
| 12 Jan | /blog/funny-best-man-speech-without-being-cruel | Upgraded 30 Dec (1,053 words) | 4 | how-to-start-a-best-man-speech |
| 19 Jan | /blog/how-to-start-a-best-man-speech | New 30 Dec (1,004 words) | 5 | none yet |
| 19 Dec | All 10 guides and 6 samples | Links added | 3 to 5 each | from each other |

### Pending links

- When `funny-best-man-speech-without-being-cruel` goes live on 12 January, link to it from `/guides/best-man-speech-in-a-week` and `/guides/funny-wedding-speech-stories`.
- When `how-to-start-a-best-man-speech` goes live on 19 January, link to it from `/guides/best-man-speech-in-a-week` and `/blog/how-to-start-a-maid-of-honour-speech`.
- When `wedding-speech-nerves` goes live on 5 January, link to it from `/guides/how-long-should-a-wedding-speech-be` and from `what-to-say-in-a-wedding-toast` when that post is upgraded.
