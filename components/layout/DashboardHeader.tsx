"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { logout } from "@/src/lib/actions/auth";
import { resetCozyThemeShell } from "@/components/dashboard/DashboardThemeSync";

export default function DashboardHeader() {
  const router = useRouter();

  const handleLogout = async () => {
    resetCozyThemeShell();
    router.refresh();
    await logout();
  };

  return (
    <header className="border-b border-border bg-surface-warm transition-colors">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          className="font-serif text-2xl font-bold text-foreground"
        >
          Cozy Corner
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-4"
        >
          <Link
            href="/dashboard"
            className="text-sm font-medium text-muted transition-colors hover:text-brand"
          >
            Dashboard
          </Link>

          <Link
            href="/academic"
            className="text-sm font-medium text-muted transition-colors hover:text-brand"
          >
            Academic
          </Link>

          <Link
            href="/calendar"
            className="text-sm font-medium text-muted transition-colors hover:text-brand"
          >
            Calendar
          </Link>

          <Link
            href="/dashboard/notes"
            className="text-sm font-medium text-muted transition-colors hover:text-brand"
          >
            Notes
          </Link>

          <form action={handleLogout}>
            <button
              type="submit"
              className="rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Log out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
