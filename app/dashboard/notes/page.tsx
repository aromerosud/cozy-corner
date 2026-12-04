import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";

import {
  getNotes,
  getNoteClassOptions,
} from "@/features/notes/services/note-service";

import { NoteList } from "@/features/notes/components/NoteList";
import type { Note } from "@/features/notes/types/note";

interface NotesPageProps {
  searchParams: Promise<{
    classId?: string | string[];
  }>;
}

async function NotesContent({
  searchParams,
}: NotesPageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  const params = await searchParams;

  const [records, classes] = await Promise.all([
    getNotes(userId),
    getNoteClassOptions(userId),
  ]);

  const initialClassId =
    typeof params.classId === "string" &&
    classes.some((item) => item.id === params.classId)
      ? params.classId
      : undefined;

  const notes: Note[] = records.map((record) => ({
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          className="mb-5 inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-brand-hover"
        >
          ← Back to Dashboard
        </Link>

        <NoteList
          key={initialClassId ?? "all-notes"}
          initialNotes={notes}
          classes={classes}
          initialClassId={initialClassId}
        />
      </div>
    </div>
  );
}

export default function NotesPage({
  searchParams,
}: NotesPageProps) {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="mx-auto max-w-7xl px-4 py-8 text-sm text-muted"
        >
          Loading your notes...
        </div>
      }
    >
      <NotesContent searchParams={searchParams} />
    </Suspense>
  );
}