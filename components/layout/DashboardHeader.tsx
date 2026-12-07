"use client";

import Link from "next/link";
import { logout } from "@/src/lib/actions/auth";
import { resetCozyThemeShell } from "@/components/dashboard/DashboardThemeSync";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/classes", label: "Classes" },
  { href: "/calendar", label: "Calendar" },
  { href: "/dashboard/notes", label: "Notes" },
] as const;

export default function DashboardHeader() {
  const handleLogout = async () => {
    resetCozyThemeShell();
    await logout();
  };

  return (
    <header className="border-b border-border bg-surface-warm transition-colors">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-4 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 font-serif text-xl font-bold text-foreground transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:text-2xl"
          >
            <span aria-hidden="true">☕</span>
            <span>Cozy Corner</span>
          </Link>

          <form action={handleLogout} className="sm:hidden">
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Log out
            </button>
          </form>
        </div>

        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2 sm:gap-4 sm:border-t-0 sm:pt-0"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-xl px-2.5 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {item.label}
            </Link>
          ))}

          <form action={handleLogout} className="hidden sm:block">
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Log out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}