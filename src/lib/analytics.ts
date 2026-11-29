import { UAParser } from "ua-parser-js";
import type { NextRequest } from "next/server";

export type AnalyticsDeviceType = "mobile" | "tablet" | "desktop";

export interface ParsedClickAnalytics {
  country: string;
  deviceType: AnalyticsDeviceType;
  browser: string;
  os: string;
  referrer: string | null;
}

function normalizeDeviceType(rawType: string | undefined): AnalyticsDeviceType {
  if (!rawType) return "desktop";

  const normalized = rawType.toLowerCase();
  if (normalized === "tablet") return "tablet";
  if (normalized === "mobile" || normalized === "wearable") return "mobile";

  return "desktop";
}

function sanitizeLabel(value: string | undefined, fallback: string, maxLength: number): string {
  const trimmed = value?.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLength);
}

export function extractClickAnalytics(request: NextRequest): ParsedClickAnalytics {
  const rawCountry = request.headers.get("x-vercel-ip-country");
  const country = sanitizeLabel(rawCountry ?? undefined, "LOCAL", 10).toUpperCase();

  const userAgent = request.headers.get("user-agent") ?? "";
  const parsed = UAParser(userAgent);

  const deviceType = normalizeDeviceType(parsed.device.type);
  const browser = sanitizeLabel(parsed.browser.name, "Unknown", 50);
  const os = sanitizeLabel(parsed.os.name, "Unknown", 50);

  const rawReferrer = request.headers.get("referer")?.trim();
  const referrer = rawReferrer && rawReferrer.length > 0 ? rawReferrer.slice(0, 2048) : null;

  return {
    country,
    deviceType,
    browser,
    os,
    referrer,
  };
}
