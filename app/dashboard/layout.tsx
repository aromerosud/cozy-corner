import { Suspense } from "react";

import { auth } from "@/auth";
import DashboardHeader from "@/components/layout/DashboardHeader";
import DashboardFooter from "@/components/layout/DashboardFooter";
import { DashboardThemeSync } from "@/components/dashboard/DashboardThemeSync";
import HydrationReminderBanner from "@/features/wellness/components/HydrationReminderBanner";
import { getOrCreatePreferences } from "@/src/lib/preferences";
import { DEFAULT_PREFERENCES } from "@/src/lib/validations/preferences";

async function DashboardPreferencesLoader() {
  const session = await auth();
  const userId = session?.user?.id;
  const prefs = userId
    ? await getOrCreatePreferences(userId)
    : DEFAULT_PREFERENCES;

  return (
    <>
      <DashboardThemeSync
        key={userId ?? "guest"}
        initialTheme={prefs.theme}
      />
      {userId ? (
        <HydrationReminderBanner
          key={`hydration-${userId}`}
          initialEnabled={prefs.hydrationEnabled}
          initialIntervalMinutes={prefs.hydrationInterval}
        />
      ) : null}
    </>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      id="cozy-dashboard-shell"
      data-theme={DEFAULT_PREFERENCES.theme}
      className="flex min-h-screen flex-col bg-background text-foreground transition-colors"
    >
      <Suspense fallback={null}>
        <DashboardPreferencesLoader />
      </Suspense>

      <DashboardHeader />

      <main className="flex-1">{children}</main>

      <DashboardFooter />
    </div>
  );
}