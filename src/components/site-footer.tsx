import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-card/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <Logo />
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm" aria-label="Footer">
          <Link to="/" className="text-muted-foreground transition-colors hover:text-foreground">
            Shop
          </Link>
          <Link to="/about" className="text-muted-foreground transition-colors hover:text-foreground">
            About & contact
          </Link>
          <Link to="/about" hash="disclosure" className="text-muted-foreground transition-colors hover:text-foreground">
            Affiliate disclosure
          </Link>
        </nav>
      </div>
    </footer>
  );
}
