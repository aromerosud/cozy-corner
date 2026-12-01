
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { AssignmentForm } from "./AssignmentForm";
import { AssignmentCard } from "./AssignmentCard";

import type {
  Assignment,
  AssignmentClassOption,
  AssignmentFilter,
} from "../types/assignment";

interface AssignmentListProps {
  initialAssignments: Assignment[];
  classes: AssignmentClassOption[];
}

const filters: {
  value: AssignmentFilter;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
];

function sortAssignments(items: Assignment[]) {
  return [...items].sort((a, b) => {
    // Pending assignments appear before completed ones.
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    // Assignments with deadlines appear before undated ones.
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;

    if (a.dueDate && b.dueDate) {
      const difference =
        new Date(a.dueDate).getTime() -
        new Date(b.dueDate).getTime();

      if (difference !== 0) return difference;
    }

    // Most recently created assignments appear first.
    return (
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
    );
  });
}

export function AssignmentList({
  initialAssignments,
  classes,
}: AssignmentListProps) {
  const router = useRouter();

  const [assignments, setAssignments] = useState(
    () => sortAssignments(initialAssignments),
  );

  const [filter, setFilter] =
    useState<AssignmentFilter>("all");

  const [isFormOpen, setIsFormOpen] = useState(false);

  const [editingAssignment, setEditingAssignment] =
    useState<Assignment | undefined>(undefined);

  const [statusMessage, setStatusMessage] = useState("");

  const totalCount = assignments.length;

  const completedCount = assignments.filter(
    (assignment) => assignment.completed,
  ).length;

  const pendingCount = totalCount - completedCount;

  const filteredAssignments = assignments.filter(
    (assignment) => {
      if (filter === "pending") {
        return !assignment.completed;
      }

      if (filter === "completed") {
        return assignment.completed;
      }

      return true;
    },
  );

  function handleAdd() {
    if (isFormOpen) return;

    setEditingAssignment(undefined);
    setStatusMessage("");
    setIsFormOpen(true);
  }

  function handleEdit(assignment: Assignment) {
    if (isFormOpen) return;

    setEditingAssignment(assignment);
    setStatusMessage("");
    setIsFormOpen(true);
  }

  function handleCancel() {
    setIsFormOpen(false);
    setEditingAssignment(undefined);
  }

  function handleSave(savedAssignment: Assignment) {
    const wasEditing = Boolean(editingAssignment);

    setAssignments((previous) => {
      const exists = previous.some(
        (item) => item.id === savedAssignment.id,
      );

      const updated = exists
        ? previous.map((item) =>
            item.id === savedAssignment.id
              ? savedAssignment
              : item,
          )
        : [...previous, savedAssignment];

      return sortAssignments(updated);
    });

    setStatusMessage(
      wasEditing
        ? "Assignment updated successfully."
        : "Assignment created successfully.",
    );

    setFilter("all");
    handleCancel();
    router.refresh();
  }

  function handleUpdate(updatedAssignment: Assignment) {
    setAssignments((previous) =>
      sortAssignments(
        previous.map((item) =>
          item.id === updatedAssignment.id
            ? updatedAssignment
            : item,
        ),
      ),
    );

    setStatusMessage(
      updatedAssignment.completed
        ? "Assignment marked as completed."
        : "Assignment marked as pending.",
    );

    router.refresh();
  }

  function handleDelete(assignmentId: string) {
    setAssignments((previous) =>
      previous.filter(
        (item) => item.id !== assignmentId,
      ),
    );

    setStatusMessage("Assignment deleted successfully.");
    router.refresh();
  }

  const statistics = [
    { label: "Total assignments", count: totalCount },
    { label: "Pending", count: pendingCount },
    { label: "Completed", count: completedCount },
  ];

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
              My Assignments
            </h1>

            <p className="mt-1 text-sm text-muted">
              Manage your coursework, deadlines, and progress.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isFormOpen}
            className="min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50"
          >
            + Add Assignment
          </button>
        </div>
      </section>

      {/* Assignment statistics */}
      <section
        aria-label="Assignment statistics"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {statistics.map((statistic) => (
          <div
            key={statistic.label}
            className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
          >
            <p className="text-sm text-muted">{statistic.label}</p>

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
        <AssignmentForm
          key={editingAssignment?.id ?? "new-assignment"}
          assignment={editingAssignment}
          classes={classes}
          onSuccess={handleSave}
          onCancel={handleCancel}
        />
      )}

      {isFormOpen && (
        <p role="status" className="text-sm text-muted">
          Save or cancel your current assignment before modifying another
          assignment.
        </p>
      )}

      {/* Assignment collection */}
      <section aria-labelledby="assignment-list-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2
            id="assignment-list-heading"
            className="font-serif text-xl font-semibold"
          >
            Your Assignments
          </h2>

          <div
            role="group"
            aria-label="Filter assignments"
            className="flex flex-wrap gap-2"
          >
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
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
        </div>

        {filteredAssignments.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <h3 className="font-serif text-lg font-semibold">
              {filter === "pending"
                ? "No pending assignments"
                : filter === "completed"
                  ? "No completed assignments"
                  : "No assignments yet"}
            </h3>

            <p className="mt-2 text-sm text-muted">
              {filter === "all"
                ? "Add your first assignment to start tracking your coursework."
                : "There are no assignments matching this filter."}
            </p>

            {filter === "all" && !isFormOpen && (
              <button
                type="button"
                onClick={handleAdd}
                className="mt-4 min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
              >
                Add Assignment
              </button>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredAssignments.map((assignment) => (
              <li key={assignment.id}>
                {editingAssignment?.id === assignment.id ? (
                  <div className="rounded-2xl border border-border bg-surface-warm p-5">
                    <p className="font-medium">{assignment.title}</p>
                    <p className="mt-2 text-sm text-muted">
                      Currently being edited.
                    </p>
                  </div>
                ) : (
                  <AssignmentCard
                    assignment={assignment}
                    isFormOpen={isFormOpen}
                    onEdit={handleEdit}
                    onUpdate={handleUpdate}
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
