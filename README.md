# Klip — Link Shortener & Analytics

Fast, privacy-friendly URL shortener with custom slugs, Redis-cached redirects, and real-time country/device analytics.

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS + `shadcn/ui` + `next-themes` (Light & Dark Mode)
- **Database:** PostgreSQL (Neon) + Drizzle ORM
- **Cache & Rate Limiting:** Upstash Redis
- **Analytics & Charts:** Vercel Geo Headers + `ua-parser-js` + Recharts
- **Hosting:** Vercel

## Project Docs
- [`AGENTS.md`](./AGENTS.md) — Engineering rules & AI agent context
- [`IMPLEMENTATION.md`](./IMPLEMENTATION.md) — Complete 6-phase build roadmap

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/your-username/klip.git](https://github.com/your-username/klip.git)
   cd klip
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   DATABASE_URL="postgresql://..."
   UPSTASH_REDIS_REST_URL="https://..."
   UPSTASH_REDIS_REST_TOKEN="..."
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```

4. **Push the database schema & start the dev server:**
   ```bash
   npx drizzle-kit push
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.