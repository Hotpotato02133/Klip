"use client";

import Link from "next/link";
import {
  BarChart3,
  ExternalLink,
  Link2,
  MousePointerClick,
  RefreshCw,
} from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { QrModal } from "@/components/qr-modal";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  return (
    <Card className="border-border/80">
      <CardHeader className="border-b">
        <CardTitle id="recent-links-heading">Recent Links</CardTitle>
        <CardDescription>
          Your 20 most recently created short links and live click counts.
        </CardDescription>
        {onRefresh ? (
          <CardAction>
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
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>

      <CardContent className="p-0">
        {links.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Link2 className="size-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No short links yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Paste a destination URL above to generate your first short link
              and start tracking real-time clicks.
            </p>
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
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Short Link</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead className="text-right">Clicks</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="pr-4 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {links.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="pl-4 font-mono text-xs font-medium">
                        <a
                          href={`/${item.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-foreground underline-offset-4 hover:underline"
                        >
                          <span>/{item.slug}</span>
                          <ExternalLink
                            className="size-3 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </a>
                      </TableCell>
                      <TableCell className="max-w-[280px] lg:max-w-[360px]">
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
                            className="size-3"
                            aria-hidden="true"
                          />
                          {item.clickCount.toLocaleString("en-US")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatUtcDate(item.createdAt)}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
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
            <ul className="divide-y divide-border md:hidden">
              {links.map((item) => (
                <li key={item.id} className="space-y-2.5 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <a
                        href={`/${item.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-foreground hover:underline"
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

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-xs text-muted-foreground">
                      {formatUtcDate(item.createdAt)}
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
      </CardContent>
    </Card>
  );
}
