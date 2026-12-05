// app/api/v1/preferences/route.ts
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import {
    getOrCreatePreferences,
    updatePreferences,
} from "@/src/lib/preferences";
import { updatePreferencesSchema } from "@/src/lib/validations/preferences";

export async function GET() {
    try {
        const session = await auth();
        const userId = session?.user?.id;

        if (!userId) {
            return NextResponse.json(
                { error: "Authentication required." },
                { status: 401 },
            );
        }

        const preferences = await getOrCreatePreferences(userId);

        return NextResponse.json(preferences, { status: 200 });
    } catch (error) {
        console.error("Failed to retrieve dashboard preferences:", error);

        return NextResponse.json(
            { error: "Unable to load preferences. Please try again." },
            { status: 500 },
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const session = await auth();
        const userId = session?.user?.id;

        if (!userId) {
            return NextResponse.json(
                { error: "Authentication required." },
                { status: 401 },
            );
        }

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: "Invalid JSON request body." },
                { status: 400 },
            );
        }

        const parsed = updatePreferencesSchema.safeParse(body);

        if (!parsed.success) {
            const flattened = z.flattenError(parsed.error);
            const firstFieldError = Object.values(flattened.fieldErrors)
                .flat()
                .find((msg): msg is string => Boolean(msg));
            const summaryError =
                firstFieldError ??
                flattened.formErrors[0] ??
                "Please check your preference values.";

            return NextResponse.json(
                {
                    error: summaryError,
                    details: flattened,
                },
                { status: 400 },
            );
        }

        // If enabling hydration without sending hydrationInterval in this PATCH,
        // verify the existing saved interval is positive before updating.
        const existing = await getOrCreatePreferences(userId);
        const effectiveHydrationEnabled =
            parsed.data.hydrationEnabled ?? existing.hydrationEnabled;
        const effectiveHydrationInterval =
            parsed.data.hydrationInterval !== undefined
                ? parsed.data.hydrationInterval
                : existing.hydrationInterval;

        if (effectiveHydrationEnabled && !effectiveHydrationInterval) {
            return NextResponse.json(
                {
                    error:
                        "Please set a hydration reminder interval in minutes before enabling hydration reminders.",
                    details: {
                        formErrors: [],
                        fieldErrors: {
                            hydrationInterval: [
                                "Hydration interval is required when hydration reminders are enabled.",
                            ],
                        },
                    },
                },
                { status: 400 },
            );
        }

        const updated = await updatePreferences(userId, parsed.data);
        revalidatePath("/dashboard");

        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error("Failed to update dashboard preferences:", error);

        return NextResponse.json(
            { error: "Unable to save preferences. Please try again." },
            { status: 500 },
        );
    }
}