import Link from "next/link";
import { KlipLogo } from "@/components/klip-logo";
import { ThemeToggle } from "@/components/theme-toggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/75 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            aria-label="Klip Home"
            className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <KlipLogo />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            <Link
              href="/#shortener"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Shortener
            </Link>
            <Link
              href="/#recent-links"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Recent Links
            </Link>
            <Link
              href="/#architecture"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              How It Routes
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs text-muted-foreground sm:inline-flex">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="klip-beacon-ring absolute inline-flex h-full w-full rounded-full bg-signal opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-signal" />
            </span>
            <span className="font-mono text-[11px] font-medium text-foreground">
              307 Edge Active
            </span>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
