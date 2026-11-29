"use client";

import * as React from "react";
import { toast } from "sonner";
import { RecentLinksTable } from "@/components/recent-links-table";
import { ShortenForm } from "@/components/shorten-form";
import { RECENT_LINKS_LIMIT } from "@/lib/constants";
import type { RecentLinkItem } from "@/lib/queries";

interface HomeWorkspaceProps {
  initialLinks: RecentLinkItem[];
  appOriginDisplay: string;
}

export function HomeWorkspace({
  initialLinks,
  appOriginDisplay,
}: HomeWorkspaceProps) {
  const [links, setLinks] = React.useState<RecentLinkItem[]>(initialLinks);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const handleLinkCreated = React.useCallback((created: RecentLinkItem) => {
    setLinks((prev) => {
      const deduped = prev.filter((item) => item.id !== created.id);
      return [created, ...deduped].slice(0, RECENT_LINKS_LIMIT);
    });
  }, []);

  const handleRefresh = React.useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/links", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Failed to refresh links");
      }
      const data = (await response.json()) as { links?: RecentLinkItem[] };
      if (Array.isArray(data.links)) {
        setLinks(data.links);
      }
    } catch {
      toast.error("Could not refresh recent links.");
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  return (
    <div className="space-y-8">
      <ShortenForm
        appOriginDisplay={appOriginDisplay}
        onLinkCreated={handleLinkCreated}
      />
      <RecentLinksTable
        links={links}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
      />
    </div>
  );
}
