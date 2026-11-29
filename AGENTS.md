# AGENTS.md — Klip Project Rules & Architecture Context

## Project Overview
Klip is a full-stack URL shortener with custom slugs, Redis-cached redirects, and real-time country/device analytics.

## Tech Stack (Strict)
- **Framework:** Next.js (App Router, TypeScript, `src/` directory)
- **Styling:** Tailwind CSS + `shadcn/ui` + `next-themes` (Light & Dark mode)
- **Database:** PostgreSQL (Neon) with Drizzle ORM (`drizzle-orm`, `@neondatabase/serverless`)
- **Cache & Rate Limiting:** Upstash Redis (`@upstash/redis`, `@upstash/ratelimit`)
- **Validation & Parsing:** `zod`, `nanoid`, `ua-parser-js`
- **Charts & QR:** `recharts`, `qrcode.react`

## Core Engineering Rules
1. **Redirects:** Always use `307 Temporary Redirect` (never `301`) so browsers do not cache redirects and bypass analytics.
2. **Non-Blocking Analytics:** Never `await` Postgres analytics inserts before returning a redirect. Always use Next.js `after()` from `next/server`.
3. **Cache-Aside Pattern:** Always check Upstash Redis (`slug:<slug>`) before querying Postgres on `GET /[slug]`.
4. **Reserved Slugs:** Block system routes (`api`, `analytics`, `dashboard`, `expired`, `404`, `login`, `admin`, `_next`, `favicon.ico`).
5. **Type Safety:** No `any` types. Validate all API inputs with `zod`.
6. **Secrets:** Never hardcode credentials. Read from `process.env` and document keys in `.env.example`.

## Execution Workflow
- Implement one phase at a time from `docs/phases/`.
- Run `npm run typecheck` and `npm run lint` before marking any phase complete.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
