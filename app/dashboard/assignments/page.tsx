
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";

import { AssignmentList } from "@/features/assignments/components/AssignmentList";

import {
  getAssignments,
  getAssignmentClassOptions,
} from "@/features/assignments/services/assignment-service";

import type {
  Assignment,
} from "@/features/assignments/types/assignment";

export const metadata: Metadata = {
  title: "My Assignments | Cozy Corner",
  description:
    "Manage your coursework, deadlines, and assignment progress.",
};

export default function AssignmentsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <nav aria-label="Page navigation">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-brand-hover hover:underline focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span aria-hidden="true">&larr;</span>
            Back to Dashboard
          </Link>
        </nav>

        <Suspense fallback={<AssignmentsLoading />}>
          <AssignmentsContent />
        </Suspense>
      </div>
    </main>
  );
}

async function AssignmentsContent() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;

  const [assignmentRecords, classOptions] =
    await Promise.all([
      getAssignments(userId),
      getAssignmentClassOptions(userId),
    ]);

  const initialAssignments: Assignment[] =
    assignmentRecords.map((assignment) => ({
      ...assignment,
      dueDate: assignment.dueDate?.toISOString() ?? null,
      createdAt: assignment.createdAt.toISOString(),
    }));

  return (
    <AssignmentList
      initialAssignments={initialAssignments}
      classes={classOptions}
    />
  );
}

function AssignmentsLoading() {
  return (
    <div
      role="status"
      aria-label="Loading assignments"
      className="space-y-6"
    >
      <section className="rounded-2xl border border-border bg-surface-warm p-5 sm:p-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">
          Academic workspace
        </p>

        <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
          My Assignments
        </h1>

        <p className="mt-1 text-sm text-muted">
          Loading your assignments...
        </p>
      </section>

      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-3 motion-safe:animate-pulse sm:grid-cols-3"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-28 rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>

      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-4 motion-safe:animate-pulse lg:grid-cols-2"
      >
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className="h-48 rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>
    </div>
  );
}
