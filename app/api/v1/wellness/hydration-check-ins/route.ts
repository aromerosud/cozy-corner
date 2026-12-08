import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { getDb } from "@/src/db";
import { hydrationCheckIns } from "@/src/db/schema";

const hydrationCheckInSchema = z.object({
    status: z.enum(["completed", "snoozed", "dismissed"]).default("completed"),
});

export async function POST(request: Request) {
    try {
        const session = await auth();
        const userId = session?.user?.id;

        if (!userId) {
            return NextResponse.json(
                { error: "Authentication required." },
                { status: 401 },
            );
        }

        let body: unknown = {};
        try {
            const rawText = await request.text();
            if (rawText.trim()) {
                body = JSON.parse(rawText);
            }
        } catch {
            return NextResponse.json(
                { error: "Invalid JSON request body." },
                { status: 400 },
            );
        }

        const parsed = hydrationCheckInSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid hydration check-in status." },
                { status: 400 },
            );
        }

        const db = getDb();
        const [created] = await db
            .insert(hydrationCheckIns)
            .values({
                userId,
                status: parsed.data.status,
            })
            .returning();

        return NextResponse.json(
            {
                checkIn: created,
                message: "Hydration check-in saved.",
            },
            { status: 201 },
        );
    } catch (error) {
        console.error("Failed to record hydration check-in:", error);
        return NextResponse.json(
            { error: "Unable to record hydration check-in right now." },
            { status: 500 },
        );
    }
}