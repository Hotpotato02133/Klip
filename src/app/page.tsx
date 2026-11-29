import Link from "next/link";
import { KlipLogo } from "@/components/klip-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Klip Home">
            <KlipLogo />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 sm:px-6">
        <div className="flex max-w-xl flex-col items-center text-center">
          <Badge variant="secondary" className="mb-4">
            Phase 1 Ready
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Short links, instant redirects, real-time analytics.
          </h1>
          <p className="mt-3 text-muted-foreground">
            Klip&apos;s foundation is configured with Next.js App Router,
            Tailwind CSS, shadcn/ui, Light/Dark theming, Neon Postgres, and
            Upstash Redis.
          </p>

          <Card className="mt-8 w-full text-left">
            <CardHeader>
              <CardTitle className="text-base">Environment Status</CardTitle>
              <CardDescription>
                Toggle the theme button in the header to verify Light/Dark mode
                and adaptive Klip logo switching.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm text-muted-foreground">
              <div className="flex items-center justify-between">
                <span>Theme Engine</span>
                <Badge variant="outline">next-themes (class)</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Database Client</span>
                <Badge variant="outline">Neon + Drizzle ORM</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>Cache &amp; Rate Limit</span>
                <Badge variant="outline">Upstash Redis</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
