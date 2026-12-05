"use client";

import React from "react";
import Link from "next/link";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  const buttonClasses =
    "mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#704932] focus-visible:ring-offset-2";

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-warm)] px-4 py-7 text-center">
      <p className="text-sm font-semibold text-[var(--foreground)]">{title}</p>

      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>

      {actionHref ? (
        <Link href={actionHref} className={buttonClasses}>
          {actionLabel}
        </Link>
      ) : onAction ? (
        <button type="button" onClick={onAction} className={buttonClasses}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
