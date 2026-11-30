import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClockAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Link Expired — Klip",
  description: "This Klip short link has passed its expiration date.",
  robots: { index: false, follow: false },
};

export default function ExpiredPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-20 sm:px-6">
      <div
        className="klip-blueprint-grid pointer-events-none absolute inset-0 opacity-35 dark:opacity-25"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/40 via-transparent to-background"
        aria-hidden="true"
      />

      <div className="klip-animate-enter relative z-10 w-full max-w-md rounded-2xl border border-border/90 bg-card/95 p-8 text-center backdrop-blur-md">
        <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <ClockAlert className="size-5" aria-hidden="true" />
        </div>

        <p className="font-mono text-xs font-medium text-amber-600 dark:text-amber-400">
          ROUTE EXPIRED
        </p>

        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground">
          This short link has expired
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The creator configured an expiration timestamp for this alias and it
          is no longer active. Ready to share a fresh destination?
        </p>

        <Link
          href="/"
          className={buttonVariants({
            size: "lg",
            className:
              "mt-7 h-10 rounded-xl bg-signal px-5 text-signal-foreground hover:bg-signal/90",
          })}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Create a New Short Link</span>
        </Link>
      </div>
    </main>
  );
}
