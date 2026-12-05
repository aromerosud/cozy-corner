"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type DeleteClassButtonProps = {
  classId: string;
  className: string;
  linkedNotesCount: number;
};

export default function DeleteClassButton({
  classId,
  className,
  linkedNotesCount,
}: DeleteClassButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleDelete() {
    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch(`/api/v1/classes/${classId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to delete class.");
      }

      setIsOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete class.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-lg bg-red-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2"
      >
        Delete Class
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setIsOpen(false);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-class-title"
            aria-describedby="delete-class-description"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 id="delete-class-title" className="text-lg font-semibold">
              Delete {className}?
            </h2>

            <p
              id="delete-class-description"
              className="mt-3 text-sm text-gray-600"
            >
              This action cannot be undone. The class and its linked Class Notes
              will be permanently deleted. Linked Assignments will be preserved
              but disconnected from this class.
              {linkedNotesCount > 0 &&
                ` This class has ${linkedNotesCount} linked Class Notes.`}
            </p>

            {error && (
              <p role="alert" className="mt-3 text-sm text-red-900">
                {error}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isDeleting}
                className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="rounded-lg bg-red-900 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete Class"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
