import { Ratelimit } from "@upstash/ratelimit";
import type { NextRequest } from "next/server";
import { redis } from "@/lib/redis";

export const CREATE_LINK_RATE_LIMIT_MAX = 10;
export const CREATE_LINK_RATE_LIMIT_WINDOW = "60 s";

export const createLinkRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(
    CREATE_LINK_RATE_LIMIT_MAX,
    CREATE_LINK_RATE_LIMIT_WINDOW
  ),
  analytics: true,
  prefix: "klip:ratelimit:create-link",
});

export function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "127.0.0.1";
}
