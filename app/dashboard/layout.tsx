import { Suspense } from "react";

import { auth } from "@/auth";
import DashboardHeader from "@/components/layout/DashboardHeader";
import DashboardFooter from "@/components/layout/DashboardFooter";
import { DashboardThemeSync } from "@/components/dashboard/DashboardThemeSync";
import { getOrCreatePreferences } from "@/src/lib/preferences";
import { DEFAULT_PREFERENCES } from "@/src/lib/validations/preferences";

async function DashboardThemeLoader() {
  const session = await auth();
  const userId = session?.user?.id;
  const theme = userId
    ? (await getOrCreatePreferences(userId)).theme
    : DEFAULT_PREFERENCES.theme;

  return <DashboardThemeSync key={userId ?? "guest"} initialTheme={theme} />;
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
        <DashboardThemeLoader />
      </Suspense>

      <DashboardHeader />

      <main className="flex-1">{children}</main>

      <DashboardFooter />
    </div>
  );
}
