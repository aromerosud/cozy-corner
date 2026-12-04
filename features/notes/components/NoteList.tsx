"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { NoteForm } from "./NoteForm";
import { NoteCard } from "./NoteCard";

import type {
  Note,
  NoteKind,
  NoteClassOption,
} from "../types/note";

interface NoteListProps {
  initialNotes: Note[];
  classes: NoteClassOption[];
  initialClassId?: string;
}

type NoteFilter = "all" | NoteKind;

const filters: {
  value: NoteFilter;
  label: string;
}[] = [
  { value: "all", label: "All Notes" },
  { value: "class", label: "Class Notes" },
  { value: "quick", label: "Quick Notes" },
];

function sortNotes(items: Note[]) {
  return [...items].sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() -
      new Date(a.updatedAt).getTime(),
  );
}

export function NoteList({
  initialNotes,
  classes,
  initialClassId,
}: NoteListProps) {
  const router = useRouter();

  const [notes, setNotes] = useState(
    () => sortNotes(initialNotes),
  );

  const [filter, setFilter] = useState<NoteFilter>(
    initialClassId ? "class" : "all",
  );

  const [classFilter, setClassFilter] = useState(
    initialClassId ?? "all",
  );

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [editingNote, setEditingNote] =
    useState<Note | undefined>(undefined);

  const [statusMessage, setStatusMessage] = useState("");

  // Note statistics
  const totalCount = notes.length;

  const classCount = notes.filter(
    (note) => note.kind === "class",
  ).length;

  const quickCount = totalCount - classCount;

  const statistics = [
    { label: "Total notes", count: totalCount },
    { label: "Class notes", count: classCount },
    { label: "Quick notes", count: quickCount },
  ];

  // Apply note type and class filters.
  const filteredNotes = notes.filter((note) => {
    if (filter !== "all" && note.kind !== filter) {
      return false;
    }

    if (
      classFilter !== "all" &&
      note.classId !== classFilter
    ) {
      return false;
    }

    return true;
  });

  function handleFilterChange(value: NoteFilter) {
    setFilter(value);

    if (value === "quick") {
      setClassFilter("all");
    }
  }

  function handleClassFilterChange(value: string) {
    setClassFilter(value);

    if (value !== "all") {
      setFilter("class");
    }
  }

  function handleAdd() {
    if (isFormOpen) return;

    setEditingNote(undefined);
    setStatusMessage("");
    setIsFormOpen(true);
  }

  function handleEdit(note: Note) {
    if (isFormOpen) return;

    setEditingNote(note);
    setStatusMessage("");
    setIsFormOpen(true);
  }

  function handleCancel() {
    setIsFormOpen(false);
    setEditingNote(undefined);
  }

  function handleSave(savedNote: Note) {
    const wasEditing = Boolean(editingNote);

    setNotes((previous) => {
      const exists = previous.some(
        (note) => note.id === savedNote.id,
      );

      const updated = exists
        ? previous.map((note) =>
            note.id === savedNote.id
              ? savedNote
              : note,
          )
        : [...previous, savedNote];

      return sortNotes(updated);
    });

    setStatusMessage(
      wasEditing
        ? "Note updated successfully."
        : "Note created successfully.",
    );

    // Keep the saved note visible.
    setFilter(savedNote.kind);
    setClassFilter("all");

    handleCancel();
    router.refresh();
  }

  function handleDelete(noteId: string) {
    setNotes((previous) =>
      previous.filter((note) => note.id !== noteId),
    );

    setStatusMessage("Note deleted successfully.");

    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <section className="rounded-2xl border border-border bg-surface-warm p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Academic workspace
            </p>

            <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
              My Notes
            </h1>

            <p className="mt-1 text-sm text-muted">
              Organize your class notes and capture
              independent ideas.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isFormOpen}
            className="min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50"
          >
            + New Note
          </button>
        </div>
      </section>

      {/* Note statistics */}
      <section
        aria-label="Note statistics"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {statistics.map((statistic) => (
          <div
            key={statistic.label}
            className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
          >
            <p className="text-sm text-muted">
              {statistic.label}
            </p>

            <p className="mt-2 font-serif text-3xl font-semibold text-foreground">
              {statistic.count}
            </p>
          </div>
        ))}
      </section>

      {/* Successful operation feedback */}
      {statusMessage && (
        <p
          role="status"
          className="rounded-xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-foreground"
        >
          {statusMessage}
        </p>
      )}

      {/* Create or edit form */}
      {isFormOpen && (
        <NoteForm
          key={editingNote?.id ?? "new-note"}
          note={editingNote}
          classes={classes}
          initialClassId={
            classFilter !== "all"
              ? classFilter
              : undefined
          }
          onSuccess={handleSave}
          onCancel={handleCancel}
        />
      )}

      {isFormOpen && (
        <p role="status" className="text-sm text-muted">
          Save or cancel your current note before
          modifying another note.
        </p>
      )}

      {/* Notes collection */}
      <section aria-labelledby="notes-list-heading">
        <div className="mb-4 space-y-4">
          <h2
            id="notes-list-heading"
            className="font-serif text-xl font-semibold"
          >
            Your Notes
          </h2>

          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            {/* Note type filters */}
            <div
              role="group"
              aria-label="Filter notes by type"
              className="flex flex-wrap gap-2"
            >
              {filters.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={filter === item.value}
                  onClick={() =>
                    handleFilterChange(item.value)
                  }
                  className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                    filter === item.value
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-surface text-muted hover:bg-surface-warm"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Class filter */}
            {filter !== "quick" && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="notes-class-filter"
                  className="text-sm font-medium text-muted"
                >
                  Class:
                </label>

                <select
                  id="notes-class-filter"
                  value={classFilter}
                  onChange={(event) =>
                    handleClassFilterChange(
                      event.target.value,
                    )
                  }
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <option value="all">
                    All classes
                  </option>

                  {classes.map((classOption) => (
                    <option
                      key={classOption.id}
                      value={classOption.id}
                    >
                      {classOption.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Empty state */}
        {filteredNotes.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <h3 className="font-serif text-lg font-semibold">
              {notes.length === 0
                ? "No notes yet"
                : "No matching notes"}
            </h3>

            <p className="mt-2 text-sm text-muted">
              {notes.length === 0
                ? "Create your first note to start organizing your ideas."
                : "There are no notes matching the selected filters."}
            </p>

            {!isFormOpen && (
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
              >
                Create Note
              </button>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            {filteredNotes.map((note) => (
              <li key={note.id} className="min-w-0">
                {editingNote?.id === note.id ? (
                  <div className="rounded-2xl border border-border bg-surface-warm p-5">
                    <p className="wrap-break-word font-medium">
                      {note.title}
                    </p>

                    <p className="mt-2 text-sm text-muted">
                      Currently being edited.
                    </p>
                  </div>
                ) : (
                  <NoteCard
                    note={note}
                    isFormOpen={isFormOpen}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}