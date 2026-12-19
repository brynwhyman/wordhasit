# Going live, and the tech debt

Everything in v1 works locally without any keys. This is what's needed to put it on the internet, followed by the debt we knowingly took on.

## 1. Accounts and keys to set up

| Service | What to do | Env vars |
| --- | --- | --- |
| Domain | Decide the domain. The site runs on `wordhasit.app` (wordhasit.com is taken). The code uses it in the from-address, contact email and share links (`shortLink` prints the host). | `APP_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` |
| Vercel | Import the repo. Framework preset Next.js. Set all env vars below for Production. Use the Pro plan: drafting needs functions that run up to 300 seconds. | |
| Database | In the Vercel project, go to Storage, add **Neon** (Postgres) from the Marketplace and pick the region nearest your Vercel functions. It sets `DATABASE_URL` (pooled) for you. Billing goes through Vercel. | `DATABASE_URL` |
| Audio storage | In the Vercel project, go to Storage, create a **Blob** store with **private** access and connect it to the project. It sets `BLOB_STORE_ID` (newer stores, signed in through Vercel) or `BLOB_READ_WRITE_TOKEN` (older stores) for you. | `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` |
| Database | Nothing to run: every build applies new migrations first (`npm run build` runs `scripts/migrate.ts`). If a migration fails, the deploy fails and the previous version stays live. | |
| Anthropic | Create an API key. Drafting uses `claude-opus-5-5` with server-side refusal fallbacks switched on, so if the model declines a request it's retried on a fallback model automatically. | `ANTHROPIC_API_KEY` |
| Deepgram | Create an API key (nova-3 model). Without it, contributors who talk are asked to type instead. | `DEEPGRAM_API_KEY` |
| Stripe | Create a webhook endpoint at `https://<domain>/api/stripe/webhook` listening for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded`. In Stripe settings, turn on customer receipt emails, set the support email and statement descriptor (WORDHASIT), Promotion codes you create in Stripe work at checkout straight away, which covers referral and launch codes. Prices are set in code (`PRICE_TABLE` in `src/lib/pricing.ts`) in six currencies, picked from the visitor's country, so no Stripe products are needed; leave Adaptive Pricing off so it doesn't convert them again. Prices include tax. To collect VAT or sales tax, add your head office address and registrations under Settings → Tax, then set `STRIPE_AUTOMATIC_TAX=true`; Stripe refuses to start a checkout with tax on until the address is set. | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_AUTOMATIC_TAX` |
| Brevo | Add the sending domain and verify it (SPF, DKIM and DMARC records), add `hello@` as a sender, and create an API key under SMTP & API. In the transactional settings, turn **off click tracking** so sign-in links aren't rewritten through Brevo's tracker. | `BREVO_API_KEY`, `EMAIL_FROM` |
| Cron | `vercel.json` runs `/api/cron/daily` at 17:00 UTC. Set a random `CRON_SECRET`; Vercel sends it automatically. | `CRON_SECRET` |
| Admin | Your email address(es). | `ADMIN_EMAILS` |
| PostHog | Optional. Events are stored in our own `events` table regardless, and `/admin` reads from there. | `POSTHOG_KEY`, `POSTHOG_HOST` |

On start, production logs `[config] Missing production settings: …` if anything required is unset.

## 2. Before the first real user

