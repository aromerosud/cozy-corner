
import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";

import {
  getAssignmentById,
  updateAssignment,
  deleteAssignment,
  InvalidAssignmentClassError,
} from "@/features/assignments/services/assignment-service";

import {
  assignmentIdSchema,
  updateAssignmentSchema,
} from "@/src/lib/validations/assignments";

type RouteContext = {
  params: Promise<{
    assignmentId: string;
  }>;
};

// GET /api/v1/assignments/:assignmentId
export async function GET(
  _request: Request,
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

    const { assignmentId } = await params;

    if (!assignmentIdSchema.safeParse(assignmentId).success) {
      return NextResponse.json(
        { error: "Invalid assignment ID." },
        { status: 400 },
      );
    }

    const assignment = await getAssignmentById(
      userId,
      assignmentId,
    );

    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(assignment, {
      status: 200,
    });
  } catch (error) {
    console.error("Failed to retrieve assignment:", error);

    return NextResponse.json(
      { error: "Unable to retrieve assignment. Please try again." },
      { status: 500 },
    );
  }
}

// PATCH /api/v1/assignments/:assignmentId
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

    const { assignmentId } = await params;

    if (!assignmentIdSchema.safeParse(assignmentId).success) {
      return NextResponse.json(
        { error: "Invalid assignment ID." },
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

    const result = updateAssignmentSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Please correct the invalid assignment fields.",
          details: z.flattenError(result.error),
        },
        { status: 400 },
      );
    }

    const assignment = await updateAssignment(
      userId,
      assignmentId,
      result.data,
    );

    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(assignment, {
      status: 200,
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

    console.error("Failed to update assignment:", error);

    return NextResponse.json(
      { error: "Unable to update assignment. Please try again." },
      { status: 500 },
    );
  }
}

// DELETE /api/v1/assignments/:assignmentId
export async function DELETE(
  _request: Request,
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

    const { assignmentId } = await params;

    if (!assignmentIdSchema.safeParse(assignmentId).success) {
      return NextResponse.json(
        { error: "Invalid assignment ID." },
        { status: 400 },
      );
    }

    const deletedAssignment = await deleteAssignment(
      userId,
      assignmentId,
    );

    if (!deletedAssignment) {
      return NextResponse.json(
        { error: "Assignment not found." },
        { status: 404 },
      );
    }

    return new NextResponse(null, {
      status: 204,
    });
  } catch (error) {
    console.error("Failed to delete assignment:", error);

    return NextResponse.json(
      { error: "Unable to delete assignment. Please try again." },
      { status: 500 },
    );
  }
}
