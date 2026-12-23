import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { signOut } from "firebase/auth";
import { useAuth } from "@/hooks/use-auth";
import { auth, isBootstrappedAdminEmail } from "@/lib/firebase";

const navLink =
  "shrink-0 whitespace-nowrap rounded-full px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:text-foreground sm:px-3 sm:text-sm";

export function SiteHeader() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isAdmin = user ? isBootstrappedAdminEmail(user.email, user.emailVerified) : false;

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut(auth);
    void navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1.5 px-3 sm:gap-2 sm:px-4">
        <Link to="/" aria-label="Zed Store home" className="shrink-0">
          <Logo />
        </Link>
        <nav className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1" aria-label="Main">
          <Link to="/" className={navLink} activeOptions={{ exact: true }}>
            Shop
          </Link>
          {isAdmin ? (
            <Link to="/admin" className={navLink}>
              Admin
            </Link>
          ) : (
            <Link to="/about" className={navLink}>
              About
            </Link>
          )}
          {!user ? (
            <Link
              to="/auth"
              className="ml-0.5 inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full bg-brand-gradient px-3 text-xs font-semibold text-on-brand transition duration-200 hover:brightness-110 sm:ml-1 sm:h-9 sm:px-4 sm:text-sm"
            >
              Login
            </Link>
          ) : null}
        </nav>
        <ThemeToggle />
        {user ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full"
            onClick={() => void handleSignOut()}
            aria-label="Sign out"
          >
            <LogOut />
          </Button>
        ) : null}
      </div>
    </header>
  );
}
