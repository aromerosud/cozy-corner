import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";

import {
  getNotes,
  createNote,
  InvalidNoteClassError,
} from "@/features/notes/services/note-service";

import {
  createNoteSchema,
  noteFiltersSchema,
  noteKindSchema,
} from "@/src/lib/validations/notes";

// GET /api/v1/notes
export async function GET(request: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    if (
  searchParams.getAll("kind").length > 1 ||
  searchParams.getAll("classId").length > 1
) {
  return NextResponse.json(
    { error: "Note filters cannot be repeated." },
    { status: 400 },
  );
}

    const result = noteFiltersSchema.safeParse({
      kind: searchParams.get("kind") ?? undefined,
      classId: searchParams.get("classId") ?? undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Invalid note filters.",
          details: z.flattenError(result.error),
        },
        { status: 400 },
      );
    }

    const notes = await getNotes(userId, result.data);

    return NextResponse.json(notes, { status: 200 });
  } catch (error) {
    console.error("Failed to retrieve notes:", error);

    return NextResponse.json(
      { error: "Unable to retrieve notes. Please try again." },
      { status: 500 },
    );
  }
}

// POST /api/v1/notes
export async function POST(request: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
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

    const { searchParams } = new URL(request.url);
const kindParams = searchParams.getAll("kind");

if (kindParams.length > 1) {
  return NextResponse.json(
    { error: "The kind parameter cannot be repeated." },
    { status: 400 },
  );
}

let noteInput = body;

if (kindParams.length === 1) {
  const queryKind = noteKindSchema.safeParse(kindParams[0]);

  if (!queryKind.success) {
    return NextResponse.json(
      {
        error: "Invalid note kind.",
        details: {
          formErrors: [],
          fieldErrors: {
            kind: ["Note kind must be class or quick."],
          },
        },
      },
      { status: 400 },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 },
    );
  }

  if ("kind" in body && body.kind !== queryKind.data) {
    return NextResponse.json(
      {
        error: "Conflicting note kinds.",
        details: {
          formErrors: [],
          fieldErrors: {
            kind: ["Query and body note kinds must match."],
          },
        },
      },
      { status: 400 },
    );
  }

  noteInput = {
    ...body,
    kind: queryKind.data,
  };
}

const result = createNoteSchema.safeParse(noteInput);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Please correct the invalid note fields.",
          details: z.flattenError(result.error),
        },
        { status: 400 },
      );
    }

    const note = await createNote(userId, result.data);

    if (!note) {
      return NextResponse.json(
        { error: "Unable to retrieve the created note." },
        { status: 500 },
      );
    }

    return NextResponse.json(note, {
      status: 201,
      headers: {
        Location: `/api/v1/notes/${note.id}`,
      },
    });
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

    console.error("Failed to create note:", error);

    return NextResponse.json(
      { error: "Unable to create note. Please try again." },
      { status: 500 },
    );
  }
}