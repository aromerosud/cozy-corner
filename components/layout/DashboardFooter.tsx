export default function DashboardFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface px-4 py-6 transition-colors sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:gap-4 sm:text-left">
        <div className="space-y-0.5">
          <p className="inline-flex items-center justify-center gap-1.5 font-serif text-sm font-semibold text-foreground sm:justify-start">
            <span aria-hidden="true">☕</span>
            <span>Cozy Corner</span>
          </p>
          <p className="text-xs text-muted">
            A little space to organize your student life.
          </p>
        </div>

        <p className="text-xs text-muted">
          © 2026 Cozy Corner. Made for students.
        </p>
      </div>
    </footer>
  );
}