# Word Has It

A wedding speaker sends one link to the group chat. Friends leave stories by talking or typing, only the speaker sees them, and the stories become a speech in the speaker's voice.

- Collecting stories is free. The speech and the keepsake for the couple are one-off payments, priced in the visitor's currency: US$39 and US$29, £25 and £19, €29 and €22, CA$45 and CA$35, A$45 and A$35, NZ$49 and NZ$35. Prices include any VAT or GST.
- Contributors never make an account. Organisers sign in with a magic link.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no configuration at all you get:

| Service | Local fallback |
| --- | --- |
| Postgres | Embedded PGlite in `.data/pglite`, migrated automatically |
| Audio storage | Files in `.data/uploads` |
| Email | Logged to the console and kept at `/dev/emails` |
| Writing (tidy, draft, room check, cue cards) | The `claude` CLI on your machine |
| Speech to text | None: contributors are asked to type any answer that can't be transcribed |
| Payments | A pretend checkout at `/dev/checkout/...` |
| Admin | Everyone is admin at `/admin` |

The Claude CLI needs to be installed and signed in (`claude` on your PATH). Set `ANTHROPIC_API_KEY` to use the API instead.

Copy `.env.example` to `.env.local` to switch on real services one at a time.

## Commands

```bash
npm run dev           # development server
npm run build         # production build
npm test              # unit tests (honesty checks, copy, dates)
npm run typecheck
npm run lint
npm run eval:drafts   # drafting acceptance checks against the real model (slow, costs tokens)
npm run db:generate   # new migration after editing src/lib/db/schema.ts
npm run db:migrate    # apply migrations to DATABASE_URL
```

## Where things are

- `src/app` pages and API routes. `/p/[token]` is the contributor page, `/projects/[id]` the organiser dashboard, `/k/[token]` the honoree's keepsake.
- `src/lib/writing` prompts, drafting, tidying and the honesty checks (`honesty.ts`) that stop the model adding words or inventing names.
- `src/lib/llm` the swappable model interface (Claude API or Claude CLI).
- `src/lib/jobs.ts` the daily jobs: digests, the post-wedding email, expiry and deletion.
- `content/` guides, sample speeches and blog posts in Markdown.
- `LAUNCH.md` what's needed to go live, and the known tech debt.