- [ ] Run `npm run eval:drafts` against the API key (10 runs) and read the drafts, not just the pass/fail.
- [ ] Do a real payment end to end in Stripe test mode (card 4242 4242 4242 4242, and 4000 0025 0000 3155 for 3-D Secure), including paying before saving the project to an email, then one in live mode and refund it. Use `stripe listen --forward-to localhost:3000/api/stripe/webhook` locally.
- [ ] Talk to an accountant about VAT and US sales tax before selling widely. Digital products are taxed where the buyer lives once you pass each country's threshold.
- [ ] Record three answers on an iPhone (Safari, opened from iMessage) and an Android phone (Chrome, opened from WhatsApp), on mobile data. Check the share card unfurls in both apps.
- [ ] Send a magic link to Gmail and Outlook and check it lands in the inbox, not spam.
- [ ] Have a lawyer read `/privacy` and `/terms`. They're written plainly and honestly, but not by a lawyer. Name the legal entity in both.
- [ ] Check the AI and speech-to-text providers' data terms match what `/privacy` promises (no training on our data). Turn on zero data retention with Deepgram if available on your plan.
- [ ] Per-IP rate limits are built in (see debt item 3). If you see abuse anyway, add Vercel Firewall or bot protection in front of `/p/*` and `/api/c/*`.
- [ ] Verify wordhasit.app in Brevo (the domain is registered and the Stripe webhook already points at it).
- [ ] Submit `/sitemap.xml` in Google Search Console and Bing Webmaster Tools once the domain is live.
- [ ] Set up error monitoring (Sentry or Vercel's) so failed drafts and transcriptions are visible.
- [ ] Check the database's restore window in Neon (point-in-time restore is included; the free plan keeps a shorter history) and do one practice restore to a branch.

## Security

A full sweep was done before launch. What's in place:

- **Access:** every organiser page, API route and server action checks the signed-in account or the creator cookie for that one project. Other people's projects return 404, not 403, so ids can't be probed. Contributors can only touch their own unsent contribution, by an unguessable id. Keepsake links are 24 random characters.
- **Sign-in:** magic links are single use (claimed atomically), expire after an hour, are stored hashed, land on a button so email scanners can't use them up, and only redirect within the site. Sessions are random tokens stored hashed, in `__Host-` cookies that are HttpOnly, Secure and SameSite=Lax, which also blocks cross-site form posts.
- **Payments:** only Stripe's signed webhook, or a direct lookup with Stripe on return, unlocks anything. The simulated checkout and `/dev/*` pages are off in production.
- **Abuse:** per-IP rate limits on every public write (see debt item 3), at most 15 new versions of a draft per project per day, a daily spending ceiling on recordings (below), audio checked by size, type and file signature, every text field length-limited.
- **Data:** audio lives in a private Blob store and is never served to browsers. Row-level security is on for every table, so if Neon's optional Data API is ever switched on it can't read anything. Contributor emails and old data are deleted on the schedule in `/privacy`.
- **Browser:** a strict Content Security Policy (own origin only, no framing), HSTS, nosniff, DENY framing, a same-origin opener policy, and a Permissions-Policy that allows the microphone only on our own pages.
- **Model input:** stories are treated as material, not instructions, in every prompt, and the organiser always reviews the draft before anyone hears it.
- **Dependencies:** `npm audit` shows no known vulnerabilities in production packages. Turn on Dependabot alerts in GitHub to keep it that way.

Still worth doing:

- [ ] Turn on Vercel's bot protection or firewall rules for `/p/*` and `/api/c/*` if you see spam.
- [ ] Add error monitoring (Sentry or Vercel), with emails and story text scrubbed from reports.
- [ ] Turn on GitHub secret scanning and Dependabot, and two-factor login on GitHub, Vercel, Stripe, Neon and Brevo.
- [ ] Set `ADMIN_EMAILS`. Without it, nobody can open `/admin` in production.
- [ ] Have someone outside the project try to break it before a big launch push.
- [ ] The CSP allows inline scripts, because Next.js needs them without a nonce setup. Moving to nonces would tighten it further, at the cost of static rendering.

## 3. Decisions we made that differ from the brief

- **Everything runs on Vercel, not Supabase.** The brief named Supabase; we use Neon Postgres and a private Blob store, both added and billed through Vercel, and Brevo for email.
- **Auth is our own magic link, not Supabase Auth.** It's about a hundred lines (`src/lib/auth.ts`), works offline in development and doesn't tie login to the database host. Sessions are random tokens stored hashed. Magic links land on a page with a button, so email scanners that pre-open links can't use them up. Typing an email to save a project does **not** sign that browser in as that email; you have to click the link, which stops anyone claiming another person's account.
- **The browser that creates a link keeps access to that one project** through a long-lived cookie, before and after saving with an email. That's what lets people try it without an account.
- **Minimum stories to write from is 3**, or 2 for a late organiser. The brief only specified the late number.
- **Unsaved links** stop working after 7 days and are deleted a day later, along with their audio.
- **Projects with no wedding date** are deleted 18 months after creation, since "12 months after the wedding" can't be computed.
- **Contributor emails** are deleted straight after the single post-wedding email is sent. The email outbox, which stores addresses, is pruned after 30 days.
- **Next.js 16 `cacheComponents` is off.** Nearly every page is per-user and dynamic; content pages are statically generated.
- **Contributors choose talk or write at the start, then get one question per screen either way.** The brief had typing as three textareas on one screen. One at a time felt calmer and matches how the talking flow works. Every question can switch mode or be skipped, and typed answers are kept on the phone until sent.
- **Tidying a transcript is deliberately light, and free by default.** A plain clean-up removes ums and repeated words and keeps every other word, with no AI involved, because contributors answer before anyone has paid. Setting `TIDY_WITH_CLAUDE=true` has Claude also take out false starts (about 2–3 cents an answer); if its tidy adds any word or removes more than a fifth of the real words, we throw it away and use the plain clean-up. Contributors can switch back to their exact transcript on the review screen. The speech prompt quotes people in their own words, and a style check flags common machine-writing tells (em dashes, "not just X but Y", "testament to", runs of tiny sentences) as a retry hint.
- **The blog is Markdown files in the repo, not a CMS.** Posts with a future `date` stay hidden until that day (pages revalidate hourly, so no redeploy is needed). See `CONTENT_CALENDAR.md` for the schedule, tags and house style.
- **Locally, writing uses the Claude CLI** (`claude -p` with a JSON schema). It's only for development and the eval script.

## 4. Tech debt, most important first

1. **Audio goes through our server.** Uploads are posted to `/api/c/[cid]/answers`, which is limited to 4 MB by Vercel's 4.5 MB request limit. Recordings are capped at 4 minutes at 32 kbps (about 1 MB) to fit. The better design is uploading straight from the browser to Blob (`@vercel/blob/client` with `handleUpload`), then a call to start processing.
2. **Background work runs in `after()`**, inside the same function invocation. Transcription and drafting survive the response but not a crashed or timed-out function. The daily cron retries recordings stuck in processing, and a stale draft lock expires after 6 minutes so the organiser can retry. A real queue (Inngest, QStash or Vercel Queues) would make this sturdier and give retries with backoff.
3. **Rate limits live in Postgres.** Per IP, per hour: 30 contribution starts, 60 audio uploads, 20 new links, 10 save-by-email claims, 10 sign-in requests, 300 analytics events (plus five sign-in links an hour per address). It's a fixed-window counter in the `rate_limits` table (`src/lib/rate-limit.ts`), so it costs one write per request and a burst at a window edge can reach double the limit. People behind one shared IP (an office, a university) share the limit. Move to Upstash or Vercel's firewall if traffic grows, and prune the table from the daily cron if it gets large.
3a. **Daily spending ceiling on recordings (under $10 a day at worst).** Recordings are the only paid work anyone can trigger without paying, so they're capped whatever IP addresses requests come from: 60 recordings a day per link, 1,000 a day across the site, and 2,000 minutes of audio a day sent to Deepgram, which is under $9 (each file reserves the longest it could be before it's sent, then gives back what it didn't use). Cleaning up answers is free unless `TIDY_WITH_CLAUDE` is on; if you turn it on, lower the site-wide cap to about 200 recordings a day to stay near $10. When a cap is reached, contributors are asked to type instead. Raise the numbers in `src/app/api/c/[cid]/answers/route.ts` and `src/lib/contribute.ts` as you grow.
4. **Digest timing is one cron a day**, so "at most once a day" holds but the email arrives at 17:00 UTC whatever the organiser's time zone.
5. **The invented-name check is a heuristic.** It catches capitalised words that aren't in the inputs, but ignores sentence-initial words to avoid false alarms, so an invented name that only ever starts a sentence would slip through. It's a backstop to the prompt, which is the main defence.
6. **Room check runs on the whole draft after every section rewrite** (one extra model call). It keeps "Keep" decisions for identical lines. Fine at this scale.
7. **Draft history is kept but not shown.** Each full draft or section rewrite saves a new version; your own edits update the latest version in place. There's no "go back to an earlier version" button yet.
8. **No automated end-to-end tests in CI.** Unit tests cover the honesty checks and copy; the full flow was checked by hand with Playwright scripts. Add a Playwright suite using the simulated checkout and a fake LLM (`setLLMForTests` exists for this).
9. **Contributor resume relies on localStorage.** Closing the tab keeps answers already uploaded, and the same phone picks up where it left off. A different device starts fresh.
10. **Admin metrics are computed on request** with plain SQL over the events table. Fine for thousands of projects; add rollups later.
11. **UK and US spelling.** Copy uses UK spelling ("organiser", "honour") throughout, following the samples. There's no locale switch.
12. **Prices are set per currency in code** (`src/lib/pricing.ts`): US dollars, pounds, euros, and Canadian, Australian and New Zealand dollars, chosen from Vercel's `x-vercel-ip-country` header. Everywhere else pays in US dollars. Revenue totals need splitting by currency, which is saved with each payment.
13. **Fonts are vendored** (`src/assets/fonts`) for the share card and PDFs, and loaded through `next/font` for the site. Keep the two in step if the type changes.

## 5. Out of scope for v1, as the brief says

SMS or WhatsApp sending, video, a native app, printed keepsakes, non-wedding speeches (the data model has an `occasion` column ready), couples buying for themselves, referral or affiliate schemes, multiple organisers, comments, and languages other than English.
