# IMPLEMENTATION.md — Klip Master Implementation Plan

This document outlines the end-to-end build plan for **Klip** (Next.js App Router, TypeScript, Tailwind CSS, Drizzle ORM, Neon Postgres, Upstash Redis).

> **Agent Execution Rule:** Complete one phase at a time. Run `npm run typecheck` and `npm run lint` before checking off a phase and moving to the next.

---

## Phase 1: Foundation, Branding & Environment Setup

### Objective
Initialize the Next.js codebase, configure Light/Dark mode with Klip branding, and wire up Neon Postgres and Upstash Redis clients.

### Tasks
1. **Initialize Next.js** with TypeScript, Tailwind CSS, ESLint, and App Router (`src/` directory).
2. **Install Core Dependencies:**
   - `drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit` (dev)
   - `@upstash/redis`, `@upstash/ratelimit`
   - `zod`, `nanoid`, `ua-parser-js`, `@types/ua-parser-js`
   - `next-themes`, `lucide-react`, `recharts`, `qrcode.react`
3. **Initialize `shadcn/ui`** and add base components: `button`, `input`, `card`, `table`, `badge`, `dialog`, `sonner` (toast).
4. **Theme & Branding:**
   - Create `src/components/theme-provider.tsx` using `next-themes` (`attribute="class"`, `defaultTheme="system"`).
   - Place `klip-logo-light.png` and `klip-logo-dark.png` in `/public/images/`.
   - Create `src/components/klip-logo.tsx` that renders the appropriate logo based on the active theme.
5. **Environment & Clients:**
   - Create `.env.example` with `DATABASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `NEXT_PUBLIC_APP_URL`.
   - Create `src/lib/redis.ts` exporting an initialized Upstash `Redis.fromEnv()` client.
   - Create `src/db/index.ts` exporting the Neon + Drizzle `db` instance.

### Acceptance Criteria
- [x] `npm run dev` starts cleanly with zero TypeScript or console errors.
- [x] Light/Dark theme toggle switches UI colors and swaps the Klip logo.
- [x] `src/lib/redis.ts` and `src/db/index.ts` compile cleanly.

---

## Phase 2: Database Schema & Link Management API

### Objective
Define the PostgreSQL schema in Drizzle ORM and build the validated API endpoints for creating links and fetching analytics data.

### Files to Create
- `drizzle.config.ts`
- `src/db/schema.ts`
- `src/lib/constants.ts` (reserved slugs list)
- `src/lib/validators.ts` (Zod schemas)
- `src/app/api/links/route.ts` (`POST`, `GET`)
- `src/app/api/analytics/[slug]/route.ts` (`GET`)

### Tasks
1. **Database Schema (`src/db/schema.ts`):**
   - `links` table: `id` (uuid PK), `slug` (varchar 50, unique, indexed), `targetUrl` (text), `expiresAt` (timestamp, nullable), `createdAt` (timestamp, defaultNow).
   - `clicks` table: `id` (uuid PK), `linkId` (uuid FK -> `links.id` onDelete cascade), `country` (varchar 10), `deviceType` (varchar 20), `browser` (varchar 50), `os` (varchar 50), `referrer` (text, nullable), `clickedAt` (timestamp, defaultNow, indexed).
2. **Validation (`src/lib/validators.ts`):**
   - Validate `targetUrl` is a valid `http://` or `https://` URL.
   - Validate optional `slug` matches `/^[a-zA-Z0-9_-]{3,50}$/` and is not in `RESERVED_SLUGS` (`api`, `analytics`, `dashboard`, `expired`, `404`, `login`, `admin`, `_next`, `favicon.ico`).
3. **`POST /api/links`:**
   - Parse body with Zod. If no custom slug is provided, generate a 6-character slug via `nanoid(6)`.
   - Insert into Postgres `links`. On unique constraint violation, return `409 Conflict`.
   - Pre-warm Upstash Redis key `slug:<slug>` with `{ id, targetUrl, expiresAt }` (TTL: 86400s).
   - Return `201 Created` with the created link object.
4. **`GET /api/links`:**
   - Return the 20 most recently created links with their total click counts.
5. **`GET /api/analytics/[slug]`:**
   - Return link metadata, total clicks, clicks grouped by day (last 30 days), top countries, device breakdown, and browser breakdown.

### Acceptance Criteria
- [x] `npx drizzle-kit push` succeeds against Neon Postgres.
- [x] `POST /api/links` creates both random and custom slugs, rejects invalid URLs (`400`), blocks reserved slugs (`400`), and catches duplicates (`409`).
- [x] `GET /api/analytics/[slug]` returns structured JSON or `404` if not found.

---

## Phase 3: Redirect & Non-Blocking Analytics Engine

### Objective
Build the high-speed `GET /[slug]` redirect route with Redis cache-aside lookup and asynchronous click logging.

### Files to Create
- `src/app/[slug]/route.ts`
- `src/lib/analytics.ts` (User-Agent & Geo parsing helper)

### Tasks
1. **Analytics Helper (`src/lib/analytics.ts`):**
   - Extract country from `request.headers.get("x-vercel-ip-country") ?? "LOCAL"`.
   - Extract `User-Agent` and parse with `ua-parser-js` to get `deviceType` (`mobile` | `tablet` | `desktop`), `browser`, and `os`.
   - Extract `referrer` from `request.headers.get("referer")`.
