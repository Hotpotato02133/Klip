import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { connection, NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { clicks, links } from "@/db/schema";
import { ANALYTICS_DAYS_WINDOW, ANALYTICS_TOP_LIMIT } from "@/lib/constants";
import { analyticsSlugParamSchema } from "@/lib/validators";

interface DailyClicksPoint {
  date: string;
  clicks: number;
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

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  await connection();

  const { slug: rawSlug } = await context.params;
  const parsedSlug = analyticsSlugParamSchema.safeParse(rawSlug);
  if (!parsedSlug.success) {
    return NextResponse.json({ error: "Link not found." }, { status: 404 });
  }

  const slug = parsedSlug.data;

  try {
    const [link] = await db
      .select()
      .from(links)
      .where(eq(links.slug, slug))
      .limit(1);

    if (!link) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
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

    const [
      totalRows,
      dailyRows,
      countryRows,
      deviceRows,
      browserRows,
    ] = await Promise.all([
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
          and(
            eq(clicks.linkId, link.id),
            gte(clicks.clickedAt, startDateUtc)
          )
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

    const totalClicks = totalRows[0]?.total ?? 0;
    const clicksByDay = buildThirtyDaySeries(dailyRows, startDateUtc);

    return NextResponse.json({
      link: {
        id: link.id,
        slug: link.slug,
        targetUrl: link.targetUrl,
        expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
        createdAt: link.createdAt.toISOString(),
      },
      totalClicks,
      clicksByDay,
      topCountries: countryRows,
      devices: deviceRows,
      browsers: browserRows,
    });
  } catch (error) {
    console.error(`[GET /api/analytics/${slug}] Failed to load analytics:`, error);
    return NextResponse.json(
      { error: "Failed to load link analytics." },
      { status: 500 }
    );
  }
}
