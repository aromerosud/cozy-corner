import { Suspense } from "react";

import { auth } from "@/auth";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { DashboardThemeSync } from "@/components/dashboard/DashboardThemeSync";
import { getOrCreatePreferences } from "@/src/lib/preferences";
import { DEFAULT_PREFERENCES } from "@/src/lib/validations/preferences";

async function DashboardThemeLoader() {
  const session = await auth();
  const theme = session?.user?.id
    ? (await getOrCreatePreferences(session.user.id)).theme
    : DEFAULT_PREFERENCES.theme;

  return <DashboardThemeSync initialTheme={theme} />;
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
      className="min-h-screen bg-background text-foreground transition-colors"
    >
      <Suspense fallback={null}>
        <DashboardThemeLoader />
      </Suspense>
      <DashboardHeader />
      <main className="flex-1">{children}</main>
    </div>
  );
}