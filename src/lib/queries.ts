import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { clicks, links } from "@/db/schema";
import {
  ANALYTICS_DAYS_WINDOW,
  ANALYTICS_TOP_LIMIT,
  RECENT_LINKS_LIMIT,
} from "@/lib/constants";

export interface RecentLinkItem {
  id: string;
  slug: string;
  targetUrl: string;
  expiresAt: string | null;
  createdAt: string;
  clickCount: number;
  shortUrl: string;
}

export interface DailyClicksPoint {
  date: string;
  clicks: number;
}

export interface CountryClicksItem {
  country: string;
  clicks: number;
}

export interface DeviceClicksItem {
  device: string;
  clicks: number;
}

export interface BrowserClicksItem {
  browser: string;
  clicks: number;
}

export interface LinkAnalyticsData {
  link: {
    id: string;
    slug: string;
    targetUrl: string;
    expiresAt: string | null;
    createdAt: string;
    shortUrl: string;
    isExpired: boolean;
  };
  totalClicks: number;
  clicksByDay: DailyClicksPoint[];
  topCountries: CountryClicksItem[];
  devices: DeviceClicksItem[];
  browsers: BrowserClicksItem[];
}

export function getConfiguredAppUrl(fallback = "http://localhost:3000"): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl && vercelUrl.length > 0) {
    const normalized = vercelUrl.startsWith("http")
      ? vercelUrl
      : `https://${vercelUrl}`;
    return normalized.replace(/\/+$/, "");
  }

  return fallback.replace(/\/+$/, "");
}

export async function getRecentLinks(
  baseUrl?: string,
  limit = RECENT_LINKS_LIMIT
): Promise<RecentLinkItem[]> {
  const resolvedBaseUrl = (baseUrl ?? getConfiguredAppUrl()).replace(/\/+$/, "");

  const rows = await db
    .select({
      id: links.id,
      slug: links.slug,
      targetUrl: links.targetUrl,
      expiresAt: links.expiresAt,
      createdAt: links.createdAt,
      clickCount: sql<number>`cast(count(${clicks.id}) as int)`,
    })
    .from(links)
    .leftJoin(clicks, eq(clicks.linkId, links.id))
    .groupBy(links.id)
    .orderBy(desc(links.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    targetUrl: row.targetUrl,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    clickCount: row.clickCount,
    shortUrl: `${resolvedBaseUrl}/${row.slug}`,
  }));
}

function buildThirtyDaySeries(
  rows: ReadonlyArray<{ date: string; clicks: number }>,
  startDateUtc: Date
): DailyClicksPoint[] {
  const countsByDate = new Map<string, number>();
  for (const row of rows) {
    countsByDate.set(row.date, row.clicks);
  }

  const series: DailyClicksPoint[] = [];
  for (let offset = 0; offset < ANALYTICS_DAYS_WINDOW; offset++) {
    const day = new Date(startDateUtc.getTime() + offset * 86_400_000);
    const isoDate = day.toISOString().slice(0, 10);
    series.push({
      date: isoDate,
      clicks: countsByDate.get(isoDate) ?? 0,
    });
  }

  return series;
}

export async function getLinkAnalytics(
  slug: string,
  baseUrl?: string
): Promise<LinkAnalyticsData | null> {
  const [link] = await db
    .select()
    .from(links)
    .where(eq(links.slug, slug))
    .limit(1);

  if (!link) {
    return null;
  }

  const now = new Date();
  const startDateUtc = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - (ANALYTICS_DAYS_WINDOW - 1)
    )
  );

  const dayExpr = sql<string>`to_char(${clicks.clickedAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`;
  const clickCountExpr = sql<number>`cast(count(${clicks.id}) as int)`;

  const [totalRows, dailyRows, countryRows, deviceRows, browserRows] =
    await Promise.all([
      db
        .select({ total: clickCountExpr })
        .from(clicks)
        .where(eq(clicks.linkId, link.id)),
      db
        .select({
          date: dayExpr,
          clicks: clickCountExpr,
        })
        .from(clicks)
        .where(
          and(eq(clicks.linkId, link.id), gte(clicks.clickedAt, startDateUtc))
        )
        .groupBy(dayExpr)
        .orderBy(asc(dayExpr)),
      db
        .select({
          country: clicks.country,
          clicks: clickCountExpr,
        })
        .from(clicks)
        .where(eq(clicks.linkId, link.id))
        .groupBy(clicks.country)
        .orderBy(desc(clickCountExpr))
        .limit(ANALYTICS_TOP_LIMIT),
      db
        .select({
          device: clicks.deviceType,
          clicks: clickCountExpr,
        })
        .from(clicks)
        .where(eq(clicks.linkId, link.id))
        .groupBy(clicks.deviceType)
        .orderBy(desc(clickCountExpr)),
      db
        .select({
          browser: clicks.browser,
          clicks: clickCountExpr,
        })
        .from(clicks)
        .where(eq(clicks.linkId, link.id))
        .groupBy(clicks.browser)
        .orderBy(desc(clickCountExpr))
        .limit(ANALYTICS_TOP_LIMIT),
    ]);

  const resolvedBaseUrl = (baseUrl ?? getConfiguredAppUrl()).replace(/\/+$/, "");

  return {
    link: {
      id: link.id,
      slug: link.slug,
      targetUrl: link.targetUrl,
      expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
      createdAt: link.createdAt.toISOString(),
      shortUrl: `${resolvedBaseUrl}/${link.slug}`,
      isExpired:
        link.expiresAt !== null && link.expiresAt.getTime() <= now.getTime(),
    },
    totalClicks: totalRows[0]?.total ?? 0,
    clicksByDay: buildThirtyDaySeries(dailyRows, startDateUtc),
    topCountries: countryRows,
    devices: deviceRows,
    browsers: browserRows,
  };
}
