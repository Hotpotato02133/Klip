"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Link2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/copy-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { RecentLinkItem } from "@/lib/queries";
import { cn } from "@/lib/utils";

interface ShortenFormProps {
  appOriginDisplay: string;
  onLinkCreated?: (link: RecentLinkItem) => void;
}

interface CreatedLinkResponse {
  id: string;
  slug: string;
  targetUrl: string;
  expiresAt: string | null;
  createdAt: string;
  shortUrl: string;
}

interface ApiErrorResponse {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export function ShortenForm({
  appOriginDisplay,
  onLinkCreated,
}: ShortenFormProps) {
  const [targetUrl, setTargetUrl] = React.useState("");
  const [customSlug, setCustomSlug] = React.useState("");
  const [showCustomSlug, setShowCustomSlug] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, string[] | undefined>
  >({});
  const [createdLink, setCreatedLink] =
    React.useState<CreatedLinkResponse | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const trimmedUrl = targetUrl.trim();
    if (!trimmedUrl) {
      setErrorMessage("Please enter a destination URL to shorten.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: { targetUrl: string; slug?: string } = {
        targetUrl: trimmedUrl,
      };
      const trimmedSlug = customSlug.trim();
      if (trimmedSlug.length > 0) {
        payload.slug = trimmedSlug;
      }

      const response = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const errData = data as ApiErrorResponse;
        const message =
          errData.error ?? "Unable to shorten URL. Please check your input.";
        setErrorMessage(message);
        if (errData.fieldErrors) {
          setFieldErrors(errData.fieldErrors);
        }
        toast.error(message);
        return;
      }

      const created = data as CreatedLinkResponse;
      setCreatedLink(created);
      setTargetUrl("");
      setCustomSlug("");

      onLinkCreated?.({
        ...created,
        clickCount: 0,
      });

      toast.success("Short link created", {
        description: created.shortUrl,
      });
    } catch {
      const message = "Network error while creating link. Please try again.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const urlError = fieldErrors.targetUrl?.[0];
  const slugError = fieldErrors.slug?.[0];

  return (
    <div className="space-y-4">
      <Card className="border-border/80 shadow-xs">
        <CardContent className="pt-1">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="target-url"
                className="block text-sm font-medium text-foreground"
              >
                Destination URL
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Link2
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="target-url"
                    name="targetUrl"
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    required
                    value={targetUrl}
                    onChange={(event) => {
                      setTargetUrl(event.target.value);
                      if (errorMessage) setErrorMessage(null);
                      if (urlError) {
                        setFieldErrors((prev) => ({ ...prev, targetUrl: undefined }));
                      }
                    }}
                    placeholder="https://example.com/very/long/url-to-shorten"
                    aria-invalid={Boolean(urlError)}
                    aria-describedby={urlError ? "target-url-error" : undefined}
                    className="h-10 pl-9 text-sm"
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="h-10 px-5 sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      <span>Shortening…</span>
                    </>
                  ) : (
                    <>
                      <span>Shorten URL</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </div>
              {urlError ? (
                <p id="target-url-error" className="text-xs text-destructive">
                  {urlError}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowCustomSlug((prev) => !prev)}
                aria-expanded={showCustomSlug}
                aria-controls="custom-slug-panel"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Custom slug (optional)</span>
                {showCustomSlug ? (
                  <ChevronUp className="size-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                )}
              </button>
              <span className="text-xs text-muted-foreground">
                Leave blank for an automatic 6-character slug
              </span>
            </div>

            {showCustomSlug ? (
              <div
                id="custom-slug-panel"
                className="space-y-1.5 rounded-lg border border-border/70 bg-muted/35 p-3"
              >
                <label
                  htmlFor="custom-slug"
                  className="block text-xs font-medium text-foreground"
                >
                  Custom alias
                </label>
                <div className="flex items-center overflow-hidden rounded-lg border border-input bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                  <span className="hidden shrink-0 border-r border-border bg-muted/60 px-3 py-2 font-mono text-xs text-muted-foreground sm:inline-block">
                    {appOriginDisplay}/
                  </span>
                  <Input
                    id="custom-slug"
                    name="slug"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={customSlug}
                    onChange={(event) => {
                      setCustomSlug(event.target.value);
                      if (errorMessage) setErrorMessage(null);
                      if (slugError) {
                        setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                      }
                    }}
                    placeholder="my-launch-link"
                    aria-invalid={Boolean(slugError)}
                    aria-describedby="custom-slug-hint"
                    className="h-9 border-0 bg-transparent font-mono text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
                  />
                </div>
                <p
                  id="custom-slug-hint"
                  className={cn(
                    "text-xs",
                    slugError ? "text-destructive" : "text-muted-foreground"
                  )}
                >
                  {slugError ??
                    "3–50 characters: letters, numbers, hyphens, or underscores."}
                </p>
              </div>
            ) : null}

            {errorMessage && !urlError && !slugError ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {errorMessage}
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>

      {createdLink ? (
        <Card className="border-emerald-500/30 bg-emerald-500/[0.04] dark:bg-emerald-500/[0.07]">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Your short link is ready
              </p>
              <a
                href={createdLink.shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 font-mono text-base font-semibold text-foreground underline-offset-4 hover:underline"
              >
                <span className="truncate">{createdLink.shortUrl}</span>
                <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
              </a>
              <p
                className="truncate text-xs text-muted-foreground"
                title={createdLink.targetUrl}
              >
                {createdLink.targetUrl}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <CopyButton
                value={createdLink.shortUrl}
                label="Copy link"
                variant="default"
                size="sm"
              />
              <Link
                href={`/analytics/${createdLink.slug}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <BarChart3 className="size-3.5" aria-hidden="true" />
                <span>Analytics</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
