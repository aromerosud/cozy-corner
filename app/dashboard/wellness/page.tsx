import type { Metadata } from "next";
import { Suspense } from "react";
import { auth } from "@/auth";
import BreakTimer from "@/features/wellness/components/BreakTimer";
import HydrationCard from "@/features/wellness/components/HydrationCard";
import { getOrCreatePreferences } from "@/src/lib/preferences";
import { DEFAULT_PREFERENCES } from "@/src/lib/validations/preferences";

export const metadata: Metadata = {
  title: "Wellness",
  description: "Optional wellness tools for a calm study routine.",
};

async function WellnessTools() {
  const session = await auth();
  const userId = session?.user?.id;
  const prefs = userId
    ? await getOrCreatePreferences(userId)
    : DEFAULT_PREFERENCES;

  return (
    <>
      <BreakTimer initialMinutes={prefs.breakDuration} />
      <HydrationCard
        initialEnabled={prefs.hydrationEnabled}
        initialInterval={prefs.hydrationInterval}
      />
    </>
  );
}

export default function WellnessPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 bg-[#FDFBF7] px-6 py-10">
      <h1 className="font-serif text-3xl font-semibold text-[#2C2420]">
        Wellness Check
      </h1>
      <p className="mt-2 mb-8 text-[#6B5E55]">
        Small, optional habits that make studying a little kinder.
      </p>

      <Suspense fallback={null}>
        <WellnessTools />
      </Suspense>
    </main>
  );
}