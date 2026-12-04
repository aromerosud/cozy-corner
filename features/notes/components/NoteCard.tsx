"use client";

import { useState, useSyncExternalStore } from "react";
import type { Note } from "../types/note";

interface NoteCardProps {
  note: Note;
  isFormOpen: boolean;
  onEdit: (note: Note) => void;
  onDelete: (noteId: string) => void;
}

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

export function NoteCard({
  note,
  isFormOpen,
  onEdit,
  onDelete,
}: NoteCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const isMounted = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const isClassNote = note.kind === "class";
  const isLongNote = note.content.length > 250;

  const displayedContent =
    isExpanded || !isLongNote
      ? note.content
      : `${note.content.slice(0, 250)}...`;

  async function handleDelete() {
    if (isDeleting || !confirmDelete || isFormOpen) return;

    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/v1/notes/${note.id}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        const data = await response.json();

        setError(
          data.error || "Unable to delete the note.",
        );

        return;
      }

      onDelete(note.id);
    } catch {
      setError(
        "Unable to delete the note. Please try again.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <article
      aria-labelledby={`note-${note.id}-title`}
      className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
    >
      {/* Note heading */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3
            id={`note-${note.id}-title`}
            className="wrap-break-word font-serif text-lg font-semibold text-foreground"
          >
            {note.title}
          </h3>

          <p className="mt-1 text-sm text-muted">
            {isClassNote
              ? note.className ?? "Class note"
              : "Independent note"}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
            isClassNote
              ? "bg-sage/15 text-foreground"
              : "bg-brand/15 text-brand-hover"
          }`}
        >
          {isClassNote ? "Class note" : "Quick note"}
        </span>
      </div>

      {/* Note content */}
      <div className="mt-4">
        <p
          id={`note-${note.id}-content`}
          className="wrap-break-word whitespace-pre-wrap text-sm text-foreground"
        >
          {displayedContent}
        </p>

        {isLongNote && (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={`note-${note.id}-content`}
            onClick={() =>
              setIsExpanded((previous) => !previous)
            }
            className="mt-2 min-h-11 text-sm font-medium text-brand-hover hover:underline focus-visible:outline-2 focus-visible:outline-brand"
          >
            {isExpanded ? "Show less" : "Read more"}
          </button>
        )}
      </div>

      {/* Last updated */}
      <p className="mt-4 text-xs text-muted">
        Last updated:{" "}
        <time dateTime={note.updatedAt}>
          {isMounted
            ? new Date(note.updatedAt).toLocaleString(
                undefined,
                {
                  dateStyle: "medium",
                  timeStyle: "short",
                },
              )
            : "Loading date..."}
        </time>
      </p>

      {/* Error feedback */}
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {isDeleting && (
        <p role="status" className="mt-3 text-sm text-muted">
          Deleting note...
        </p>
      )}

      {/* Delete confirmation */}
      {confirmDelete ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">
            Delete this note?
          </p>

          <p className="mt-1 text-sm text-red-700">
            This action cannot be undone.
          </p>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => {
                setConfirmDelete(false);
                setError("");
              }}
              className="min-h-11 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-warm disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isDeleting || isFormOpen}
              onClick={handleDelete}
              className="min-h-11 rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
            >
              {isDeleting ? "Deleting..." : "Delete Note"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={isDeleting || isFormOpen}
            onClick={() => onEdit(note)}
            className="min-h-11 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
          >
            Edit
          </button>

          <button
            type="button"
            disabled={isDeleting || isFormOpen}
            onClick={() => {
              setConfirmDelete(true);
              setError("");
            }}
            className="min-h-11 rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      )}
    </article>
  );
}