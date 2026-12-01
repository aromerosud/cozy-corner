
"use client";

import { useState, useSyncExternalStore } from "react";
import type {
  Assignment,
  AssignmentApiError,
} from "../types/assignment";

import {
  formatAssignmentDueDate,
} from "../utils/assignment-dates";

interface AssignmentCardProps {
  assignment: Assignment;
  isFormOpen: boolean;
  onEdit: (assignment: Assignment) => void;
  onUpdate: (assignment: Assignment) => void;
  onDelete: (assignmentId: string) => void;
}


const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

export function AssignmentCard({
  assignment,
  isFormOpen,
  onEdit,
  onUpdate,
  onDelete,
}: AssignmentCardProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isMounted = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
);

  const endpoint = `/api/v1/assignments/${assignment.id}`;

  async function toggleCompletion() {
    if (isBusy || isFormOpen) return;

    setIsBusy(true);
    setError("");

    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          completed: !assignment.completed,
        }),
      });

      if (!response.ok) {
        const data: AssignmentApiError =
          await response.json();

        setError(
          data.error || "Unable to update assignment status.",
        );

        return;
      }

      const updatedAssignment: Assignment =
        await response.json();

      onUpdate(updatedAssignment);
    } catch {
      setError(
        "Unable to update the assignment. Please try again.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete() {
    if (isBusy || !confirmDelete || isFormOpen) return;

    setIsBusy(true);
    setError("");

    try {
      const response = await fetch(endpoint, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data: AssignmentApiError =
          await response.json();

        setError(
          data.error || "Unable to delete the assignment.",
        );

        return;
      }

      onDelete(assignment.id);
    } catch {
      setError(
        "Unable to delete the assignment. Please try again.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <article
      aria-labelledby={`assignment-${assignment.id}-title`}
      className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={assignment.completed}
          onChange={toggleCompletion}
          disabled={isBusy || confirmDelete || isFormOpen}
          aria-label={
            assignment.completed
              ? `Mark ${assignment.title} incomplete`
              : `Mark ${assignment.title} complete`
          }
          className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed"
        />

        <div className="min-w-0 flex-1">
          <h3
            id={`assignment-${assignment.id}-title`}
            className={`wrap-break-word font-serif text-lg font-semibold ${
              assignment.completed
                ? "text-muted line-through"
                : "text-foreground"
            }`}
          >
            {assignment.title}
          </h3>

          <p className="mt-1 text-sm text-muted">
            {assignment.className ?? "No class assigned"}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
            assignment.completed
              ? "bg-sage/15 text-foreground"
              : "bg-brand/15 text-brand-hover"
          }`}
        >
          {assignment.completed ? "Completed" : "Pending"}
        </span>
      </div>

      {assignment.description && (
        <p className="mt-4 wrap-break-word whitespace-pre-wrap text-sm text-muted">
          {assignment.description}
        </p>
      )}

      <p className="mt-4 text-sm text-muted">
        {assignment.dueDate ? (
          <>
            <span className="font-medium">Due: </span>

            <time dateTime={assignment.dueDate}>
              {isMounted
                ? formatAssignmentDueDate(assignment.dueDate)
                : "Loading deadline..."}
            </time>
          </>
        ) : (
          "No due date"
        )}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {isBusy && (
        <p role="status" className="mt-3 text-sm text-muted">
          {confirmDelete
            ? "Deleting assignment..."
            : "Updating assignment..."}
        </p>
      )}

      {confirmDelete ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">
            Delete this assignment?
          </p>

          <p className="mt-1 text-sm text-red-700">
            This action cannot be undone.
          </p>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={isBusy}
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
              disabled={isBusy || isFormOpen}
              onClick={handleDelete}
              className="min-h-11 rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
            >
              {isBusy ? "Deleting..." : "Delete Assignment"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            disabled={isBusy || isFormOpen}
            onClick={() => onEdit(assignment)}
            className="min-h-11 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
          >
            Edit
          </button>

          <button
            type="button"
            disabled={isBusy || isFormOpen}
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
