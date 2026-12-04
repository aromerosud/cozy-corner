import { and, asc, desc, eq, sql } from "drizzle-orm";

import { getDb } from "@/src/db";
import { assignments, classes } from "@/src/db/schema";
import type {
  CalendarAssignmentItem,
  CalendarClassItem,
  CalendarData,
  WeekdayName,
} from "@/features/calendar/types/calendar";

const VALID_WEEKDAYS = new Set<string>([
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
]);

function normalizeMeetingDays(days: string[]): WeekdayName[] {
  return days.filter((day): day is WeekdayName => VALID_WEEKDAYS.has(day));
}

export async function getCalendarData(userId: string): Promise<CalendarData> {
  const db = getDb();

  const [classRows, assignmentRows] = await Promise.all([
    db
      .select({
        id: classes.id,
        name: classes.name,
        meetingDays: classes.meetingDays,
        startTime: classes.startTime,
        endTime: classes.endTime,
        location: classes.location,
        color: classes.color,
      })
      .from(classes)
      .where(eq(classes.userId, userId))
      .orderBy(asc(classes.startTime), asc(classes.name)),
    db
      .select({
        id: assignments.id,
        classId: assignments.classId,
        className: classes.name,
        classColor: classes.color,
        title: assignments.title,
        description: assignments.description,
        dueDate: assignments.dueDate,
        completed: assignments.completed,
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
      ),
  ]);

  const calendarClasses: CalendarClassItem[] = classRows.map((row) => ({
    id: row.id,
    name: row.name,
    meetingDays: normalizeMeetingDays(row.meetingDays),
    startTime: row.startTime,
    endTime: row.endTime,
    location: row.location,
    color: row.color,
  }));

  const datedAssignments: CalendarAssignmentItem[] = [];
  const undatedAssignments: CalendarAssignmentItem[] = [];

  for (const row of assignmentRows) {
    const item: CalendarAssignmentItem = {
      id: row.id,
      classId: row.classId,
      className: row.className,
      classColor: row.classColor,
      title: row.title,
      description: row.description,
      dueDate: row.dueDate ? row.dueDate.toISOString() : null,
      completed: row.completed,
    };

    if (item.dueDate) {
      datedAssignments.push(item);
    } else {
      undatedAssignments.push(item);
    }
  }

  return {
    classes: calendarClasses,
    datedAssignments,
    undatedAssignments,
  };
}
