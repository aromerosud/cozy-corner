
"use client";

import { useState, type FormEvent } from "react";

import type {
  Assignment,
  AssignmentClassOption,
  AssignmentFormValues,
  AssignmentApiError,
  AssignmentValidationErrors,
} from "../types/assignment";

import {
  toLocalDateTimeInput,
  toIsoDueDate,
} from "../utils/assignment-dates";

interface AssignmentFormProps {
  assignment?: Assignment;
  classes: AssignmentClassOption[];
  onSuccess: (assignment: Assignment) => void;
  onCancel: () => void;
}

const inputClassName =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand";

export function AssignmentForm({
  assignment,
  classes,
  onSuccess,
  onCancel,
}: AssignmentFormProps) {
  const isEditing = Boolean(assignment);

  const [values, setValues] = useState<AssignmentFormValues>({
    title: assignment?.title ?? "",
    classId: assignment?.classId ?? "",
    description: assignment?.description ?? "",
    dueDate: toLocalDateTimeInput(assignment?.dueDate ?? null),
  });

  const [errors, setErrors] =
    useState<AssignmentValidationErrors>({});

  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(
    field: keyof AssignmentFormValues,
    value: string,
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));

    setFormError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSubmitting) return;

    setErrors({});
    setFormError("");
    setIsSubmitting(true);

    try {
      let dueDate: string | null;

      try {
        dueDate = toIsoDueDate(values.dueDate);
      } catch {
        setErrors({
          dueDate: ["Please provide a valid due date."],
        });
        return;
      }

      const payload = {
        title: values.title.trim(),
        classId: values.classId || null,
        description: values.description.trim() || null,
        dueDate,
      };

      const endpoint = assignment
        ? `/api/v1/assignments/${assignment.id}`
        : "/api/v1/assignments";

      const response = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data: AssignmentApiError = await response.json();

        setErrors(data.details?.fieldErrors ?? {});
        setFormError(
          data.details?.formErrors?.join(" ") ||
            data.error ||
            "Unable to save the assignment.",
        );

        return;
      }

      const savedAssignment: Assignment =
        await response.json();

      onSuccess(savedAssignment);
    } catch {
      setFormError(
        "Unable to save the assignment. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function renderFieldError(
    field: keyof AssignmentFormValues,
  ) {
    const messages = errors[field];

    if (!messages?.length) return null;

    return (
      <p
        id={`assignment-${field}-error`}
        className="mt-1 text-sm text-red-700"
        role="alert"
      >
        {messages.join(" ")}
      </p>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-xl font-semibold">
        {isEditing ? "Edit Assignment" : "Add Assignment"}
      </h2>

      <p className="mt-1 text-sm text-muted">
        Keep track of your coursework and deadlines.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5"
      >
        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {formError}
          </p>
        )}

        <fieldset
          disabled={isSubmitting}
          className="space-y-5 disabled:opacity-70"
        >
          {/* Assignment title */}
          <div>
            <label
              htmlFor="assignment-title"
              className="mb-2 block text-sm font-medium"
            >
              Assignment title *
            </label>

            <input
              id="assignment-title"
              type="text"
              value={values.title}
              onChange={(event) =>
                updateField("title", event.target.value)
              }
              required
              maxLength={200}
              placeholder="e.g. Web Development Homework"
              className={inputClassName}
              aria-invalid={Boolean(errors.title?.length)}
              aria-describedby={
                errors.title?.length
                  ? "assignment-title-error"
                  : undefined
              }
            />

            {renderFieldError("title")}
          </div>

          {/* Optional class */}
          <div>
            <label
              htmlFor="assignment-classId"
              className="mb-2 block text-sm font-medium"
            >
              Class (optional)
            </label>

            <select
              id="assignment-classId"
              value={values.classId}
              onChange={(event) =>
                updateField("classId", event.target.value)
              }
              className={inputClassName}
              aria-invalid={Boolean(errors.classId?.length)}
              aria-describedby={
                errors.classId?.length
                  ? "assignment-classId-error"
                  : undefined
              }
            >
              <option value="">No class assigned</option>

              {classes.map((classOption) => (
                <option
                  key={classOption.id}
                  value={classOption.id}
                >
                  {classOption.name}
                </option>
              ))}
            </select>

            {renderFieldError("classId")}
          </div>

          {/* Optional deadline */}
          <div>
            <label
              htmlFor="assignment-dueDate"
              className="mb-2 block text-sm font-medium"
            >
              Due date (optional)
            </label>

            <input
              id="assignment-dueDate"
              type="datetime-local"
              value={values.dueDate}
              onChange={(event) =>
                updateField("dueDate", event.target.value)
              }
              className={inputClassName}
              aria-invalid={Boolean(errors.dueDate?.length)}
              aria-describedby={
                errors.dueDate?.length
                  ? "assignment-dueDate-help assignment-dueDate-error"
                  : "assignment-dueDate-help"
              }
            />

            <p
              id="assignment-dueDate-help"
              className="mt-1 text-xs text-muted"
            >
              Leave empty if there is no deadline.
              Times use your local timezone.
            </p>

            {renderFieldError("dueDate")}
          </div>

          {/* Optional details */}
          <div>
            <label
              htmlFor="assignment-description"
              className="mb-2 block text-sm font-medium"
            >
              Details (optional)
            </label>

            <textarea
              id="assignment-description"
              value={values.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              rows={4}
              maxLength={5000}
              placeholder="Add instructions or notes..."
              className={`${inputClassName} resize-y`}
              aria-invalid={Boolean(errors.description?.length)}
              aria-describedby={
                errors.description?.length
                  ? "assignment-description-error"
                  : undefined
              }
            />

            {renderFieldError("description")}
          </div>
        </fieldset>

        {/* Form actions */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="min-h-11 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-surface-warm disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50"
          >
            {isSubmitting
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Create Assignment"}
          </button>
        </div>
      </form>
    </section>
  );
}
