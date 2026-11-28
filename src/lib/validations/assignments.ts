
import { z } from "zod";

const titleSchema = z
  .string()
  .trim()
  .min(1, "Assignment title is required.")
  .max(200, "Assignment title cannot exceed 200 characters.");

const classIdSchema = z
  .uuid("Please select a valid class.")
  .nullable()
  .optional();

const descriptionSchema = z
  .string()
  .trim()
  .max(5000, "Assignment details cannot exceed 5000 characters.")
  .nullable()
  .optional();

const dueDateSchema = z
  .iso.datetime({
    offset: true,
    message: "Please provide a valid due date with timezone information.",
  })
  .nullable()
  .optional();

export const assignmentIdSchema = z.uuid(
  "Invalid assignment ID.",
);

export const createAssignmentSchema = z.strictObject({
  title: titleSchema,
  classId: classIdSchema,
  description: descriptionSchema,
  dueDate: dueDateSchema,
});

export const updateAssignmentSchema = z
  .strictObject({
    title: titleSchema.optional(),
    classId: classIdSchema,
    description: descriptionSchema,
    dueDate: dueDateSchema,
    completed: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "Provide at least one field to update.",
    },
  );

export type CreateAssignmentInput = z.infer<
  typeof createAssignmentSchema
>;

export type UpdateAssignmentInput = z.infer<
  typeof updateAssignmentSchema
>;
