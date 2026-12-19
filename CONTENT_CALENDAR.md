# Blog calendar

`BLOG_CONTENT_PLAN.md` is the source of truth for clusters, linking rules and the calendar. This file keeps the list of scheduled posts and future topics; where they differ, the plan wins.

One post a week, published on Tuesdays. The blog launched with a single post on 2026-12-19, then one a week, so the site grows at a steady pace rather than in a burst. Posts live in `content/blog/*.md`. A post with a future `date` is written and committed now, then appears on its day without a deploy: blog pages, tag pages, the RSS feed and the sitemap all revalidate hourly.

## How to add a post

```md
---
title: Sentence-case title that answers the search
description: One or two sentences, under 160 characters, for the search snippet.
date: 2027-02-16          # publish date (UTC); a Tuesday
tags: [best-man, writing] # from TAGS in src/lib/content.ts
keyword: best man speech structure   # the one search phrase it's written for
updated: 2027-03-01       # optional, when you revise it
---
```

Every post gets, automatically: its own title and description, canonical URL, Open Graph and Twitter tags, a matchbook share image, BlogPosting and BreadcrumbList structured data, reading time, tag links, related posts, and an RSS entry with categories.

## House style (read before writing)

- Write like a friend who's done this before, in plain sentences. No em dashes, no runs of one-word fragments, no "not just X, but Y", no "here's the thing".
- No clichés or AI words: testament, journey, truly, incredible, cherish, special day, soulmate, tie the knot.
- Use the house examples (Maya and Priya, Kofi and Tom) and invent no quotes from "real couples".
- Never about drinking, pubs or sport, and never "mate".
- Every post ends with the start button (added automatically) and should have one concrete example a reader can copy.

## Published and scheduled

| Date | Title | Keyword | Tags |
| --- | --- | --- | --- |
| 2026-12-19 | Why the best stories about them aren't yours | wedding speech stories from friends | collecting-stories, writing |
| 2026-12-22 | How to start a maid of honour speech | how to start a maid of honour speech | maid-of-honour, writing |
| 2026-12-29 | How to nudge the group chat without being annoying | how to remind friends to send stories | collecting-stories |
| 2027-01-05 | How to calm your nerves before a wedding speech | wedding speech nerves | on-the-day |
| 2027-01-12 | How to be funny in a best man speech without being cruel | funny best man speech | best-man, writing |
| 2027-01-19 | How to start a best man speech (new, to write) | how to start a best man speech | best-man, writing |
| 2027-01-26 | What to say in a wedding toast | what to say in a wedding toast | on-the-day, writing |
| 2027-02-02 | Father of the bride speech: what to include | father of the bride speech | family-speeches, etiquette |
| 2027-02-09 | How to collect stories without the bride or groom finding out | collect stories for wedding speech secretly | collecting-stories |
| 2027-02-16 | Who speaks when at a wedding | wedding speech order | etiquette, on-the-day |
| 2027-02-23 | Sister of the bride speech: ideas that work | sister of the bride speech | family-speeches, maid-of-honour |
| 2027-03-02 | Should you read your wedding speech from your phone? | reading wedding speech from phone | on-the-day |

## Next up (to write)

Wedding season peaks April to September, and searches for speech help start four to eight weeks before each wedding, so the spring posts matter most.

| Date | Title | Keyword | Tags |
| --- | --- | --- | --- |
| 2027-03-09 | Best man speech structure, minute by minute | best man speech structure | best-man, writing |
| 2027-03-16 | Mother of the groom speech: what to say | mother of the groom speech | family-speeches |
| 2027-03-23 | How to end a wedding speech | how to end a wedding speech | writing, on-the-day |
| 2027-03-30 | Joint maid of honour speech: how to split it | joint maid of honour speech | maid-of-honour, writing |
| 2027-04-06 | Brother of the groom speech ideas | brother of the groom speech | family-speeches, best-man |
| 2027-04-13 | Giving a speech at a same-sex wedding: what changes and what doesn't | speech for same sex wedding | writing, etiquette |
| 2027-04-20 | How to mention someone who has died in a wedding speech | mention someone who died in wedding speech | writing, family-speeches |
| 2027-04-27 | Best man speech when you've got nothing funny to say | best man speech not funny | best-man, writing |
| 2027-05-04 | How far ahead to start your wedding speech | when to start writing wedding speech | writing, collecting-stories |
| 2027-05-11 | Maid of honour speech for a best friend you met as adults | maid of honour speech best friend | maid-of-honour |

## How publishing works

1. **Writing (weekly, automated).** A scheduled Claude task runs every Wednesday. It first upgrades any post marked `status: needs-upgrade` that's due within three weeks (most of the launch posts were too short and had no links to the rest of the site). Then, if fewer than three weeks of posts are scheduled, it writes the next topic from "Next up", dated the Tuesday after the last scheduled post. Each run opens one pull request and sends a notification. Nothing goes live until the pull request is merged.
2. **Checks (every pull request).** `npm run check:posts` and `npm test` must pass. A post fails if: its title is over 60 characters or its description isn't 70 to 160; it has no keyword, tags or `##` headings; its date isn't a Tuesday or clashes with another post; its slug, title or keyword duplicates a post, or its keyword is already targeted by a guide or speech page (two pages chasing one search compete with each other); the keyword's main words aren't in the title or first paragraph; it's under 600 words; it links to fewer than two of our own pages; or it breaks the house style above. The rules are in `src/lib/content-checks.ts`.
3. **Going live (automatic).** A merged post appears at midnight UTC on its date: the post, `/blog`, tag pages, RSS and the sitemap revalidate hourly. A post still marked `needs-upgrade` never appears, whatever its date.
4. **Announcing (automatic).** The daily cron at 17:00 UTC pings IndexNow, so Bing, DuckDuckGo and Yahoo pick up the new post the same day. Google finds it through the sitemap submitted in Search Console.
5. **Publish-day check (weekly, automated).** Early every Tuesday a scheduled Claude task confirms the post is live, in the sitemap and RSS, with the right canonical link, and that next week's post hasn't leaked early. It notifies you either way, and opens a GitHub issue if something's wrong.

## Why one a week, and for how long

Search engines don't reward volume. They reward pages that fully answer a question from a source they trust, and they penalise large amounts of thin or mass-produced content. A steady weekly post that a person has reviewed builds the site's standing without that risk, and it gives search engines a reason to come back regularly. New pages usually take three to six months to rank, and wedding speech searches peak from April to September, so posts written now are timed for the season. Plan on at least a year at this pace, and use Search Console each month to choose topics people are actually searching for.
