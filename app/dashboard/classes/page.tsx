import { Suspense } from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { getDb } from "@/src/db";
import { notes } from "@/src/db/schema";
import { getClasses } from "@/features/classes/services/class-service";
import WeeklySchedule from "@/features/classes/components/WeeklySchedule";
import ClassForm from "@/features/classes/components/ClassForm";
import DeleteClassButton from "@/features/classes/components/DeleteClassButton";

async function ClassesContent() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const db = getDb();

  const userClasses = await getClasses(session.user.id);

  const classNotes = await db
    .select({ classId: notes.classId })
    .from(notes)
    .where(eq(notes.userId, session.user.id));

  const notesCountByClass = classNotes.reduce<Record<string, number>>(
    (counts, note) => {
      if (note.classId) {
        counts[note.classId] = (counts[note.classId] ?? 0) + 1;
      }
      return counts;
    },
    {},
  );

  return (
    <>
      <div className="mb-8">
        <ClassForm />
      </div>

      <section className="rounded-xl border p-6">
        <h2 className="mb-6 text-xl font-semibold">Weekly Schedule</h2>

        <WeeklySchedule classes={userClasses} />
      </section>

      <section className="mt-8 rounded-xl border p-6">
        <h2 className="mb-6 text-xl font-semibold">Manage Classes</h2>

        {userClasses.length === 0 ? (
          <p className="text-sm text-muted">No classes to manage yet.</p>
        ) : (
          <ul className="divide-y">
            {userClasses.map((classItem) => (
              <li
                key={classItem.id}
                className="flex items-center justify-between gap-4 py-4"
              >
                <span className="font-medium">{classItem.name}</span>

                <DeleteClassButton
                  classId={classItem.id}
                  className={classItem.name}
                  linkedNotesCount={notesCountByClass[classItem.id] ?? 0}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export const metadata: Metadata = {
  title: "My Classes",
  description: "Manage your classes, schedules, and academic commitments.",
};

export default function ClassesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold">My Classes</h1>

        <p className="mt-2 text-muted">
          Organize your classes and manage your weekly schedule.
        </p>
      </div>

      <Suspense
        fallback={
          <p className="text-sm text-muted" role="status">
            Loading your classes...
          </p>
        }
      >
        <ClassesContent />
      </Suspense>
    </main>
  );
}
