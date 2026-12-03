"use client";

import { useState, type FormEvent } from "react";

import type {
  Note,
  NoteKind,
  NoteClassOption,
  NoteFormValues,
  NoteFieldErrors,
} from "../types/note";

interface NoteFormProps {
  note?: Note;
  classes: NoteClassOption[];
  initialClassId?: string;
  onSuccess: (note: Note) => void;
  onCancel: () => void;
}

interface NoteApiError {
  error?: string;
  details?: {
    formErrors?: string[];
    fieldErrors?: NoteFieldErrors;
  };
}

const inputClassName =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand";

export function NoteForm({
  note,
  classes,
  initialClassId,
  onSuccess,
  onCancel,
}: NoteFormProps) {
  const isEditing = Boolean(note);

  const [values, setValues] = useState<NoteFormValues>({
    kind: note?.kind ?? (initialClassId ? "class" : "quick"),
    classId: note ? note.classId : initialClassId ?? null,
    title: note?.title ?? "",
    content: note?.content ?? "",
  });

  const [errors, setErrors] = useState<NoteFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField<K extends keyof NoteFormValues>(
    field: K,
    value: NoteFormValues[K],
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

  // Changing the note type must preserve a valid association.
  function changeKind(kind: NoteKind) {
    setValues((previous) => ({
      ...previous,
      kind,
      classId: kind === "quick" ? null : previous.classId,
    }));

    setErrors((previous) => ({
      ...previous,
      kind: undefined,
      classId: undefined,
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
      const payload: NoteFormValues = {
        kind: values.kind,
        classId:
          values.kind === "class" ? values.classId : null,
        title: values.title.trim(),
        content: values.content.trim(),
      };

      const endpoint = note
        ? `/api/v1/notes/${note.id}`
        : "/api/v1/notes";

      const response = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data: NoteApiError = await response.json();

        setErrors(data.details?.fieldErrors ?? {});

        setFormError(
          data.details?.formErrors?.join(" ") ||
            data.error ||
            "Unable to save the note.",
        );

        return;
      }

      const savedNote: Note = await response.json();

      onSuccess(savedNote);
    } catch {
      setFormError(
        "Unable to save the note. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function renderFieldError(
    field: keyof NoteFormValues,
  ) {
    const messages = errors[field];

    if (!messages?.length) return null;

    return (
      <p
        id={`note-${field}-error`}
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
        {isEditing ? "Edit Note" : "Create Note"}
      </h2>

      <p className="mt-1 text-sm text-muted">
        Organize class material or capture independent ideas.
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
          {/* Note type */}
          <div>
            <label
              htmlFor="note-kind"
              className="mb-2 block text-sm font-medium"
            >
              Note type *
            </label>

            <select
              id="note-kind"
              value={values.kind}
              onChange={(event) =>
                changeKind(event.target.value as NoteKind)
              }
              className={inputClassName}
              aria-invalid={Boolean(errors.kind?.length)}
              aria-describedby={
                errors.kind?.length
                  ? "note-kind-help note-kind-error"
                  : "note-kind-help"
              }
            >
              <option value="quick">Quick note</option>
              <option value="class">Class note</option>
            </select>

            <p
              id="note-kind-help"
              className="mt-1 text-xs text-muted"
            >
              {values.kind === "class"
                ? "Class notes are associated with a specific class."
                : "Quick notes are independent of your classes."}
            </p>

            {renderFieldError("kind")}
          </div>

          {/* Required class for class notes */}
          {values.kind === "class" && (
            <div>
              <label
                htmlFor="note-classId"
                className="mb-2 block text-sm font-medium"
              >
                Class *
              </label>

              <select
                id="note-classId"
                value={values.classId ?? ""}
                onChange={(event) =>
                  updateField(
                    "classId",
                    event.target.value || null,
                  )
                }
                required
                className={inputClassName}
                aria-invalid={Boolean(errors.classId?.length)}
                aria-describedby={
                  errors.classId?.length
                    ? "note-classId-error"
                    : undefined
                }
              >
                <option value="">Select a class</option>

                {classes.map((classOption) => (
                  <option
                    key={classOption.id}
                    value={classOption.id}
                  >
                    {classOption.name}
                  </option>
                ))}
              </select>

              {classes.length === 0 && (
                <p className="mt-2 text-sm text-muted">
                  Add a class before creating a class note.
                  You can still create a quick note.
                </p>
              )}

              {renderFieldError("classId")}
            </div>
          )}

          {/* Note title */}
          <div>
            <label
              htmlFor="note-title"
              className="mb-2 block text-sm font-medium"
            >
              Title *
            </label>

            <input
              id="note-title"
              type="text"
              value={values.title}
              onChange={(event) =>
                updateField("title", event.target.value)
              }
              required
              maxLength={200}
              placeholder="e.g. Week 06 Lecture Notes"
              className={inputClassName}
              aria-invalid={Boolean(errors.title?.length)}
              aria-describedby={
                errors.title?.length
                  ? "note-title-error"
                  : undefined
              }
            />

            {renderFieldError("title")}
          </div>

          {/* Note content */}
          <div>
            <label
              htmlFor="note-content"
              className="mb-2 block text-sm font-medium"
            >
              Content *
            </label>

            <textarea
              id="note-content"
              value={values.content}
              onChange={(event) =>
                updateField("content", event.target.value)
              }
              required
              rows={10}
              maxLength={20000}
              placeholder="Write your notes here..."
              className={`${inputClassName} resize-y`}
              aria-invalid={Boolean(errors.content?.length)}
              aria-describedby={
                errors.content?.length
                  ? "note-content-count note-content-error"
                  : "note-content-count"
              }
            />

            <p
              id="note-content-count"
              className="mt-1 text-right text-xs text-muted"
            >
              {values.content.length.toLocaleString()} / 20,000
              characters
            </p>

            {renderFieldError("content")}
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
                : "Create Note"}
          </button>
        </div>
      </form>
    </section>
  );
}