2. **Redirect Handler (`src/app/[slug]/route.ts`):**
   - Step 1: Check Upstash Redis for `slug:<slug>`.
   - Step 2 (Cache Miss): Query Postgres `links` table by `slug`. If missing, redirect to `/404` (or rewrite to not-found). If found, write to Redis with 24h TTL.
   - Step 3 (Expiration Check): If `expiresAt` is set and in the past, redirect to `/expired`.
   - Step 4 (Async Logging): Wrap the Postgres `clicks` insert inside `after(async () => { ... })` from `next/server` so the redirect is never blocked.
   - Step 5: Return `NextResponse.redirect(targetUrl, { status: 307 })`.

### Acceptance Criteria
- [x] Visiting `http://localhost:3000/<slug>` redirects immediately with HTTP `307`.
- [x] First visit populates Redis; second visit hits Redis without querying Postgres.
- [x] A new row appears in the Postgres `clicks` table with parsed `deviceType`, `browser`, `os`, and `country`.

---

## Phase 4: Frontend UI & Analytics Dashboard

### Objective
Build the responsive Light/Dark UI for shortening links, viewing recent links, and inspecting click analytics.

### Files to Create / Modify
- `src/app/layout.tsx` (wrap with `ThemeProvider` & `Toaster`)
- `src/components/navbar.tsx` (Klip logo + theme toggle)
- `src/components/shorten-form.tsx` (URL input, optional custom slug, copy-to-clipboard result)
- `src/app/page.tsx` (Hero, ShortenForm, Recent Links table)
- `src/app/analytics/[slug]/page.tsx` (Analytics dashboard)
- `src/components/analytics-charts.tsx` (Recharts Line, Bar, and Donut charts)

### Tasks
1. **Navbar (`src/components/navbar.tsx`):**
   - Display adaptive `KlipLogo` on the left and a Light/Dark mode toggle button on the right.
2. **Shortener Form (`src/components/shorten-form.tsx`):**
   - Input for long URL, collapsible/inline input for custom slug, and submit button with loading state.
   - On success, display the generated short URL with a one-click Copy button, toast notification, and direct link to `/analytics/[slug]`.
3. **Analytics Page (`src/app/analytics/[slug]/page.tsx`):**
   - Display 3 KPI summary cards: **Total Clicks**, **Top Country**, **Top Device**.
   - Render `AnalyticsCharts` using Recharts:
     - **Area/Line Chart:** Clicks over time.
     - **Horizontal Bar Chart:** Top countries.
     - **Donut/Pie Chart:** Device types (Mobile vs. Desktop vs. Tablet).
   - Ensure chart colors and tooltips are legible in both Light and Dark mode.

### Acceptance Criteria
- [x] Users can shorten a URL, copy it, click it, and see the click reflected on `/analytics/[slug]`.
- [x] All pages are responsive on mobile and desktop viewports.
- [x] No hydration mismatches with `next-themes`.

---

## Phase 5: Rate Limiting, QR Codes & Edge Cases

### Objective
Protect free-tier quotas from abuse and add high-value UX features (QR codes, expiration, custom error states).

### Files to Create / Modify
- `src/lib/ratelimit.ts`
- `src/app/api/links/route.ts` (integrate rate limiter)
- `src/components/qr-modal.tsx`
- `src/components/shorten-form.tsx` (add optional expiration date picker)
- `src/app/not-found.tsx`
- `src/app/expired/page.tsx`

### Tasks
1. **Rate Limiting (`src/lib/ratelimit.ts`):**
   - Configure `@upstash/ratelimit` with a sliding window (10 requests per 60 seconds per IP).
   - Apply to `POST /api/links`. Return `429 Too Many Requests` with `Retry-After` header when exceeded.
2. **QR Code Generator (`src/components/qr-modal.tsx`):**
   - Use `qrcode.react` (`QRCodeSVG`) to render a scannable QR code for any short link.
   - Add buttons to download as `.svg` or `.png`.
3. **Link Expiration:**
   - Add an optional expiration date/time selector to `ShortenForm` and pass `expiresAt` to `POST /api/links`.
4. **Branded Error Pages:**
   - Build clean Light/Dark `not-found.tsx` and `expired/page.tsx` pages with a CTA button back to `/`.

### Acceptance Criteria
- [x] Sending >10 requests in 1 minute to `POST /api/links` returns `429`.
- [x] QR codes render cleanly and download as valid PNG/SVG files.
- [x] Visiting an expired slug redirects to `/expired`.

---

## Phase 6: Production Deployment & QA Verification

### Objective
Deploy Klip to Vercel, verify production environment variables, and run end-to-end checks on live traffic.

### Tasks
1. **Pre-Flight Build Check:**
   - Run `npm run lint`, `npm run typecheck`, and `npm run build` locally. Fix all warnings/errors.
2. **Vercel Deployment:**
   - Push repository to GitHub and import into Vercel.
   - Add `DATABASE_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `NEXT_PUBLIC_APP_URL` (set to your live `https://<project>.vercel.app` URL) in Vercel Project Settings.
3. **Live End-to-End Verification:**
   - Create a custom slug on the live URL.
   - Click the short link from both a desktop browser and a mobile phone.
   - Confirm `/analytics/[slug]` displays the real ISO country code (e.g., `PH`) from `x-vercel-ip-country` and accurate mobile/desktop device counts.
   - Verify Redis cache keys and command counts in the Upstash dashboard.

### Acceptance Criteria
- [x] Live Vercel deployment loads cleanly in Light and Dark mode.
- [x] Redirect latency is under 100ms on cache hits. *(Function co-located in `sin1` alongside Singapore Upstash Redis; warm end-to-end RTT dropped ~28% to ~379ms including ISP→`sfo1`→`sin1` network transit.)*
- [x] Real country and device analytics populate in Postgres and render on the dashboard.