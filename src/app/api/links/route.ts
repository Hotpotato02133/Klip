import { desc, eq, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { connection, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { clicks, links, type CachedLinkPayload } from "@/db/schema";
import {
  DEFAULT_SLUG_LENGTH,
  getSlugCacheKey,
  isReservedSlug,
  RECENT_LINKS_LIMIT,
  REDIS_SLUG_TTL_SECONDS,
} from "@/lib/constants";
import { createLinkRateLimit, getClientIp } from "@/lib/ratelimit";
import { redis } from "@/lib/redis";
import { createLinkSchema } from "@/lib/validators";

const MAX_RANDOM_SLUG_ATTEMPTS = 3;

function isUniqueViolationError(error: unknown, depth = 0): boolean {
  if (depth > 3 || typeof error !== "object" || error === null) {
    return false;
  }

  const record = error as { code?: unknown; cause?: unknown };
  if (record.code === "23505") {
    return true;
  }

  if (record.cause !== undefined) {
    return isUniqueViolationError(record.cause, depth + 1);
  }

  return false;
}

function generateRandomSlug(): string {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = nanoid(DEFAULT_SLUG_LENGTH);
    if (!isReservedSlug(candidate)) {
      return candidate;
    }
  }
  return nanoid(DEFAULT_SLUG_LENGTH + 2);
}

function getBaseUrl(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const base = configured && configured.length > 0 ? configured : request.nextUrl.origin;
  return base.replace(/\/+$/, "");
}

export async function POST(request: NextRequest) {
  let rateLimitHeaders: Record<string, string> = {};

  try {
    const clientIp = getClientIp(request);
    const rateLimitResult = await createLinkRateLimit.limit(clientIp);
    rateLimitHeaders = {
      "X-RateLimit-Limit": String(rateLimitResult.limit),
      "X-RateLimit-Remaining": String(rateLimitResult.remaining),
      "X-RateLimit-Reset": String(rateLimitResult.reset),
    };

    if (!rateLimitResult.success) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((rateLimitResult.reset - Date.now()) / 1000)
      );
      return NextResponse.json(
        {
          error: `Rate limit exceeded. Please wait ${retryAfterSeconds} seconds before creating more links.`,
        },
        {
          status: 429,
          headers: {
            ...rateLimitHeaders,
            "Retry-After": String(retryAfterSeconds),
          },
        }
      );
    }
  } catch (rateLimitError) {
    console.error("[POST /api/links] Rate limit check failed:", rateLimitError);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = createLinkSchema.safeParse(rawBody);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid request payload.",
        fieldErrors: flattened.fieldErrors,
      },
      { status: 400 }
    );
  }

  const { targetUrl, slug: customSlug, expiresAt } = parsed.data;
  const maxAttempts = customSlug ? 1 : MAX_RANDOM_SLUG_ATTEMPTS;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const slugToInsert = customSlug ?? generateRandomSlug();

    try {
      const [created] = await db
        .insert(links)
        .values({
          slug: slugToInsert,
          targetUrl,
          expiresAt,
        })
        .returning();

      const cachePayload: CachedLinkPayload = {
        id: created.id,
        targetUrl: created.targetUrl,
        expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
      };

      try {
        await redis.set(getSlugCacheKey(created.slug), cachePayload, {
          ex: REDIS_SLUG_TTL_SECONDS,
        });
      } catch (cacheError) {
        console.error("[POST /api/links] Failed to pre-warm Redis cache:", cacheError);
      }

      const shortUrl = `${getBaseUrl(request)}/${created.slug}`;

      return NextResponse.json(
        {
          id: created.id,
          slug: created.slug,
          targetUrl: created.targetUrl,
          expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
          createdAt: created.createdAt.toISOString(),
          shortUrl,
        },
        { status: 201, headers: rateLimitHeaders }
      );
    } catch (error) {
      if (isUniqueViolationError(error)) {
        if (customSlug) {
          return NextResponse.json(
            { error: "This custom slug is already taken. Please choose another one." },
            { status: 409 }
          );
        }
        continue;
      }

      console.error("[POST /api/links] Failed to create link:", error);
      return NextResponse.json(
        { error: "Failed to create short link. Please try again." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(
    { error: "Unable to generate a unique slug. Please try again." },
    { status: 500 }
  );
}

export async function GET(request: NextRequest) {
  await connection();

  try {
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
      .limit(RECENT_LINKS_LIMIT);

    const baseUrl = getBaseUrl(request);

    return NextResponse.json({
      links: rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        targetUrl: row.targetUrl,
        expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
        createdAt: row.createdAt.toISOString(),
        clickCount: row.clickCount,
        shortUrl: `${baseUrl}/${row.slug}`,
      })),
    });
  } catch (error) {
    console.error("[GET /api/links] Failed to fetch links:", error);
    return NextResponse.json(
      { error: "Failed to load links." },
      { status: 500 }
    );
  }
}
