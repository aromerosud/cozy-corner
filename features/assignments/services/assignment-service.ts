
import { and, asc, desc, eq, sql } from "drizzle-orm";

import { getDb } from "@/src/db";
import { assignments, classes } from "@/src/db/schema";

import type {
  CreateAssignmentInput,
  UpdateAssignmentInput,
} from "@/src/lib/validations/assignments";

export class InvalidAssignmentClassError extends Error {
  constructor() {
    super("Please select a class that belongs to your account.");
    this.name = "InvalidAssignmentClassError";
  }
}

// Verify that the selected class belongs to the student.
async function verifyClassOwnership(
  userId: string,
  classId: string,
) {
  const db = getDb();

  const [ownedClass] = await db
    .select({ id: classes.id })
    .from(classes)
    .where(
      and(
        eq(classes.id, classId),
        eq(classes.userId, userId),
      ),
    )
    .limit(1);

  if (!ownedClass) {
    throw new InvalidAssignmentClassError();
  }
}

// Retrieve all assignments belonging to a student.
export async function getAssignments(userId: string) {
  const db = getDb();

  return db
    .select({
      id: assignments.id,
      classId: assignments.classId,
      className: classes.name,
      title: assignments.title,
      description: assignments.description,
      dueDate: assignments.dueDate,
      completed: assignments.completed,
      createdAt: assignments.createdAt,
    })
    .from(assignments)
    .leftJoin(
      classes,
      and(
        eq(assignments.classId, classes.id),
        eq(assignments.userId, classes.userId),
      ),
    )
    .where(eq(assignments.userId, userId))
    .orderBy(
      asc(assignments.completed),
      sql`${assignments.dueDate} ASC NULLS LAST`,
      desc(assignments.createdAt),
    );
}

// Retrieve one assignment belonging to a student.
export async function getAssignmentById(
  userId: string,
  assignmentId: string,
) {
  const db = getDb();

  const [assignment] = await db
    .select({
      id: assignments.id,
      classId: assignments.classId,
      className: classes.name,
      title: assignments.title,
      description: assignments.description,
      dueDate: assignments.dueDate,
      completed: assignments.completed,
      createdAt: assignments.createdAt,
    })
    .from(assignments)
    .leftJoin(
      classes,
      and(
        eq(assignments.classId, classes.id),
        eq(assignments.userId, classes.userId),
      ),
    )
    .where(
      and(
        eq(assignments.id, assignmentId),
        eq(assignments.userId, userId),
      ),
    )
    .limit(1);

  return assignment ?? null;
}

// Create an assignment with an incomplete status.
export async function createAssignment(
  userId: string,
  input: CreateAssignmentInput,
) {
  const db = getDb();

  if (input.classId) {
    await verifyClassOwnership(userId, input.classId);
  }

  const [assignment] = await db
    .insert(assignments)
    .values({
      userId,
      title: input.title,
      classId: input.classId ?? null,
      description: input.description ?? null,
      dueDate: input.dueDate
        ? new Date(input.dueDate)
        : null,
      completed: false,
    })
    .returning({ id: assignments.id });

  return getAssignmentById(userId, assignment.id);
}

// Update an existing assignment owned by the student.
export async function updateAssignment(
  userId: string,
  assignmentId: string,
  input: UpdateAssignmentInput,
) {
  const db = getDb();

  const existingAssignment = await getAssignmentById(
    userId,
    assignmentId,
  );

  if (!existingAssignment) {
    return null;
  }

  if (input.classId) {
    await verifyClassOwnership(userId, input.classId);
  }

  const [updatedAssignment] = await db
    .update(assignments)
    .set({
      title: input.title,
      classId: input.classId,
      description: input.description,
      completed: input.completed,
      dueDate:
        input.dueDate === undefined
          ? undefined
          : input.dueDate === null
            ? null
            : new Date(input.dueDate),
    })
    .where(
      and(
        eq(assignments.id, assignmentId),
        eq(assignments.userId, userId),
      ),
    )
    .returning({ id: assignments.id });

  if (!updatedAssignment) {
    return null;
  }

  return getAssignmentById(userId, updatedAssignment.id);
}

// Delete an assignment owned by the student.
export async function deleteAssignment(
  userId: string,
  assignmentId: string,
) {
  const db = getDb();

  const [deletedAssignment] = await db
    .delete(assignments)
    .where(
      and(
        eq(assignments.id, assignmentId),
        eq(assignments.userId, userId),
      ),
    )
    .returning({ id: assignments.id });

  return deletedAssignment ?? null;
}

// Retrieve class options for the assignment form.
export async function getAssignmentClassOptions(
  userId: string,
) {
  const db = getDb();

  return db
    .select({
      id: classes.id,
      name: classes.name,
    })
    .from(classes)
    .where(eq(classes.userId, userId))
    .orderBy(asc(classes.name));
}
