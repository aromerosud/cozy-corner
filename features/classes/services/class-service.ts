import { and, eq, exists } from "drizzle-orm";
import { getDb } from "@/src/db";
import { assignments, classes, notes } from "@/src/db/schema";

export async function deleteClass(userId: string, classId: string) {
  const db = getDb();

  const ownedClass = db
    .select({ id: classes.id })
    .from(classes)
    .where(and(eq(classes.id, classId), eq(classes.userId, userId)));

  const deleteClassNotes = db
    .delete(notes)
    .where(
      and(
        eq(notes.classId, classId),
        eq(notes.userId, userId),
        eq(notes.kind, "class"),
        exists(ownedClass),
      ),
    );

  const detachAssignments = db
    .update(assignments)
    .set({ classId: null })
    .where(
      and(
        eq(assignments.classId, classId),
        eq(assignments.userId, userId),
        exists(ownedClass),
      ),
    );

  const removeClass = db
    .delete(classes)
    .where(and(eq(classes.id, classId), eq(classes.userId, userId)))
    .returning({ id: classes.id });

  const results = await db.batch([
    deleteClassNotes,
    detachAssignments,
    removeClass,
  ]);

  return results[2].length > 0;
}
