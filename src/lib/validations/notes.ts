import { z } from "zod";

export const noteKindSchema = z.enum(["class", "quick"]);

export const noteIdSchema = z.uuid("Invalid note ID.");

const titleSchema = z
  .string()
  .trim()
  .min(1, "Note title is required.")
  .max(200, "Note title cannot exceed 200 characters.");

const contentSchema = z
  .string()
  .trim()
  .min(1, "Note content is required.")
  .max(20000, "Note content cannot exceed 20,000 characters.");

const classIdSchema = z
  .uuid("Please select a valid class.")
  .nullable()
  .optional();

// Validate the relationship between note type and class.
export const noteAssociationSchema = z
  .object({
    kind: noteKindSchema,
    classId: classIdSchema,
  })
  .superRefine((data, ctx) => {
    if (data.kind === "class" && !data.classId) {
      ctx.addIssue({
        code: "custom",
        path: ["classId"],
        message: "Please select a class for this note.",
      });
    }

    if (data.kind === "quick" && data.classId) {
      ctx.addIssue({
        code: "custom",
        path: ["classId"],
        message: "Quick notes cannot be associated with a class.",
      });
    }
  });

// Validate new notes.
export const createNoteSchema = z
  .strictObject({
    kind: noteKindSchema,
    title: titleSchema,
    content: contentSchema,
    classId: classIdSchema,
  })
  .superRefine((data, ctx) => {
    const result = noteAssociationSchema.safeParse(data);

    if (!result.success) {
      for (const issue of result.error.issues) {
        ctx.addIssue({
          code: "custom",
          path: issue.path,
          message: issue.message,
        });
      }
    }
  });

// Validate partial note updates.
export const updateNoteSchema = z
  .strictObject({
    kind: noteKindSchema.optional(),
    title: titleSchema.optional(),
    content: contentSchema.optional(),
    classId: classIdSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

// Validate optional list filters.
export const noteFiltersSchema = z.strictObject({
  kind: noteKindSchema.optional(),
  classId: z.uuid("Invalid class ID.").optional(),
});

export type NoteKind = z.infer<typeof noteKindSchema>;

export type CreateNoteInput = z.infer<
  typeof createNoteSchema
>;

export type UpdateNoteInput = z.infer<
  typeof updateNoteSchema
>;

export type NoteFilters = z.infer<
  typeof noteFiltersSchema
>;