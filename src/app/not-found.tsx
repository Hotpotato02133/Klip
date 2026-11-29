import Link from "next/link";
import { ArrowLeft, Link2Off } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <Card className="w-full max-w-md border-border/80 text-center">
        <CardContent className="flex flex-col items-center py-8">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Link2Off className="size-6" aria-hidden="true" />
          </div>

          <Badge variant="outline" className="mb-3 font-mono">
            404 · Not Found
          </Badge>

          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Short link not found
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            This link doesn&apos;t exist, may have been mistyped, or was never
            created. Double-check the slug or shorten a new URL below.
          </p>

          <Link
            href="/"
            className={buttonVariants({ size: "lg", className: "mt-6" })}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Shortener</span>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
