import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Calendar, ExternalLink } from "lucide-react";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { CopyButton } from "@/components/copy-button";
import { QrModal } from "@/components/qr-modal";
import { RefreshAnalyticsButton } from "@/components/refresh-analytics-button";
import { buttonVariants } from "@/components/ui/button";
import { getLinkAnalytics } from "@/lib/queries";
import { analyticsSlugParamSchema } from "@/lib/validators";

const createdDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatUtcDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return createdDateFormatter.format(parsed);
}

function capitalize(value: string): string {
  if (!value) return "—";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function AnalyticsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug: rawSlug } = await params;
  const parsedSlug = analyticsSlugParamSchema.safeParse(rawSlug);
  if (!parsedSlug.success) {
    notFound();
  }

  const analytics = await getLinkAnalytics(parsedSlug.data);
  if (!analytics) {
    notFound();
  }

  const topCountry = analytics.topCountries[0];
  const topDevice = analytics.devices[0];
  const isExpired = analytics.link.isExpired;

  return (
    <div data-ui className="space-y-6">
      {/* Link Summary Header */}
      <div className="klip-animate-enter relative overflow-hidden rounded-2xl border border-border/85 bg-card p-5 sm:p-6">
        <div
          className="klip-blueprint-grid pointer-events-none absolute inset-0 opacity-20"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                /{analytics.link.slug}
              </h1>
              {isExpired ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
                  <span className="size-1.5 rounded-full bg-destructive" />
                  Expired
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-signal/35 bg-signal/10 px-2.5 py-0.5 text-xs font-medium text-signal">
                  <span className="size-1.5 rounded-full bg-signal" />
                  Active
                </span>
              )}
            </div>

            <p
              className="truncate font-mono text-xs text-muted-foreground sm:text-sm"
              title={analytics.link.targetUrl}
            >
              {analytics.link.targetUrl}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5" aria-hidden="true" />
                Created {formatUtcDate(analytics.link.createdAt)}
              </span>
              {analytics.link.expiresAt ? (
                <span>Expires {formatUtcDate(analytics.link.expiresAt)}</span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <CopyButton
              value={analytics.link.shortUrl}
              label="Copy short link"
              variant="default"
              size="sm"
            />
            <QrModal
              shortUrl={analytics.link.shortUrl}
              slug={analytics.link.slug}
              variant="outline"
              size="sm"
            />
            <a
              href={`/${analytics.link.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span>Visit</span>
            </a>
            <RefreshAnalyticsButton />
          </div>
        </div>
      </div>

      {/* 3 Type-First KPI Summary Panels */}
      <section
        aria-label="Key performance metrics"
        className="klip-animate-enter grid gap-px overflow-hidden rounded-2xl border border-border/85 bg-border/85 sm:grid-cols-3"
        style={{ animationDelay: "70ms" }}
      >
        <div className="bg-card p-5 sm:p-6">
          <p className="text-xs font-medium text-muted-foreground">
            Total Clicks
          </p>
          <p className="mt-2 font-heading text-4xl font-bold tracking-tight text-foreground tabular-nums">
            {analytics.totalClicks.toLocaleString("en-US")}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            All-time tracked 307 redirects
          </p>
        </div>

        <div className="bg-card p-5 sm:p-6">
          <p className="text-xs font-medium text-muted-foreground">
            Top Country
          </p>
          <p className="mt-2 font-heading text-4xl font-bold tracking-tight text-foreground">
            {topCountry ? topCountry.country : "—"}
          </p>
          <p className="mt-1.5 font-mono text-xs text-muted-foreground tabular-nums">
            {topCountry
              ? `${topCountry.clicks.toLocaleString("en-US")} ${topCountry.clicks === 1 ? "click" : "clicks"} · ${
                  analytics.totalClicks > 0
                    ? Math.round((topCountry.clicks / analytics.totalClicks) * 100)
                    : 0
                }% share`
              : "Waiting for traffic"}
          </p>
        </div>

        <div className="bg-card p-5 sm:p-6">
          <p className="text-xs font-medium text-muted-foreground">
            Top Device
          </p>
          <p className="mt-2 font-heading text-4xl font-bold tracking-tight text-foreground">
            {topDevice ? capitalize(topDevice.device) : "—"}
          </p>
          <p className="mt-1.5 font-mono text-xs text-muted-foreground tabular-nums">
            {topDevice
              ? `${topDevice.clicks.toLocaleString("en-US")} ${topDevice.clicks === 1 ? "click" : "clicks"} · ${
                  analytics.totalClicks > 0
                    ? Math.round((topDevice.clicks / analytics.totalClicks) * 100)
                    : 0
                }% share`
              : "Waiting for traffic"}
          </p>
        </div>
      </section>

      {/* Recharts Visualizations */}
      <AnalyticsCharts
        clicksByDay={analytics.clicksByDay}
        topCountries={analytics.topCountries}
        devices={analytics.devices}
        browsers={analytics.browsers}
        totalClicks={analytics.totalClicks}
      />
    </div>
  );
}

function AnalyticsFallback() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading analytics">
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <div className="h-8 w-44 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
      <div className="grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/80 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="space-y-2 bg-card p-6">
            <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
            <div className="h-10 w-20 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <div className="h-[260px] w-full animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export default function AnalyticsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6">
        <Link
          href="/"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Shortener</span>
        </Link>
      </div>

      <Suspense fallback={<AnalyticsFallback />}>
        <AnalyticsContent params={params} />
      </Suspense>
    </main>
  );
}
