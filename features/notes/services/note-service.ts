import { and, asc, desc, eq } from "drizzle-orm";

import { getDb } from "@/src/db";
import { notes, classes } from "@/src/db/schema";

import {
  noteAssociationSchema,
  type CreateNoteInput,
  type UpdateNoteInput,
  type NoteFilters,
} from "@/src/lib/validations/notes";

export class InvalidNoteClassError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidNoteClassError";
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
    throw new InvalidNoteClassError(
      "Please select a class that belongs to your account.",
    );
  }
}

// Shared fields returned by note queries.
const noteSelection = {
  id: notes.id,
  kind: notes.kind,
  classId: notes.classId,
  className: classes.name,
  title: notes.title,
  content: notes.content,
  createdAt: notes.createdAt,
  updatedAt: notes.updatedAt,
};

// Retrieve notes belonging to a student.
export async function getNotes(
  userId: string,
  filters: NoteFilters = {},
) {
  const db = getDb();

  return db
    .select(noteSelection)
    .from(notes)
    .leftJoin(
      classes,
      and(
        eq(notes.classId, classes.id),
        eq(notes.userId, classes.userId),
      ),
    )
    .where(
      and(
        eq(notes.userId, userId),
        filters.kind
          ? eq(notes.kind, filters.kind)
          : undefined,
        filters.classId
          ? eq(notes.classId, filters.classId)
          : undefined,
      ),
    )
    .orderBy(
      desc(notes.updatedAt),
      desc(notes.createdAt),
    );
}

// Retrieve a single note owned by the student.
export async function getNoteById(
  userId: string,
  noteId: string,
) {
  const db = getDb();

  const [note] = await db
    .select(noteSelection)
    .from(notes)
    .leftJoin(
      classes,
      and(
        eq(notes.classId, classes.id),
        eq(notes.userId, classes.userId),
      ),
    )
    .where(
      and(
        eq(notes.id, noteId),
        eq(notes.userId, userId),
      ),
    )
    .limit(1);

  return note ?? null;
}

// Create a class or quick note.
export async function createNote(
  userId: string,
  input: CreateNoteInput,
) {
  const db = getDb();

  if (input.classId) {
    await verifyClassOwnership(userId, input.classId);
  }

  const [note] = await db
    .insert(notes)
    .values({
      userId,
      kind: input.kind,
      title: input.title,
      content: input.content,
      classId: input.classId ?? null,
    })
    .returning({ id: notes.id });

  return getNoteById(userId, note.id);
}

// Update an existing note owned by the student.
export async function updateNote(
  userId: string,
  noteId: string,
  input: UpdateNoteInput,
) {
  const db = getDb();

  const existingNote = await getNoteById(
    userId,
    noteId,
  );

  if (!existingNote) {
    return null;
  }

  // Preserve the existing association unless explicitly changed.
  const nextKind = input.kind ?? existingNote.kind;

  const nextClassId =
    input.classId === undefined
      ? existingNote.classId
      : input.classId;

  // Validate the resulting note association.
  const association = noteAssociationSchema.safeParse({
    kind: nextKind,
    classId: nextClassId,
  });

  if (!association.success) {
    throw new InvalidNoteClassError(
      association.error.issues[0]?.message ??
        "Invalid note class association.",
    );
  }

  if (nextClassId) {
    await verifyClassOwnership(userId, nextClassId);
  }

  const [updatedNote] = await db
    .update(notes)
    .set({
      title: input.title,
      content: input.content,
      kind: input.kind,
      classId: input.classId,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(notes.id, noteId),
        eq(notes.userId, userId),
      ),
    )
    .returning({ id: notes.id });

  if (!updatedNote) {
    return null;
  }

  return getNoteById(userId, updatedNote.id);
}

// Delete a note owned by the student.
export async function deleteNote(
  userId: string,
  noteId: string,
) {
  const db = getDb();

  const [deletedNote] = await db
    .delete(notes)
    .where(
      and(
        eq(notes.id, noteId),
        eq(notes.userId, userId),
      ),
    )
    .returning({ id: notes.id });

  return deletedNote ?? null;
}

// Retrieve class options for the note form.
export async function getNoteClassOptions(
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