"use client";

import { useState } from "react";

const INTERVAL_PRESETS = [30, 45, 60, 90] as const;

interface HydrationCardProps {
    initialEnabled: boolean;
    initialInterval: number | null;
}

export default function HydrationCard({
    initialEnabled,
    initialInterval,
}: HydrationCardProps) {
    const [enabled, setEnabled] = useState(initialEnabled);
    const [intervalMinutes, setIntervalMinutes] = useState(
        initialInterval ?? 45,
    );
    const [saving, setSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    async function savePreferences(nextEnabled: boolean, nextInterval: number) {
        setSaving(true);
        setStatusMessage(null);
        try {
            const res = await fetch("/api/v1/preferences", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    hydrationEnabled: nextEnabled,
                    hydrationInterval: nextInterval,
                }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error ?? "Could not update reminder settings.");
            }
            // Notify any active reminder banner in DashboardLayout to sync immediately
            window.dispatchEvent(
                new CustomEvent("cozy:hydration-prefs-updated", {
                    detail: { enabled: nextEnabled, intervalMinutes: nextInterval },
                }),
            );
            setStatusMessage(
                nextEnabled
                    ? `Gentle hydration prompts set for every ${nextInterval} minutes.`
                    : "Hydration reminders turned off. You can re-enable them anytime.",
            );
        } catch (err) {
            setStatusMessage(
                err instanceof Error ? err.message : "Could not save settings.",
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleToggle() {
        const nextEnabled = !enabled;
        setEnabled(nextEnabled);
        await savePreferences(nextEnabled, intervalMinutes);
    }

    async function handleIntervalSelect(mins: number) {
        setIntervalMinutes(mins);
        if (enabled) {
            await savePreferences(true, mins);
        }
    }

    async function handleManualCheckIn() {
        setSaving(true);
        setStatusMessage(null);
        try {
            const res = await fetch("/api/v1/wellness/hydration-check-ins", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: "completed" }),
            });
            if (!res.ok) throw new Error("Could not record check-in.");
            setStatusMessage("Nice sip! Hydration check-in recorded.");
        } catch {
            setStatusMessage("Could not log check-in right now. Try again later.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <section
            aria-labelledby="hydration-heading"
            className="mt-8 rounded-2xl border border-border bg-surface p-6 shadow-sm transition-colors"
        >
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2
                        id="hydration-heading"
                        className="font-serif text-2xl font-semibold text-foreground"
                    >
                        Hydration Reminders
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        Optional, gentle nudges to take a sip of water while you study.
                    </p>
                </div>

                <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    disabled={saving}
                    onClick={handleToggle}
                    className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${enabled
                            ? "bg-brand text-white hover:bg-brand-hover"
                            : "border border-border bg-surface-warm text-foreground hover:bg-surface"
                        }`}
                >
                    {enabled ? "Reminders On" : "Reminders Off"}
                </button>
            </div>

            <fieldset className="mt-6 border-t border-border pt-5">
                <legend className="sr-only">Hydration reminder interval</legend>
                <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-foreground">Every:</span>
                    {INTERVAL_PRESETS.map((mins) => (
                        <button
                            key={mins}
                            type="button"
                            aria-pressed={intervalMinutes === mins}
                            disabled={saving}
                            onClick={() => handleIntervalSelect(mins)}
                            className={
                                intervalMinutes === mins
                                    ? "rounded-xl border border-brand bg-brand px-3 py-1.5 text-sm font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                    : "rounded-xl border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            }
                        >
                            {mins} min
                        </button>
                    ))}
                </div>
            </fieldset>

            <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    disabled={saving}
                    onClick={handleManualCheckIn}
                    className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    Log a water check-in
                </button>
            </div>

            {statusMessage && (
                <p role="status" className="mt-4 text-sm text-muted">
                    {statusMessage}
                </p>
            )}
        </section>
    );
}