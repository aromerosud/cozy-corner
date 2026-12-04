"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DashboardOverviewData } from "@/types/dashboard";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatAssignmentDueDate } from "@/features/assignments/utils/assignment-dates";
import BreakTimer from "@/features/wellness/components/BreakTimer";
import { dispatchCozyThemeChange } from "@/components/dashboard/DashboardThemeSync";
import {
    DEFAULT_PREFERENCES,
    PREFERENCE_THEMES,
    type PreferenceTheme,
    type VisibleWidgetsMap,
} from "@/src/lib/validations/preferences";
import type { DashboardPreferencesDTO } from "@/src/lib/preferences";

interface DashboardOverviewProps {
    data: DashboardOverviewData;
    initialPreferences?: DashboardPreferencesDTO;
    onStartStudySession?: () => void;

interface DashboardOverviewProps {
  data: DashboardOverviewData;
  onStartStudySession?: () => void;
}

const subscribe = () => () => { };
const getSnapshot = () => true;
const getServerSnapshot = () => false;

const THEME_LABELS: Record<PreferenceTheme, string> = {
    default: "Default — Warm Cream & Terracotta",
    sage: "Garden Sage",
    matcha: "Soft Matcha",
    espresso: "Cozy Espresso",
    rose: "Pastel Pink (Blush Rose)",
    ocean: "Ocean Blue (Coastal Mist)",
    wisteria: "Purple Wisteria (Lavender)",
    honey: "Warm Honey (Golden Oat)",
};

const WIDGET_LABELS: Record<keyof VisibleWidgetsMap, string> = {
    schedule: "Today's Schedule",
    assignments: "Assignments",
    notes: "Notes Summary",
    wellness: "Wellness Prompts & Break Timer",
};

function buildFallbackPreferences(): DashboardPreferencesDTO {
    return {
        id: "local-default",
        userId: "local-user",
        theme: DEFAULT_PREFERENCES.theme,
        visibleWidgets: { ...DEFAULT_PREFERENCES.visibleWidgets },
        hydrationEnabled: DEFAULT_PREFERENCES.hydrationEnabled,
        hydrationInterval: DEFAULT_PREFERENCES.hydrationInterval,
        breakDuration: DEFAULT_PREFERENCES.breakDuration,
        timeZone: DEFAULT_PREFERENCES.timeZone,
    };
}

export function DashboardOverview({
    data,
    initialPreferences,
    onStartStudySession,
}: DashboardOverviewProps) {
    const router = useRouter();
    const isMounted = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot,
    );

    const [savedPrefs, setSavedPrefs] = useState<DashboardPreferencesDTO>(
        () => initialPreferences ?? buildFallbackPreferences(),
    );
    const [isCustomizing, setIsCustomizing] = useState(false);

    const [draftTheme, setDraftTheme] = useState<PreferenceTheme>(
        savedPrefs.theme,
    );
    const [draftWidgets, setDraftWidgets] = useState<VisibleWidgetsMap>(() => ({
        ...savedPrefs.visibleWidgets,
    }));
    const [draftHydrationEnabled, setDraftHydrationEnabled] = useState<boolean>(
        savedPrefs.hydrationEnabled,
    );
    const [draftHydrationInterval, setDraftHydrationInterval] = useState<string>(
        savedPrefs.hydrationInterval !== null
            ? String(savedPrefs.hydrationInterval)
            : "30",
    );
    const [draftBreakDuration, setDraftBreakDuration] = useState<string>(
        String(savedPrefs.breakDuration),
    );

    const [isSavingPrefs, setIsSavingPrefs] = useState(false);
    const [prefError, setPrefError] = useState<string | null>(null);
    const [prefStatus, setPrefStatus] = useState<string | null>(null);

    const [sessionStatus, setSessionStatus] = useState<string | null>(null);
    const [dismissedIds, setDismissedIds] = useState<string[]>([]);

    useEffect(() => {
        dispatchCozyThemeChange(savedPrefs.theme);
    }, [savedPrefs.theme]);

