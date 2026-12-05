import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { auth } from "@/auth";
import { CalendarWorkspace } from "@/features/calendar/components/CalendarWorkspace";
import { getCalendarData } from "@/features/calendar/services/calendar-service";

export const metadata: Metadata = {
  title: "Calendar",
  description:
    "View your Cozy Corner class schedule and assignment deadlines across Day, Week, Month, and Year views.",
};

async function CalendarContent() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const calendarData = await getCalendarData(session.user.id);

  return <CalendarWorkspace data={calendarData} />;
}

function CalendarLoading() {
  return (
    <div role="status" className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-border bg-surface-warm p-6">
          <h1 className="font-serif text-2xl font-bold text-foreground">
            Calendar
          </h1>
          <p className="mt-2 text-sm text-muted">
            Loading your class schedule and assignment deadlines...
          </p>
        </section>

        <div
          aria-hidden="true"
          className="h-96 rounded-2xl border border-border bg-surface motion-safe:animate-pulse"
        />
      </div>
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<CalendarLoading />}>
      <CalendarContent />
    </Suspense>
  );
}
