
import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";

import {
  getAssignments,
  createAssignment,
  InvalidAssignmentClassError,
} from "@/features/assignments/services/assignment-service";

import {
  createAssignmentSchema,
} from "@/src/lib/validations/assignments";

// GET /api/v1/assignments
export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const assignments = await getAssignments(userId);

    return NextResponse.json(assignments, {
      status: 200,
    });
  } catch (error) {
    console.error("Failed to retrieve assignments:", error);

    return NextResponse.json(
      { error: "Unable to retrieve assignments. Please try again." },
      { status: 500 },
    );
  }
}

// POST /api/v1/assignments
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

    const result = createAssignmentSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Please correct the invalid assignment fields.",
          details: z.flattenError(result.error),
        },
        { status: 400 },
      );
    }

    const assignment = await createAssignment(
      userId,
      result.data,
    );

    if (!assignment) {
      return NextResponse.json(
        { error: "Unable to retrieve the created assignment." },
        { status: 500 },
      );
    }

    return NextResponse.json(assignment, {
      status: 201,
      headers: {
        Location: `/api/v1/assignments/${assignment.id}`,
      },
    });
  } catch (error) {
    if (error instanceof InvalidAssignmentClassError) {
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

    console.error("Failed to create assignment:", error);

    return NextResponse.json(
      { error: "Unable to create assignment. Please try again." },
      { status: 500 },
    );
  }
}
