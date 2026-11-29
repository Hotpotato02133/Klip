import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Globe,
  MonitorSmartphone,
  MousePointerClick,
} from "lucide-react";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { CopyButton } from "@/components/copy-button";
import { QrModal } from "@/components/qr-modal";
import { RefreshAnalyticsButton } from "@/components/refresh-analytics-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    <div className="space-y-6">
      {/* Link Summary Header */}
      <Card className="border-border/80">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-mono text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                /{analytics.link.slug}
              </h1>
              {isExpired ? (
                <Badge variant="destructive">Expired</Badge>
              ) : (
                <Badge variant="secondary">Active</Badge>
              )}
            </div>

            <p
              className="truncate text-xs text-muted-foreground sm:text-sm"
              title={analytics.link.targetUrl}
            >
              {analytics.link.targetUrl}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3.5" aria-hidden="true" />
                Created {formatUtcDate(analytics.link.createdAt)}
              </span>
              {analytics.link.expiresAt ? (
                <span>
                  Expires {formatUtcDate(analytics.link.expiresAt)}
                </span>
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
        </CardContent>
      </Card>

      {/* 3 KPI Summary Cards */}
      <section
        aria-label="Key performance metrics"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card className="border-border/80">
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Total Clicks</span>
              <MousePointerClick
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-bold tracking-tight tabular-nums">
              {analytics.totalClicks.toLocaleString("en-US")}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            All-time tracked redirects
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Top Country</span>
              <Globe
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-bold tracking-tight">
              {topCountry ? topCountry.country : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground tabular-nums">
            {topCountry
              ? `${topCountry.clicks.toLocaleString("en-US")} ${topCountry.clicks === 1 ? "click" : "clicks"} (${
                  analytics.totalClicks > 0
                    ? Math.round((topCountry.clicks / analytics.totalClicks) * 100)
                    : 0
                }%)`
              : "Waiting for traffic"}
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Top Device</span>
              <MonitorSmartphone
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardDescription>
            <CardTitle className="text-3xl font-bold tracking-tight">
              {topDevice ? capitalize(topDevice.device) : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground tabular-nums">
            {topDevice
              ? `${topDevice.clicks.toLocaleString("en-US")} ${topDevice.clicks === 1 ? "click" : "clicks"} (${
                  analytics.totalClicks > 0
                    ? Math.round((topDevice.clicks / analytics.totalClicks) * 100)
                    : 0
                }%)`
              : "Waiting for traffic"}
          </CardContent>
        </Card>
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
      <Card className="border-border/80">
        <CardContent className="space-y-3 py-5">
          <div className="h-7 w-40 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Card key={index} className="border-border/80">
            <CardContent className="space-y-2 py-5">
              <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
              <div className="h-8 w-20 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="border-border/80">
        <CardContent className="py-5">
          <div className="h-[260px] w-full animate-pulse rounded-lg bg-muted" />
        </CardContent>
      </Card>
    </div>
  );
}

export default function AnalyticsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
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
