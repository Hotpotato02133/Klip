"use client";

import * as React from "react";
import Link from "next/link";
import {
  BarChart3,
  Clock,
  ExternalLink,
  Link2,
  MousePointerClick,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { QrModal } from "@/components/qr-modal";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { RecentLinkItem } from "@/lib/queries";
import { cn } from "@/lib/utils";

interface RecentLinksTableProps {
  links: RecentLinkItem[];
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatUtcDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

function formatHostPath(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    return `${parsed.host}${path}${parsed.search}`;
  } catch {
    return rawUrl;
  }
}

export function RecentLinksTable({
  links,
  isRefreshing = false,
  onRefresh,
}: RecentLinksTableProps) {
  const [searchQuery, setSearchQuery] = React.useState("");

  const filteredLinks = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return links;
    return links.filter(
      (item) =>
        item.slug.toLowerCase().includes(q) ||
        item.targetUrl.toLowerCase().includes(q)
    );
  }, [links, searchQuery]);

  const totalVisibleClicks = React.useMemo(
    () => filteredLinks.reduce((sum, item) => sum + item.clickCount, 0),
    [filteredLinks]
  );

  return (
    <section
      id="recent-links"
      aria-labelledby="recent-links-heading"
      className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="recent-links-heading"
            className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Recent Links
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            The 20 latest routes with real-time click counters, QR exports, and
            analytics drill-downs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-3 rounded-lg border border-border/80 bg-card px-3 py-1.5 font-mono text-xs tabular-nums">
            <span className="text-muted-foreground">
              <strong className="font-semibold text-foreground">
                {filteredLinks.length}
              </strong>{" "}
              {filteredLinks.length === 1 ? "route" : "routes"}
            </span>
            <span className="text-border">|</span>
            <span className="text-muted-foreground">
              <strong className="font-semibold text-signal">
                {totalVisibleClicks.toLocaleString("en-US")}
              </strong>{" "}
              {totalVisibleClicks === 1 ? "click" : "clicks"}
            </span>
          </div>

          {onRefresh ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh recent links"
            >
              <RefreshCw
                className={cn("size-3.5", isRefreshing && "animate-spin")}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>
          ) : null}
        </div>
      </div>

      <div
        data-ui
        className="overflow-hidden rounded-2xl border border-border/85 bg-card"
      >
        {/* Filter Toolbar */}
        {links.length > 0 ? (
          <div className="flex items-center gap-2 border-b border-border/75 bg-muted/25 px-4 py-3">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Filter by slug or destination…"
                aria-label="Filter recent links"
                className="h-8 rounded-lg bg-background pl-8 pr-7 text-xs"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear filter"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {links.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-border bg-muted/60 text-muted-foreground">
              <Link2 className="size-5" aria-hidden="true" />
            </div>
            <p className="font-heading text-base font-semibold text-foreground">
              No short links yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Paste a destination URL in the command box above to generate your
              first edge-cached link.
            </p>
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No links match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-2 text-xs font-medium text-signal hover:underline"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div
              role="region"
              tabIndex={0}
              aria-labelledby="recent-links-heading"
              className="hidden md:block"
            >
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/75 hover:bg-transparent">
                    <TableHead className="pl-5 text-xs font-medium text-muted-foreground">
                      Short Link
                    </TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">
                      Destination
                    </TableHead>
                    <TableHead className="text-right text-xs font-medium text-muted-foreground">
                      Clicks
                    </TableHead>
                    <TableHead className="text-xs font-medium text-muted-foreground">
                      Created
                    </TableHead>
                    <TableHead className="pr-5 text-right text-xs font-medium text-muted-foreground">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLinks.map((item) => (
                    <TableRow
                      key={item.id}
                      className="group border-b border-border/60 transition-colors hover:bg-muted/35"
                    >
                      <TableCell className="py-3.5 pl-5 font-mono text-xs font-medium">
                        <div className="flex items-center gap-2">
                          <a
                            href={`/${item.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-foreground transition-colors hover:text-signal"
                          >
                            <span>/{item.slug}</span>
                            <ExternalLink
                              className="size-3 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </a>
                          {item.expiresAt ? (
                            <span
                              title={`Expires ${formatUtcDate(item.expiresAt)}`}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground"
                            >
                              <Clock className="size-2.5" aria-hidden="true" />
                              {formatUtcDate(item.expiresAt)}
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[300px] lg:max-w-[400px]">
                        <span
                          className="block truncate text-xs text-muted-foreground"
                          title={item.targetUrl}
                        >
                          {formatHostPath(item.targetUrl)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="secondary"
                          className="font-mono tabular-nums"
                        >
                          <MousePointerClick
                            className="size-3 text-signal"
                            aria-hidden="true"
                          />
                          {item.clickCount.toLocaleString("en-US")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatUtcDate(item.createdAt)}
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <CopyButton
                            value={item.shortUrl}
                            ariaLabel={`Copy ${item.shortUrl}`}
                            variant="ghost"
                            size="icon-sm"
                            showText={false}
                          />
                          <QrModal
                            shortUrl={item.shortUrl}
                            slug={item.slug}
                            variant="ghost"
                            size="icon-sm"
                            showText={false}
                          />
                          <Link
                            href={`/analytics/${item.slug}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "xs",
                            })}
                          >
                            <BarChart3 className="size-3" aria-hidden="true" />
                            <span>Analytics</span>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Stacked Cards */}
            <ul className="divide-y divide-border/75 md:hidden">
              {filteredLinks.map((item) => (
                <li key={item.id} className="space-y-2.5 px-4 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <a
                        href={`/${item.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-foreground hover:text-signal"
                      >
                        <span className="truncate">/{item.slug}</span>
                        <ExternalLink
                          className="size-3 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </a>
                      <p
                        className="truncate text-xs text-muted-foreground"
                        title={item.targetUrl}
                      >
                        {formatHostPath(item.targetUrl)}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="shrink-0 font-mono tabular-nums"
                    >
                      {item.clickCount.toLocaleString("en-US")} clicks
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-xs text-muted-foreground">
                      {formatUtcDate(item.createdAt)}
                      {item.expiresAt
                        ? ` · exp ${formatUtcDate(item.expiresAt)}`
                        : ""}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <CopyButton
                        value={item.shortUrl}
                        label="Copy"
                        variant="outline"
                        size="xs"
                      />
                      <QrModal
                        shortUrl={item.shortUrl}
                        slug={item.slug}
                        variant="outline"
                        size="xs"
                        label="QR"
                      />
                      <Link
                        href={`/analytics/${item.slug}`}
                        className={buttonVariants({
                          variant: "secondary",
                          size: "xs",
                        })}
                      >
                        <BarChart3 className="size-3" aria-hidden="true" />
                        <span>Analytics</span>
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
