import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClockAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Link Expired — Klip",
  description: "This Klip short link has passed its expiration date.",
  robots: { index: false, follow: false },
};

export default function ExpiredPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <Card className="w-full max-w-md border-border/80 text-center">
        <CardContent className="flex flex-col items-center py-8">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <ClockAlert className="size-6" aria-hidden="true" />
          </div>

          <Badge
            variant="outline"
            className="mb-3 border-amber-500/30 font-mono text-amber-700 dark:text-amber-400"
          >
            Link Expired
          </Badge>

          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            This short link has expired
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            The creator set an expiration time for this link and it is no longer
            active. Need to share a new destination?
          </p>

          <Link
            href="/"
            className={buttonVariants({ size: "lg", className: "mt-6" })}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Create a New Short Link</span>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