    const syncDraftFromSaved = (prefs: DashboardPreferencesDTO) => {
        setDraftTheme(prefs.theme);
        setDraftWidgets({ ...prefs.visibleWidgets });
        setDraftHydrationEnabled(prefs.hydrationEnabled);
        setDraftHydrationInterval(
            prefs.hydrationInterval !== null ? String(prefs.hydrationInterval) : "30",
        );
        setDraftBreakDuration(String(prefs.breakDuration));
    };

    const handleToggleCustomize = () => {
        setPrefError(null);
        setPrefStatus(null);
        if (!isCustomizing) {
            syncDraftFromSaved(savedPrefs);
            dispatchCozyThemeChange(savedPrefs.theme);
        } else {
            dispatchCozyThemeChange(savedPrefs.theme);
        }
        setIsCustomizing((prev) => !prev);
    };

    const handleWidgetToggle = (key: keyof VisibleWidgetsMap) => {
        setDraftWidgets((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const handleSavePreferences = async (event: React.FormEvent) => {
        event.preventDefault();
        setPrefError(null);
        setPrefStatus(null);

        const parsedInterval =
            draftHydrationInterval.trim() === ""
                ? null
                : Number(draftHydrationInterval);
        const parsedBreak = Number(draftBreakDuration);

        if (
            parsedInterval !== null &&
            (!Number.isInteger(parsedInterval) ||
                parsedInterval < 5 ||
                parsedInterval > 360)
        ) {
            setPrefError(
                "Hydration interval must be a whole number between 5 and 360 minutes. Your previous settings were kept.",
            );
            return;
        }

        if (draftHydrationEnabled && parsedInterval === null) {
            setPrefError(
                "Please enter a hydration reminder interval (5–360 minutes) when reminders are enabled. Your previous settings were kept.",
            );
            return;
        }

        if (
            !Number.isInteger(parsedBreak) ||
            parsedBreak < 1 ||
            parsedBreak > 120
        ) {
            setPrefError(
                "Break timer duration must be a whole number between 1 and 120 minutes. Your previous settings were kept.",
            );
            return;
        }

        setIsSavingPrefs(true);
        try {
            const response = await fetch("/api/v1/preferences", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    theme: draftTheme,
                    visibleWidgets: draftWidgets,
                    hydrationEnabled: draftHydrationEnabled,
                    hydrationInterval: parsedInterval,
                    breakDuration: parsedBreak,
                }),
            });

            const payload = await response.json();

            if (!response.ok) {
                setPrefError(
                    payload?.error ??
                    "Could not save preferences. Your last valid settings were kept.",
                );
                return;
            }

            const updated = payload as DashboardPreferencesDTO;
            setSavedPrefs(updated);
            syncDraftFromSaved(updated);
            dispatchCozyThemeChange(updated.theme);
            setPrefStatus("Dashboard preferences saved.");
            router.refresh();
        } catch {
            setPrefError(
                "Network error while saving preferences. Your last valid settings were kept.",
            );
        } finally {
            setIsSavingPrefs(false);
        }
    };

    const activeWellness = data.wellnessPrompts
        .map((item) => {
            if (item.kind === "hydration") {
                return {
                    ...item,
                    enabled: savedPrefs.hydrationEnabled,
                    detail: savedPrefs.hydrationInterval
                        ? `Drink a glass of water every ${savedPrefs.hydrationInterval} minutes`
                        : item.detail,
                };
            }
            if (item.kind === "break") {
                return {
                    ...item,
                    detail: `${savedPrefs.breakDuration}-minute break timer configured`,
                };
            }
            return item;
        })
        .filter((item) => item.enabled && !dismissedIds.includes(item.id));

