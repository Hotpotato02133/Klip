import { eq } from "drizzle-orm";
import { after, connection, NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { clicks, links, type CachedLinkPayload } from "@/db/schema";
import { extractClickAnalytics } from "@/lib/analytics";
import {
  getSlugCacheKey,
  isReservedSlug,
  REDIS_SLUG_TTL_SECONDS,
} from "@/lib/constants";
import { redis } from "@/lib/redis";

function isValidCachedPayload(value: unknown): value is CachedLinkPayload {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.targetUrl === "string" &&
    (record.expiresAt === null || typeof record.expiresAt === "string")
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  await connection();

  const { slug } = await context.params;

  if (!slug || slug.length > 50 || isReservedSlug(slug)) {
    return NextResponse.redirect(new URL("/404", request.url), {
      status: 307,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const cacheKey = getSlugCacheKey(slug);
  let linkData: CachedLinkPayload | null = null;

  // Step 1: Cache-aside lookup in Upstash Redis
  try {
    const cached = await redis.get<unknown>(cacheKey);
    if (isValidCachedPayload(cached)) {
      linkData = cached;
    }
  } catch (cacheError) {
    console.error(`[GET /${slug}] Redis read failed, falling back to Postgres:`, cacheError);
  }

  // Step 2: Cache miss -> query Postgres and populate Redis
  if (!linkData) {
    try {
      const [row] = await db
        .select({
          id: links.id,
          targetUrl: links.targetUrl,
          expiresAt: links.expiresAt,
        })
        .from(links)
        .where(eq(links.slug, slug))
        .limit(1);

      if (!row) {
        return NextResponse.redirect(new URL("/404", request.url), {
          status: 307,
          headers: { "Cache-Control": "no-store" },
        });
      }

      linkData = {
        id: row.id,
        targetUrl: row.targetUrl,
        expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
      };

      try {
        await redis.set(cacheKey, linkData, { ex: REDIS_SLUG_TTL_SECONDS });
      } catch (cacheWriteError) {
        console.error(`[GET /${slug}] Failed to write Redis cache:`, cacheWriteError);
      }
    } catch (dbError) {
      console.error(`[GET /${slug}] Database lookup failed:`, dbError);
      return NextResponse.json(
        { error: "Unable to resolve short link." },
        { status: 500 }
      );
    }
  }

  // Step 3: Expiration check
  if (linkData.expiresAt) {
    const expiresAtMs = new Date(linkData.expiresAt).getTime();
    if (!Number.isNaN(expiresAtMs) && expiresAtMs <= Date.now()) {
      return NextResponse.redirect(new URL("/expired", request.url), {
        status: 307,
        headers: { "Cache-Control": "no-store" },
      });
    }
  }

  // Step 4: Non-blocking click analytics insert via Next.js after()
  const clickAnalytics = extractClickAnalytics(request);
  const linkId = linkData.id;

  after(async () => {
    try {
      await db.insert(clicks).values({
        linkId,
        country: clickAnalytics.country,
        deviceType: clickAnalytics.deviceType,
        browser: clickAnalytics.browser,
        os: clickAnalytics.os,
        referrer: clickAnalytics.referrer,
      });
    } catch (analyticsError) {
      console.error(`[GET /${slug}] Async click logging failed:`, analyticsError);
    }
  });

  // Step 5: Return 307 Temporary Redirect (never 301)
  return NextResponse.redirect(linkData.targetUrl, {
    status: 307,
    headers: { "Cache-Control": "no-store" },
  });
}
