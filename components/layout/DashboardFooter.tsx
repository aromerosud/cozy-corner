export default function DashboardFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface px-6 py-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
        <div>
          <p className="font-serif text-sm font-semibold text-foreground">
            Cozy Corner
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
