// src/lib/validations/preferences.ts
import { z } from "zod";

export const PREFERENCE_THEMES = [
    "default",
    "sage",
    "matcha",
    "espresso",
    "rose",
    "ocean",
    "wisteria",
    "honey",
] as const;
export type PreferenceTheme = (typeof PREFERENCE_THEMES)[number];

export const WIDGET_KEYS = [
    "schedule",
    "assignments",
    "notes",
    "wellness",
] as const;
export type WidgetKey = (typeof WIDGET_KEYS)[number];

export type VisibleWidgetsMap = Record<WidgetKey, boolean>;

export const DEFAULT_VISIBLE_WIDGETS: VisibleWidgetsMap = {
    schedule: true,
    assignments: true,
    notes: true,
    wellness: true,
};

export const DEFAULT_PREFERENCES = {
    theme: "default" as PreferenceTheme,
    visibleWidgets: { ...DEFAULT_VISIBLE_WIDGETS },
    hydrationEnabled: false,
    hydrationInterval: 60 as number | null,
    breakDuration: 5,
    timeZone: "UTC",
};

const visibleWidgetsSchema = z
    .object({
        schedule: z.boolean(),
        assignments: z.boolean(),
        notes: z.boolean(),
        wellness: z.boolean(),
    })
    .partial()
    .strict();

const hydrationIntervalSchema = z.union([
    z.coerce
        .number()
        .int("Hydration interval must be a whole number of minutes.")
        .min(5, "Hydration interval must be at least 5 minutes.")
        .max(360, "Hydration interval cannot exceed 360 minutes (6 hours)."),
    z.null(),
]);

const breakDurationSchema = z.coerce
    .number()
    .int("Break timer duration must be a whole number of minutes.")
    .min(1, "Break timer duration must be at least 1 minute.")
    .max(120, "Break timer duration cannot exceed 120 minutes.");

const timeZoneSchema = z
    .string()
    .trim()
    .min(1, "Time zone cannot be empty.")
    .max(100, "Time zone cannot exceed 100 characters.");

export const updatePreferencesSchema = z
    .strictObject({
        theme: z.enum(PREFERENCE_THEMES, {
            message: "Choose a valid appearance theme.",
        }),
        visibleWidgets: visibleWidgetsSchema,
        hydrationEnabled: z.boolean({
            message: "Hydration reminder setting must be true or false.",
        }),
        hydrationInterval: hydrationIntervalSchema,
        breakDuration: breakDurationSchema,
        timeZone: timeZoneSchema,
    })
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "Provide at least one preference to update.",
    })
    .refine(
        (data) => {
            if (data.hydrationEnabled === true && data.hydrationInterval === null) {
                return false;
            }
            return true;
        },
        {
            message:
                "Please set a hydration reminder interval in minutes when enabling hydration reminders.",
            path: ["hydrationInterval"],
        },
    );

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;