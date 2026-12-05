// app/dashboard/page.tsx
import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { getAssignments } from "@/features/assignments/services/assignment-service";
import { getOrCreatePreferences } from "@/src/lib/preferences";
import { getNotes } from "@/features/notes/services/note-service";
import type {
    DashboardOverviewData,
    AssignmentItem,
    NoteSummaryItem,
} from "@/types/dashboard";

const sampleDashboardData: DashboardOverviewData = {
    studentName: "Jelina",
    programSummary: "WDD430 • Web Full-Stack Development",
    streakDays: 4,
    schedule: [
        {
            id: "sched-1",
            title: "Full-Stack Architecture & Next.js",
            courseCode: "WDD430",
            timeLabel: "5:00 PM – 6:30 PM",
            locationOrMode: "Online Lab",
            isNext: true,
        },
    ],
    assignments: [],
    notes: [],
    wellnessPrompts: [
        {
            id: "well-1",
            label: "Hydration",
            detail: "Drink a glass of water in 30 minutes",
            kind: "hydration",
            enabled: true,
        },
        {
            id: "well-2",
            label: "Break",
            detail: "Short stretch after your next study block",
            kind: "break",
            enabled: true,
        },
    ],
};

export const metadata: Metadata = {
    title: "Dashboard",
    description:
        "View your classes, assignments, and academic progress in Cozy Corner.",
};

export default function DashboardPage() {
    return (
        <Suspense fallback={<DashboardLoading />}>
            <DashboardContent />
        </Suspense>
    );
}

async function DashboardContent() {
    const session = await auth();

    if (!session?.user?.id) {
        redirect("/login");
    }

    const [assignmentRecords, preferences, noteRecords] = await Promise.all([
        getAssignments(session.user.id),
        getOrCreatePreferences(session.user.id),
        getNotes(session.user.id),
    ]);

    const assignments: AssignmentItem[] =
        assignmentRecords.map((assignment) => ({
            id: assignment.id,
            title: assignment.title,
            courseCode:
                assignment.className ?? "No class assigned",
            dueDate:
                assignment.dueDate?.toISOString() ?? null,
            status: assignment.completed
                ? "completed"
                : "pending",
        }));

    const notes: NoteSummaryItem[] = noteRecords.map((note) => ({
        id: note.id,
        title: note.title,
        excerpt:
            note.content.length > 150
                ? `${note.content.slice(0, 150)}...`
                : note.content,
        category: note.kind,
        className: note.className,
        updatedAt: note.updatedAt.toISOString(),
    }));

    const dashboardData: DashboardOverviewData = {
        ...sampleDashboardData,
        studentName: session.user.name ?? "Student",
        assignments,
        notes,
    };

    return (
        <DashboardOverview
            key={session.user.id}
            data={dashboardData}
            initialPreferences={preferences}
        />
    );
}

function DashboardLoading() {
    return (
        <main
            role="status"
            className="min-h-screen bg-background"
        >
            <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <section className="rounded-2xl border border-border bg-surface-warm p-6">
                    <h1 className="font-serif text-2xl font-bold">
                        Cozy Corner Dashboard
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        Loading your dashboard...
                    </p>
                </section>

                <div
                    aria-hidden="true"
                    className="grid grid-cols-1 gap-6 motion-safe:animate-pulse lg:grid-cols-12"
                >
                    <div className="h-80 rounded-2xl border border-border bg-surface lg:col-span-8" />

                    <div className="h-80 rounded-2xl border border-border bg-surface lg:col-span-4" />
                </div>
            </div>
        </main>
    );
}