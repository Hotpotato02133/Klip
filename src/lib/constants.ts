export const RESERVED_SLUGS = [
  "api",
  "analytics",
  "dashboard",
  "expired",
  "404",
  "login",
  "admin",
  "_next",
  "favicon.ico",
] as const;

const RESERVED_SLUG_SET = new Set<string>(
  RESERVED_SLUGS.map((slug) => slug.toLowerCase())
);

export const SLUG_REGEX = /^[a-zA-Z0-9_-]{3,50}$/;
export const DEFAULT_SLUG_LENGTH = 6;

export const REDIS_SLUG_PREFIX = "slug:";
export const REDIS_SLUG_TTL_SECONDS = 86_400; // 24 hours

export const RECENT_LINKS_LIMIT = 20;
export const ANALYTICS_DAYS_WINDOW = 30;
export const ANALYTICS_TOP_LIMIT = 10;

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUG_SET.has(slug.trim().toLowerCase());
}

export function getSlugCacheKey(slug: string): string {
  return `${REDIS_SLUG_PREFIX}${slug}`;
}
