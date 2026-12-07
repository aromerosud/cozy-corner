"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "cozy-corner:hydration-next-due-at";
const SNOOZE_MINUTES = 10;

interface HydrationReminderBannerProps {
    initialEnabled: boolean;
    initialIntervalMinutes: number | null;
}

export default function HydrationReminderBanner({
    initialEnabled,
    initialIntervalMinutes,
}: HydrationReminderBannerProps) {
    const [enabled, setEnabled] = useState(initialEnabled);
    const [intervalMinutes, setIntervalMinutes] = useState(
        initialIntervalMinutes ?? 45,
    );
    const [isDue, setIsDue] = useState(false);

    const scheduleNext = useCallback((minutesFromNow: number) => {
        const nextTime = Date.now() + minutesFromNow * 60_000;
        window.localStorage.setItem(STORAGE_KEY, String(nextTime));
        setIsDue(false);
    }, []);

    useEffect(() => {
        function onPrefsUpdated(event: Event) {
            const detail = (
                event as CustomEvent<{ enabled: boolean; intervalMinutes: number }>
            ).detail;
            setEnabled(detail.enabled);
            setIntervalMinutes(detail.intervalMinutes);

            if (!detail.enabled) {
                setIsDue(false);
                window.localStorage.removeItem(STORAGE_KEY);
            } else {
                const nextTime = Date.now() + detail.intervalMinutes * 60_000;
                window.localStorage.setItem(STORAGE_KEY, String(nextTime));
                setIsDue(false);
            }
        }

        window.addEventListener("cozy:hydration-prefs-updated", onPrefsUpdated);
        return () =>
            window.removeEventListener(
                "cozy:hydration-prefs-updated",
                onPrefsUpdated,
            );
    }, []);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        const existing = Number(window.localStorage.getItem(STORAGE_KEY));
        if (!existing || Number.isNaN(existing)) {
            window.localStorage.setItem(
                STORAGE_KEY,
                String(Date.now() + intervalMinutes * 60_000),
            );
        }

        const checkDue = () => {
            const dueAt = Number(window.localStorage.getItem(STORAGE_KEY));
            setIsDue(Boolean(dueAt && Date.now() >= dueAt));
        };

        const initialTimeout = window.setTimeout(checkDue, 0);
        const checkInterval = window.setInterval(checkDue, 2_000);
        window.addEventListener("storage", checkDue);

        return () => {
            window.clearTimeout(initialTimeout);
            window.clearInterval(checkInterval);
            window.removeEventListener("storage", checkDue);
        };
    }, [enabled, intervalMinutes]);

    async function handleAction(status: "completed" | "snoozed" | "dismissed") {
        if (status === "snoozed") {
            scheduleNext(SNOOZE_MINUTES);
        } else {
            scheduleNext(intervalMinutes);
        }

        if (status === "completed") {
            fetch("/api/v1/wellness/hydration-check-ins", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status }),
            }).catch(() => { });
        }
    }

    if (!enabled || !isDue) {
        return null;
    }

    return (
        <aside
            role="status"
            aria-live="polite"
            aria-label="Hydration reminder"
            className="fixed right-4 bottom-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-border bg-surface p-4 shadow-lg"
        >
            <p className="font-serif text-base font-semibold text-foreground">
                Time for a gentle water break
            </p>
            <p className="mt-1 text-sm text-muted">
                Take a quick sip whenever you&apos;re ready—no rush at all.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => handleAction("completed")}
                    className="rounded-xl bg-brand px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    Had a sip
                </button>
                <button
                    type="button"
                    onClick={() => handleAction("snoozed")}
                    className="rounded-xl border border-border bg-surface-warm px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    Snooze {SNOOZE_MINUTES}m
                </button>
                <button
                    type="button"
                    onClick={() => handleAction("dismissed")}
                    className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    Dismiss
                </button>
            </div>
        </aside>
    );
}