    const lectureNotesCount = data.notes.filter(
        (note) => note.category === "lecture",
    ).length;
    const studyNotesCount = data.notes.filter(
        (note) => note.category === "study",
    ).length;
  data,
  onStartStudySession,
}: DashboardOverviewProps) {
  const isMounted = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [sessionStatus, setSessionStatus] = useState<string | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const activeWellness = data.wellnessPrompts.filter(
    (item) => item.enabled && !dismissedIds.includes(item.id),
  );

  const classNotesCount = data.notes.filter(
    (note) => note.category === "class",
  ).length;

  const quickNotesCount = data.notes.filter(
    (note) => note.category === "quick",
  ).length;

    const showSchedule = savedPrefs.visibleWidgets.schedule;
    const showAssignments = savedPrefs.visibleWidgets.assignments;
    const showNotes = savedPrefs.visibleWidgets.notes;
    const showWellness = savedPrefs.visibleWidgets.wellness;
    const hasLeftColumn = showSchedule || showAssignments;

    return (
        <div className="min-h-screen bg-background text-foreground transition-colors">
            
            <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                {/* Top Banner & Header */}
                <section
                    aria-label="Dashboard header"
                    className="rounded-2xl border border-border bg-surface-warm p-5 sm:p-6"
                >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider text-muted">
                                Cozy Corner Dashboard
                            </p>
                            <h1 className="mt-1 font-serif text-2xl font-bold text-foreground sm:text-3xl">
                                Welcome back, {data.studentName}
                            </h1>
                            <p className="mt-1 text-sm text-muted">
                                {data.programSummary}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="rounded-xl border border-border bg-surface px-4 py-2 text-sm">
                                <span className="text-muted">Streak: </span>
                                <span className="font-semibold text-brand">
                                    {data.streakDays} {data.streakDays === 1 ? "day" : "days"}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={handleToggleCustomize}
                                aria-expanded={isCustomizing}
                                aria-controls="dashboard-customization-panel"
                                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                {isCustomizing ? "Close Customize" : "Customize Dashboard"}
                            </button>

                            <button
                                type="button"
                                onClick={handleStartSession}
                                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                Start Study Session
                            </button>
                        </div>
                    </div>

                    {isCustomizing && (
                        <form
                            id="dashboard-customization-panel"
                            onSubmit={handleSavePreferences}
                            className="mt-5 space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-sm"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                                <div>
                                    <h2 className="font-serif text-lg font-semibold text-foreground">
                                        Dashboard Preferences
                                    </h2>
                                    <p className="text-xs text-muted">
                                        Personalize appearance, visible widgets, hydration reminders, and break timer duration.
                                    </p>
                                </div>
                            </div>

                            {prefError && (
                                <div
                                    role="alert"
                                    className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-800"
                                >
                                    {prefError}
                                </div>
                            )}

                            {prefStatus && (
                                <div
                                    role="status"
                                    className="rounded-xl border border-sage/40 bg-sage/15 px-4 py-2.5 text-sm text-foreground"
                                >
                                    {prefStatus}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                {/* Appearance Theme */}
                                <div>
                                    <label
                                        htmlFor="pref-theme"
                                        className="block text-sm font-medium text-foreground"
                                    >
                                        Appearance Theme
                                    </label>
                                    <select
                                        id="pref-theme"
                                        name="theme"
                                        value={draftTheme}
                                        onChange={(e) => {
                                            const nextTheme = e.target.value as PreferenceTheme;
                                            setDraftTheme(nextTheme);
                                            dispatchCozyThemeChange(nextTheme);
                                        }}
                                        className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-brand"
                                    >
                                        {PREFERENCE_THEMES.map((themeOption) => (
                                            <option key={themeOption} value={themeOption}>
                                                {THEME_LABELS[themeOption]}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Break Timer Duration */}
                                <div>
                                    <label
                                        htmlFor="pref-break-duration"
                                        className="block text-sm font-medium text-foreground"
                                    >
                                        Break Timer Duration (minutes, 1–120)
                                    </label>
                                    <input
                                        id="pref-break-duration"
                                        name="breakDuration"
                                        type="number"
                                        min={1}
                                        max={120}
                                        value={draftBreakDuration}
                                        onChange={(e) => setDraftBreakDuration(e.target.value)}
                                        className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-brand"
                                    />
                                </div>

                                {/* Hydration Reminder Toggle & Interval */}
                                <div className="space-y-3 rounded-xl border border-border bg-surface-warm p-4">
                                    <label className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                                        <input
                                            type="checkbox"
                                            checked={draftHydrationEnabled}
                                            onChange={(e) =>
                                                setDraftHydrationEnabled(e.target.checked)
                                            }
                                            className="h-4 w-4 rounded border-border accent-brand"
                                        />
                                        Enable Hydration Reminders
                                    </label>

                                    <div>
                                        <label
                                            htmlFor="pref-hydration-interval"
                                            className="block text-xs font-medium text-muted"
                                        >
                                            Hydration Interval (minutes, 5–360)
                                        </label>
                                        <input
                                            id="pref-hydration-interval"
                                            name="hydrationInterval"
                                            type="number"
                                            min={5}
                                            max={360}
                                            value={draftHydrationInterval}
                                            onChange={(e) =>
                                                setDraftHydrationInterval(e.target.value)
                                            }
                                            className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-brand"
                                        />
                                    </div>
                                </div>

                                {/* Widget Visibility */}
                                <fieldset className="space-y-2 rounded-xl border border-border bg-surface-warm p-4">
                                    <legend className="text-sm font-medium text-foreground">
                                        Visible Dashboard Widgets
                                    </legend>
                                    {(
                                        Object.keys(WIDGET_LABELS) as Array<keyof VisibleWidgetsMap>
                                    ).map((key) => (
                                        <label
                                            key={key}
                                            className="flex items-center gap-2.5 text-sm text-foreground"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={draftWidgets[key]}
                                                onChange={() => handleWidgetToggle(key)}
                                                className="h-4 w-4 rounded border-border accent-brand"
                                            />
                                            {WIDGET_LABELS[key]}
                                        </label>
                                    ))}
                                </fieldset>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        syncDraftFromSaved(savedPrefs);
                                        dispatchCozyThemeChange(savedPrefs.theme);
                                        setPrefError(null);
                                        setPrefStatus(null);
                                    }}
                                    className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-warm"
                                >
                                    Reset to Saved
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSavingPrefs}
                                    className="rounded-xl bg-brand px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
                                >
                                    {isSavingPrefs ? "Saving..." : "Save Preferences"}
                                </button>
                            </div>
                        </form>
                    )}

                    {sessionStatus && (
                        <p
                            role="status"
                            className="mt-4 rounded-xl border border-sage/30 bg-sage/10 px-4 py-2 text-sm text-foreground"
                        >
                            {sessionStatus}
                        </p>
                    )}

                    {/* Non-blocking Wellness Prompts */}
                    {showWellness && activeWellness.length > 0 && (
                        <div
                            aria-label="Wellness prompts"
                            className="mt-4 flex flex-wrap gap-2.5"
                        >
                            {activeWellness.map((prompt) => (
                                <div
                                    key={prompt.id}
                                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-foreground"
                                >
                                    <span
                                        className="h-2 w-2 rounded-full bg-sage"
                                        aria-hidden="true"
                                    />
                                    <span className="font-medium">{prompt.label}:</span>
                                    <span className="text-muted">{prompt.detail}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleDismissPrompt(prompt.id)}
                                        aria-label={`Dismiss ${prompt.label}`}
                                        className="ml-1 rounded px-1.5 py-0.5 text-muted hover:bg-surface-warm hover:text-foreground"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Main 12-Column Grid */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Left Column: Schedule, Assignments & Break Timer */}
                    {hasLeftColumn && (
                        <div
                            className={`space-y-6 ${showNotes ? "lg:col-span-8" : "lg:col-span-12"
                                }`}
                        >
                            {showSchedule && (
                                <section
                                    aria-labelledby="schedule-heading"
                                    className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
                                >
                                    <div className="mb-4 flex items-center justify-between">
                                        <h2
                                            id="schedule-heading"
                                            className="font-serif text-xl font-semibold text-foreground"
                                        >
                                            Today&apos;s Schedule
                                        </h2>
                                        <Link
                                            href="/calendar"
                                            className="text-sm font-medium text-brand hover:underline"
                                        >
                                            Full calendar
                                        </Link>
                                    </div>

                                    {data.schedule.length === 0 ? (
                                        <EmptyState
                                            title="No classes scheduled today"
                                            description="Add your classes or study blocks so your next session is always easy to spot."
                                            actionLabel="Add Class"
                                            actionHref="/academic"
                                        />
                                    ) : (
                                        <ul className="space-y-3">
                                            {data.schedule.map((slot) => (
                                                <li
                                                    key={slot.id}
                                                    className={`flex flex-col justify-between gap-2 rounded-xl border p-4 sm:flex-row sm:items-center ${slot.isNext
                                                            ? "border-brand/50 bg-surface-warm"
                                                            : "border-border bg-surface"
                                                        }`}
                                                >
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            {slot.isNext && (
                                                                <span className="rounded-full bg-sage/15 px-2.5 py-0.5 text-xs font-medium text-foreground">
                                                                    Up Next
                                                                </span>
                                                            )}
                                                            <span className="text-xs font-medium text-muted">
                                                                {slot.courseCode}
                                                            </span>
                                                        </div>
                                                        <p className="mt-1 font-medium text-foreground">
                                                            {slot.title}
                                                        </p>
                                                    </div>
                                                    <div className="text-left text-xs text-muted sm:text-right">
                                                        <p className="font-medium text-foreground">
                                                            {slot.timeLabel}
                                                        </p>
                                                        <p>{slot.locationOrMode}</p>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </section>
                            )}

                            {showAssignments && (
                                <section
                                    aria-labelledby="assignments-heading"
                                    className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
                                >
                                    <div className="mb-4 flex items-center justify-between">
                                        <h2
                                            id="assignments-heading"
                                            className="font-serif text-xl font-semibold text-foreground"
                                        >
                                            Assignments
                                        </h2>
                                        <Link
                                            href="/dashboard/assignments"
                                            className="text-sm font-medium text-brand hover:underline"
                                        >
                                            View all
                                        </Link>
                                    </div>

                                    {data.assignments.length === 0 ? (
                                        <EmptyState
                                            title="No assignments"
                                            description="You are all caught up—or add your next assignment to track due dates and status."
                                            actionLabel="Add Assignment"
                                            actionHref="/dashboard/assignments"
                                        />
                                    ) : (
                                        <div className="overflow-x-auto rounded-xl border border-border">
                                            <table className="w-full border-collapse text-left text-sm">
                                                <thead className="bg-surface-warm text-xs uppercase text-muted">
                                                    <tr>
                                                        <th className="px-4 py-3 font-medium">Assignment</th>
                                                        <th className="px-4 py-3 font-medium">Course</th>
                                                        <th className="px-4 py-3 font-medium">Due Date</th>
                                                        <th className="px-4 py-3 font-medium">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-border">
                                                    {data.assignments.map((item) => (
                                                        <tr key={item.id} className="bg-surface">
                                                            <td className="px-4 py-3 font-medium text-foreground">
                                                                {item.title}
                                                            </td>
                                                            <td className="px-4 py-3 text-muted">
                                                                {item.courseCode}
                                                            </td>
                                                            <td className="px-4 py-3 text-muted">
                                                                {item.dueDate ? (
                                                                    <time dateTime={item.dueDate}>
                                                                        {isMounted
                                                                            ? formatAssignmentDueDate(item.dueDate)
                                                                            : "Loading deadline..."}
                                                                    </time>
                                                                ) : (
                                                                    "No due date"
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span
                                                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${item.status === "completed"
                                                                            ? "bg-sage/15 text-foreground"
                                                                            : "bg-brand/15 text-brand-hover"
                                                                        }`}
                                                                >
                                                                    {item.status === "completed"
                                                                        ? "✓ Completed"
                                                                        : "✕ Pending"}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </section>
                            )}

                            {showWellness && (
                                <BreakTimer
                                    key={savedPrefs.breakDuration}
                                    initialMinutes={savedPrefs.breakDuration}
                                />
                            )}
                        </div>
                    )}

                    {/* Right Column: Note Summaries */}
                    {showNotes && (
                        <aside
                            aria-labelledby="notes-heading"
                            className={`space-y-6 ${hasLeftColumn ? "lg:col-span-4" : "lg:col-span-12"
                                }`}
                        >
                            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
                                <div className="mb-3 flex items-center justify-between">
                                    <h2
                                        id="notes-heading"
                                        className="font-serif text-xl font-semibold text-foreground"
                                    >
                                        Notes Summary
                                    </h2>
                                    <Link
                                        href="/notes"
                                        className="text-sm font-medium text-brand hover:underline"
                                    >
                                        All notes
                                    </Link>
                                </div>

                                <div className="mb-4 grid grid-cols-2 gap-3 text-center">
                                    <div className="rounded-xl border border-border bg-surface-warm p-3">
                                        <p className="text-lg font-bold text-foreground">
                                            {lectureNotesCount}
                                        </p>
                                        <p className="text-xs text-muted">Lecture Notes</p>
                                    </div>
                                    <div className="rounded-xl border border-border bg-surface-warm p-3">
                                        <p className="text-lg font-bold text-foreground">
                                            {studyNotesCount}
                                        </p>
                                        <p className="text-xs text-muted">Study Notes</p>
                                    </div>
                                </div>

                                {data.notes.length === 0 ? (
                                    <EmptyState
                                        title="No notes yet"
                                        description="Capture lecture takeaways or study summaries so they are ready when you review."
                                        actionLabel="Create Note"
                                        actionHref="/notes"
                                    />
                                ) : (
                                    <ul className="space-y-3">
                                        {data.notes.map((note) => (
                                            <li
                                                key={note.id}
                                                className="rounded-xl border border-border bg-background p-3.5"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="rounded-full bg-surface-warm px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted">
                                                        {note.category}
                                                    </span>
                                                    <span className="text-[11px] text-muted">
                                                        {note.updatedAtLabel}
                                                    </span>
                                                </div>
                                                <p className="mt-1.5 text-sm font-semibold text-foreground">
                                                    {note.title}
                                                </p>
                                                <p className="mt-1 line-clamp-2 text-xs text-muted">
                                                    {note.excerpt}
                                                </p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        </aside>
                    )}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Note Summaries */}
          <aside
            aria-labelledby="notes-heading"
            className="space-y-6 lg:col-span-4"
          >
            <section className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="notes-heading"
                  className="font-serif text-xl font-semibold text-[#2C2420]"
                >
                  Notes Summary
                </h2>
                <Link
                  href="/dashboard/notes"
                  className="text-sm font-medium text-[#A36B49] hover:underline"
                >
                  All notes
                </Link>
              </div>

              <div className="mb-4 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl border border-[#E8E2D5] bg-[#F7F4EC] p-3">
                  <p className="text-lg font-bold text-[#2C2420]">
                    {classNotesCount}
                  </p>
                  <p className="text-xs text-[#6B5E55]">Lecture Notes</p>
                </div>
                <div className="rounded-xl border border-[#E8E2D5] bg-[#F7F4EC] p-3">
                  <p className="text-lg font-bold text-[#2C2420]">
                    {quickNotesCount}
                  </p>
                  <p className="text-xs text-[#6B5E55]">Study Notes</p>
                </div>
              </div>

              {data.notes.length === 0 ? (
                <EmptyState
                  title="No notes yet"
                  description="Capture class notes and independent ideas so they are ready when you review."
                  actionLabel="Create Note"
                  actionHref="/dashboard/notes"
                />
              ) : (
                <ul className="space-y-3">
                  {data.notes.slice(0, 5).map((note) => (
                    <li
                      key={note.id}
                      className="rounded-xl border border-[#E8E2D5] bg-[#FDFBF7] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#F7F4EC] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#6B5E55]">
                          {note.category === "class"
                            ? "Class note"
                            : "Quick note"}
                        </span>
                        <time
                          dateTime={note.updatedAt}
                          className="text-[11px] text-[#6B5E55]"
                        >
                          {isMounted
                            ? new Date(note.updatedAt).toLocaleDateString(
                                undefined,
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                },
                              )
                            : "Loading date..."}
                        </time>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-[#2C2420]">
                        {note.title}
                      </p>
                      {note.className && (
                        <p className="mt-1 text-xs text-[#6B5E55]">
                          {note.className}
                        </p>
                      )}
                      <p className="mt-1 line-clamp-2 text-xs text-[#6B5E55]">
                        {note.excerpt}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
    );
}
