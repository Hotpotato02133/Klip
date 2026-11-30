import { Suspense } from "react";
import { connection } from "next/server";
import { HomeWorkspace } from "@/components/home-workspace";
import { RoutingPipeline } from "@/components/routing-pipeline";
import { getConfiguredAppUrl, getRecentLinks } from "@/lib/queries";

function getOriginDisplay(): string {
  const raw = getConfiguredAppUrl();
  try {
    const parsed = new URL(raw);
    return parsed.host;
  } catch {
    return raw.replace(/^https?:\/\//, "");
  }
}

async function LiveWorkspace() {
  await connection();
  const initialLinks = await getRecentLinks();
  return (
    <HomeWorkspace
      initialLinks={initialLinks}
      appOriginDisplay={getOriginDisplay()}
    />
  );
}

function WorkspaceFallback() {
  return (
    <div aria-busy="true" aria-label="Loading Klip workspace">
      <section className="relative overflow-hidden border-b border-border/75">
        <div className="mx-auto w-full max-w-6xl px-4 pt-14 pb-20 sm:px-6 sm:pt-20 sm:pb-24 lg:px-8 lg:pt-24 lg:pb-28">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-5 lg:col-span-6">
              <div className="h-14 w-5/6 animate-pulse rounded-lg bg-muted" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
              <div className="grid grid-cols-3 gap-3 border-t border-border/80 pt-6 sm:max-w-md">
                <div className="h-12 animate-pulse rounded bg-muted" />
                <div className="h-12 animate-pulse rounded bg-muted" />
                <div className="h-12 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-5 lg:col-span-6">
              <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
              <div className="mt-4 h-4 w-40 animate-pulse rounded bg-muted" />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 h-8 w-44 animate-pulse rounded bg-muted" />
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card p-5">
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<WorkspaceFallback />}>
        <LiveWorkspace />
      </Suspense>

      <RoutingPipeline />

      <footer className="border-t border-border/75 py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p className="font-mono">
            Klip · Next.js 16 · Upstash Redis · Neon Postgres
          </p>
          <p>Privacy-friendly link routing with non-blocking telemetry.</p>
        </div>
      </footer>
    </main>
  );
}
