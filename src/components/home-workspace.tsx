"use client";

import * as React from "react";
import { ShieldCheck, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { RecentLinksTable } from "@/components/recent-links-table";
import { ShortenForm } from "@/components/shorten-form";
import { ThreeHeroScene } from "@/components/three-hero-scene";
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
  const [pulseTrigger, setPulseTrigger] = React.useState(0);

  const handleLinkCreated = React.useCallback((created: RecentLinkItem) => {
    setLinks((prev) => {
      const deduped = prev.filter((item) => item.id !== created.id);
      return [created, ...deduped].slice(0, RECENT_LINKS_LIMIT);
    });
    // Fire a live 3D signal shockwave across the Three.js routing arcs
    setPulseTrigger((count) => count + 1);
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
    <>
      {/* Full-bleed Three.js Kinetic Hero Stage */}
      <section className="relative overflow-hidden border-b border-border/75">
        <ThreeHeroScene pulseTrigger={pulseTrigger} />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-14 pb-20 sm:px-6 sm:pt-20 sm:pb-24 lg:px-8 lg:pt-24 lg:pb-28">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Editorial Left Column */}
            <div className="klip-animate-enter space-y-6 lg:col-span-6 lg:pt-2">
              <h1 className="font-heading text-4xl font-bold tracking-[-0.035em] text-foreground leading-[1.04] sm:text-5xl lg:text-[3.5rem]">
                Instant short links.
                <br />
                Live click telemetry.
              </h1>

              <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                Route custom slugs through Upstash Redis with non-blocking
                country, device, and browser analytics persisted to Neon
                Postgres.
              </p>

              {/* Real infrastructure specs strip */}
              <dl className="grid grid-cols-3 gap-3 border-t border-border/80 pt-6 sm:max-w-md">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Zap className="size-3.5 text-signal" aria-hidden="true" />
                    <span>Redirect</span>
                  </dt>
                  <dd className="mt-1 font-heading text-lg font-semibold text-foreground tabular-nums">
                    HTTP 307
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Sparkles
                      className="size-3.5 text-signal-secondary"
                      aria-hidden="true"
                    />
                    <span>Cache TTL</span>
                  </dt>
                  <dd className="mt-1 font-heading text-lg font-semibold text-foreground tabular-nums">
                    24 hours
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldCheck
                      className="size-3.5 text-signal"
                      aria-hidden="true"
                    />
                    <span>Protection</span>
                  </dt>
                  <dd className="mt-1 font-heading text-lg font-semibold text-foreground tabular-nums">
                    Rate-limited
                  </dd>
                </div>
              </dl>
            </div>

            {/* Live Shortener Command Console Right Column */}
            <div
              className="klip-animate-enter lg:col-span-6"
              style={{ animationDelay: "90ms" }}
            >
              <ShortenForm
                appOriginDisplay={appOriginDisplay}
                onLinkCreated={handleLinkCreated}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Recent Links Workspace */}
      <RecentLinksTable
        links={links}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
      />
    </>
  );
}
