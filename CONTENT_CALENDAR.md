# Blog calendar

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
| 2027-01-19 | What to say about the partner when you barely know them | what to say about the groom in a maid of honour speech | writing, maid-of-honour, best-man |
| 2027-01-26 | What to say in a wedding toast | what to say in a wedding toast | on-the-day, writing |
| 2027-02-02 | Father of the bride speech: what to include | father of the bride speech | family-speeches, etiquette |
| 2027-02-09 | How to collect stories without the bride or groom finding out | collect stories for wedding speech secretly | collecting-stories |
| 2027-02-16 | Who speaks when at a wedding | wedding speech order | etiquette, on-the-day |
| 2027-02-23 | Should you read your wedding speech from your phone? | reading wedding speech from phone | on-the-day |
| 2027-03-02 | Sister of the bride speech: ideas that work | sister of the bride speech | family-speeches, maid-of-honour |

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

## Automating it

Posts are Markdown in the repo, so a weekly scheduled Claude task can draft the next post from this table and open a pull request for review. Nothing publishes without a merge. If the team would rather edit in a CMS, Sanity can replace `src/lib/content.ts` later, with the page code unchanged.
