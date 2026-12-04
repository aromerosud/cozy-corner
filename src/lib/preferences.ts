// src/lib/preferences.ts
import { eq } from "drizzle-orm";

import { getDb } from "@/src/db";
import { dashboardPreferences } from "@/src/db/schema";
import {
    DEFAULT_PREFERENCES,
    DEFAULT_VISIBLE_WIDGETS,
    PREFERENCE_THEMES,
    type PreferenceTheme,
    type UpdatePreferencesInput,
    type VisibleWidgetsMap,
} from "@/src/lib/validations/preferences";

export interface DashboardPreferencesDTO {
    id: string;
    userId: string;
    theme: PreferenceTheme;
    visibleWidgets: VisibleWidgetsMap;
    hydrationEnabled: boolean;
    hydrationInterval: number | null;
    breakDuration: number;
    timeZone: string;
}

function normalizeTheme(raw: unknown): PreferenceTheme {
    if (
        typeof raw === "string" &&
        (PREFERENCE_THEMES as readonly string[]).includes(raw)
    ) {
        return raw as PreferenceTheme;
    }
    return DEFAULT_PREFERENCES.theme;
}

function normalizeVisibleWidgets(raw: unknown): VisibleWidgetsMap {
    if (!raw || typeof raw !== "object") {
        return { ...DEFAULT_VISIBLE_WIDGETS };
    }

    const record = raw as Record<string, unknown>;
    return {
        schedule:
            typeof record.schedule === "boolean"
                ? record.schedule
                : DEFAULT_VISIBLE_WIDGETS.schedule,
        assignments:
            typeof record.assignments === "boolean"
                ? record.assignments
                : DEFAULT_VISIBLE_WIDGETS.assignments,
        notes:
            typeof record.notes === "boolean"
                ? record.notes
                : DEFAULT_VISIBLE_WIDGETS.notes,
        wellness:
            typeof record.wellness === "boolean"
                ? record.wellness
                : DEFAULT_VISIBLE_WIDGETS.wellness,
    };
}

function toDTO(
    row: typeof dashboardPreferences.$inferSelect,
): DashboardPreferencesDTO {
    return {
        id: row.id,
        userId: row.userId,
        theme: normalizeTheme(row.theme),
        visibleWidgets: normalizeVisibleWidgets(row.visibleWidgets),
        hydrationEnabled: row.hydrationEnabled,
        hydrationInterval: row.hydrationInterval ?? null,
        breakDuration: row.breakDuration,
        timeZone: row.timeZone,
    };
}

export async function getOrCreatePreferences(
    userId: string,
    fallbackTimeZone = "UTC",
): Promise<DashboardPreferencesDTO> {
    const db = getDb();

    const existing = await db
        .select()
        .from(dashboardPreferences)
        .where(eq(dashboardPreferences.userId, userId))
        .limit(1);

    if (existing[0]) {
        return toDTO(existing[0]);
    }

    const safeTimeZone =
        fallbackTimeZone && fallbackTimeZone.trim().length > 0
            ? fallbackTimeZone.trim().slice(0, 100)
            : DEFAULT_PREFERENCES.timeZone;

    const [created] = await db
        .insert(dashboardPreferences)
        .values({
            userId,
            theme: DEFAULT_PREFERENCES.theme,
            visibleWidgets: { ...DEFAULT_VISIBLE_WIDGETS },
            hydrationEnabled: DEFAULT_PREFERENCES.hydrationEnabled,
            hydrationInterval: DEFAULT_PREFERENCES.hydrationInterval,
            breakDuration: DEFAULT_PREFERENCES.breakDuration,
            timeZone: safeTimeZone,
        })
        .onConflictDoNothing({ target: dashboardPreferences.userId })
        .returning();

    if (created) {
        return toDTO(created);
    }

    const [refetched] = await db
        .select()
        .from(dashboardPreferences)
        .where(eq(dashboardPreferences.userId, userId))
        .limit(1);

    if (!refetched) {
        throw new Error("Failed to load or initialize dashboard preferences.");
    }

    return toDTO(refetched);
}

export async function updatePreferences(
    userId: string,
    input: UpdatePreferencesInput,
    existing?: DashboardPreferencesDTO,
): Promise<DashboardPreferencesDTO> {
    const current = existing ?? (await getOrCreatePreferences(userId));
    const db = getDb();

    const nextVisibleWidgets: VisibleWidgetsMap = input.visibleWidgets
        ? {
            ...current.visibleWidgets,
            ...input.visibleWidgets,
        }
        : current.visibleWidgets;

    const nextHydrationEnabled =
        input.hydrationEnabled !== undefined
            ? input.hydrationEnabled
            : current.hydrationEnabled;

    const nextHydrationInterval =
        input.hydrationInterval !== undefined
            ? input.hydrationInterval
            : current.hydrationInterval;

    if (nextHydrationEnabled && nextHydrationInterval === null) {
        throw new Error("Hydration interval is required when hydration reminders are enabled.");
    }

    const nextTheme = input.theme ?? current.theme;
    const nextBreakDuration = input.breakDuration ?? current.breakDuration;
    const nextTimeZone = input.timeZone ?? current.timeZone;

    const [updated] = await db
        .update(dashboardPreferences)
        .set({
            theme: nextTheme,
            visibleWidgets: nextVisibleWidgets,
            hydrationEnabled: nextHydrationEnabled,
            hydrationInterval: nextHydrationInterval,
            breakDuration: nextBreakDuration,
            timeZone: nextTimeZone,
        })
        .where(eq(dashboardPreferences.userId, userId))
        .returning();

    return toDTO(updated);
}