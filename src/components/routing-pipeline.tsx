import { Activity, ArrowRight, DatabaseZap, Route } from "lucide-react";
import { Reveal } from "@/components/reveal";

const PIPELINE_STAGES = [
  {
    key: "cache",
    icon: DatabaseZap,
    label: "Upstash Cache-Aside",
    title: "Edge slug lookup",
    detail:
      "Every incoming slug checks Redis (`slug:<slug>`) first with a 24-hour TTL before touching Postgres.",
    code: "GET slug:<alias> → HIT",
  },
  {
    key: "redirect",
    icon: Route,
    label: "HTTP 307 Temporary",
    title: "Uncached instant hop",
    detail:
      "Redirects always issue HTTP 307 with Cache-Control: no-store so browsers never bypass click telemetry.",
    code: "307 Location: https://…",
  },
  {
    key: "telemetry",
    icon: Activity,
    label: "Next.js after() Pipeline",
    title: "Non-blocking analytics",
    detail:
      "Country, device class, browser, OS, and referrer are parsed and written to Neon Postgres after the response ships.",
    code: "after(() => db.insert(clicks))",
  },
] as const;

export function RoutingPipeline() {
  return (
    <section
      id="architecture"
      aria-labelledby="pipeline-heading"
      className="klip-cv-auto border-t border-border/75 bg-muted/25 py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2
                id="pipeline-heading"
                className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
              >
                Engineered for zero-lag redirects.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                No blocking database writes on the critical path. Every redirect
                clears the edge cache first and streams telemetry asynchronously.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-signal" aria-hidden="true" />
              <span>Redis Cache-Aside · Neon Postgres · Next.js 16</span>
            </div>
          </div>
        </Reveal>

        {/* Animated signal rail on desktop */}
        <div
          className="relative mt-10 hidden h-px w-full overflow-hidden bg-border md:block"
          aria-hidden="true"
        >
          <div className="klip-signal-beam h-full w-1/3 bg-gradient-to-r from-transparent via-signal to-transparent" />
        </div>

        <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/80 md:mt-6 md:grid-cols-3">
          {PIPELINE_STAGES.map((stage, index) => {
            const Icon = stage.icon;
            return (
              <Reveal
                key={stage.key}
                delayMs={index * 85}
                className="group relative flex flex-col justify-between bg-card p-6 transition-colors duration-200 hover:bg-accent/40 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-signal">
                      <Icon className="size-4" aria-hidden="true" />
                      <span>{stage.label}</span>
                    </span>
                    {index < PIPELINE_STAGES.length - 1 ? (
                      <ArrowRight
                        className="hidden size-3.5 text-muted-foreground/60 transition-transform duration-200 group-hover:translate-x-0.5 md:block"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>

                  <h3 className="mt-4 font-heading text-lg font-semibold tracking-tight text-foreground">
                    {stage.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {stage.detail}
                  </p>
                </div>

                <div className="mt-6 rounded-lg border border-border/75 bg-muted/50 px-3 py-2 font-mono text-xs text-foreground/90">
                  <code>{stage.code}</code>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
