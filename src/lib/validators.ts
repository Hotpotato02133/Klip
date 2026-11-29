import { z } from "zod";
import { isReservedSlug, SLUG_REGEX } from "@/lib/constants";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

export const slugSchema = z
  .string()
  .trim()
  .regex(
    SLUG_REGEX,
    "Slug must be 3 to 50 characters and contain only letters, numbers, hyphens, or underscores."
  )
  .refine(
    (value) => !isReservedSlug(value),
    "This slug is reserved and cannot be used."
  );

const optionalSlugSchema = z.preprocess((value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  }
  return value;
}, slugSchema.optional());

const optionalExpiresAtSchema = z
  .preprocess((value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed.length === 0 ? null : trimmed;
    }
    return value;
  }, z.union([z.null(), z.string(), z.date()]))
  .transform((value, ctx): Date | null => {
    if (value === null) return null;

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      ctx.addIssue({
        code: "custom",
        message: "Expiration date must be a valid ISO date/time.",
      });
      return z.NEVER;
    }

    if (date.getTime() <= Date.now()) {
      ctx.addIssue({
        code: "custom",
        message: "Expiration date must be in the future.",
      });
      return z.NEVER;
    }

    return date;
  });

export const createLinkSchema = z.object({
  targetUrl: z
    .string({ error: "Target URL is required." })
    .trim()
    .min(1, "Target URL is required.")
    .max(2048, "Target URL is too long (maximum 2048 characters).")
    .refine(isValidHttpUrl, "Target URL must be a valid http:// or https:// URL."),
  slug: optionalSlugSchema,
  expiresAt: optionalExpiresAtSchema,
});

export const analyticsSlugParamSchema = z
  .string()
  .trim()
  .min(1, "Slug is required.")
  .max(50, "Invalid slug.");

export type CreateLinkInput = z.infer<typeof createLinkSchema>;
