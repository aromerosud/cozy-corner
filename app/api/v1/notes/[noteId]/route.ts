import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";

import {
  getNoteById,
  updateNote,
  deleteNote,
  InvalidNoteClassError,
} from "@/features/notes/services/note-service";

import {
  noteIdSchema,
  updateNoteSchema,
} from "@/src/lib/validations/notes";

type RouteContext = {
  params: Promise<{ noteId: string }>;
};

// GET /api/v1/notes/{noteId}
export async function GET(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const { noteId } = await params;

    if (!noteIdSchema.safeParse(noteId).success) {
      return NextResponse.json(
        { error: "Invalid note ID." },
        { status: 400 },
      );
    }

    const note = await getNoteById(userId, noteId);

    if (!note) {
      return NextResponse.json(
        { error: "Note not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(note, { status: 200 });
  } catch (error) {
    console.error("Failed to retrieve note:", error);

    return NextResponse.json(
      { error: "Unable to retrieve note." },
      { status: 500 },
    );
  }
}

// PATCH /api/v1/notes/{noteId}
export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const { noteId } = await params;

    if (!noteIdSchema.safeParse(noteId).success) {
      return NextResponse.json(
        { error: "Invalid note ID." },
        { status: 400 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    }

    const result = updateNoteSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Please correct the invalid note fields.",
          details: z.flattenError(result.error),
        },
        { status: 400 },
      );
    }

    const note = await updateNote(
      userId,
      noteId,
      result.data,
    );

    if (!note) {
      return NextResponse.json(
        { error: "Note not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(note, { status: 200 });
  } catch (error) {
    if (error instanceof InvalidNoteClassError) {
      return NextResponse.json(
        {
          error: error.message,
          details: {
            formErrors: [],
            fieldErrors: {
              classId: [error.message],
            },
          },
        },
        { status: 400 },
      );
    }

    console.error("Failed to update note:", error);

    return NextResponse.json(
      { error: "Unable to update note." },
      { status: 500 },
    );
  }
}

// DELETE /api/v1/notes/{noteId}
export async function DELETE(
  request: Request,
  { params }: RouteContext,
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const { noteId } = await params;

    if (!noteIdSchema.safeParse(noteId).success) {
      return NextResponse.json(
        { error: "Invalid note ID." },
        { status: 400 },
      );
    }

    const deletedNote = await deleteNote(userId, noteId);

    if (!deletedNote) {
      return NextResponse.json(
        { error: "Note not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { message: "Note deleted successfully." },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to delete note:", error);

    return NextResponse.json(
      { error: "Unable to delete note." },
      { status: 500 },
    );
  }
}