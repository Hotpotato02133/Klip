import { Suspense } from "react";
import { connection } from "next/server";
import { HomeWorkspace } from "@/components/home-workspace";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="space-y-8" aria-busy="true" aria-label="Loading workspace">
      <Card className="border-border/80">
        <CardContent className="space-y-4 py-4">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="h-10 flex-1 animate-pulse rounded-lg bg-muted" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-muted sm:w-36" />
          </div>
        </CardContent>
      </Card>
      <Card className="border-border/80">
        <CardContent className="space-y-3 py-6">
          <div className="h-4 w-28 animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
        </CardContent>
      </Card>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <section className="mx-auto mb-8 max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Short links with real-time click analytics.
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Create clean custom slugs backed by Redis-cached redirects and live
          country, device, and browser breakdowns.
        </p>
      </section>

      <Suspense fallback={<WorkspaceFallback />}>
        <LiveWorkspace />
      </Suspense>
    </main>
  );
}
