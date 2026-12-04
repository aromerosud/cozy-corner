import type {
  CalendarAssignmentItem,
  CalendarClassItem,
  CalendarDayCell,
  CalendarScheduleEvent,
  WeekdayName,
} from "@/features/calendar/types/calendar";

export const WEEKDAY_NAMES: readonly WeekdayName[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const DEFAULT_CLASS_COLOR = "#A36B49";
const DEFAULT_ASSIGNMENT_COLOR = "#7B8B6F";

const NAMED_COLORS: Record<string, string> = {
  terracotta: "#A36B49",
  sage: "#5F7A5B",
  ocean: "#3B6E9C",
  wisteria: "#7B5EA7",
  rose: "#B56576",
  honey: "#B87A28",
  espresso: "#8C4F35",
  matcha: "#6D8C3B",
};

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function resolveEventColor(
  rawColor: string | null | undefined,
  fallback: string,
): string {
  if (!rawColor) {
    return fallback;
  }

  const trimmed = rawColor.trim();
  if (HEX_COLOR_RE.test(trimmed)) {
    return trimmed;
  }

  const named = NAMED_COLORS[trimmed.toLowerCase()];
  return named ?? fallback;
}

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, offset: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

export function startOfWeek(date: Date): Date {
  const day = startOfLocalDay(date);
  return addDays(day, -day.getDay());
}

export function formatSqlTime(timeValue: string): string {
  const parts = timeValue.split(":");
  const hours = Number(parts[0]);
  const minutes = Number(parts[1] ?? "0");

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return timeValue;
  }

  const suffix = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatLocalTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "Due";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatFullDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function getConflictingClassIds(
  dayClasses: CalendarClassItem[],
): Set<string> {
  const conflicting = new Set<string>();

  for (let i = 0; i < dayClasses.length; i++) {
    for (let j = i + 1; j < dayClasses.length; j++) {
      const first = dayClasses[i];
      const second = dayClasses[j];

      if (
        first.startTime < second.endTime &&
        second.startTime < first.endTime
      ) {
        conflicting.add(first.id);
        conflicting.add(second.id);
      }
    }
  }

  return conflicting;
}

export function buildEventsForDate(
  date: Date,
  classes: CalendarClassItem[],
  datedAssignments: CalendarAssignmentItem[],
): CalendarScheduleEvent[] {
  const dateKey = toLocalDateKey(date);
  const weekday = WEEKDAY_NAMES[date.getDay()];

  const dayClasses = classes
    .filter((item) => item.meetingDays.includes(weekday))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const conflictingIds = getConflictingClassIds(dayClasses);

  const classEvents: CalendarScheduleEvent[] = dayClasses.map((item) => ({
    id: `class-${item.id}-${dateKey}`,
    sourceId: item.id,
    kind: "class",
    title: item.name,
    subtitle: item.location,
    dateKey,
    timeLabel: `${formatSqlTime(item.startTime)} – ${formatSqlTime(item.endTime)}`,
    sortKey: `0-${item.startTime}`,
    color: resolveEventColor(item.color, DEFAULT_CLASS_COLOR),
    hasConflict: conflictingIds.has(item.id),
    href: `/dashboard/notes?classId=${item.id}`,
  }));

  const assignmentEvents: CalendarScheduleEvent[] = datedAssignments
    .filter((item) => {
      if (!item.dueDate) {
        return false;
      }
      const parsed = new Date(item.dueDate);
      if (Number.isNaN(parsed.getTime())) {
        return false;
      }
      return toLocalDateKey(parsed) === dateKey;
    })
    .map((item) => {
      const parsed = new Date(item.dueDate as string);
      const hh = String(parsed.getHours()).padStart(2, "0");
      const mm = String(parsed.getMinutes()).padStart(2, "0");

      return {
        id: `assignment-${item.id}-${dateKey}`,
        sourceId: item.id,
        kind: "assignment",
        title: item.title,
        subtitle: item.className ?? "General assignment",
        dateKey,
        timeLabel: `Due ${formatLocalTime(item.dueDate as string)}`,
        sortKey: `1-${hh}:${mm}`,
        color: resolveEventColor(item.classColor, DEFAULT_ASSIGNMENT_COLOR),
        hasConflict: false,
        completed: item.completed,
        href: "/dashboard/assignments",
      };
    });

  return [...classEvents, ...assignmentEvents].sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey),
  );
}

export function buildWeekDays(
  anchorDate: Date,
  todayKey: string,
  classes: CalendarClassItem[],
  datedAssignments: CalendarAssignmentItem[],
): CalendarDayCell[] {
  const weekStart = startOfWeek(anchorDate);
  const days: CalendarDayCell[] = [];

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    const dateKey = toLocalDateKey(date);
    days.push({
      date,
      dateKey,
      inCurrentMonth: date.getMonth() === anchorDate.getMonth(),
      isToday: dateKey === todayKey,
      events: buildEventsForDate(date, classes, datedAssignments),
    });
  }

  return days;
}

export function buildMonthCells(
  anchorDate: Date,
  todayKey: string,
  classes: CalendarClassItem[],
  datedAssignments: CalendarAssignmentItem[],
): CalendarDayCell[] {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);

  const gridStart = addDays(firstOfMonth, -firstOfMonth.getDay());
  const totalDaysInMonth = lastOfMonth.getDate();
  const totalCells = Math.ceil((firstOfMonth.getDay() + totalDaysInMonth) / 7) * 7;

  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const date = addDays(gridStart, i);
    const dateKey = toLocalDateKey(date);
    cells.push({
      date,
      dateKey,
      inCurrentMonth: date.getMonth() === month,
      isToday: dateKey === todayKey,
      events: buildEventsForDate(date, classes, datedAssignments),
    });
  }

  return cells;
}

export interface YearMonthSummary {
  monthIndex: number;
  monthName: string;
  classSessions: number;
  assignmentsDue: number;
  conflictDays: number;
}

export function buildYearSummary(
  year: number,
  classes: CalendarClassItem[],
  datedAssignments: CalendarAssignmentItem[],
): YearMonthSummary[] {
  return MONTH_NAMES.map((monthName, monthIndex) => {
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    let classSessions = 0;
    let assignmentsDue = 0;
    let conflictDays = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, monthIndex, day);
      const events = buildEventsForDate(date, classes, datedAssignments);

      let hasDayConflict = false;
      for (const event of events) {
        if (event.kind === "class") {
          classSessions += 1;
          if (event.hasConflict) {
            hasDayConflict = true;
          }
        } else {
          assignmentsDue += 1;
        }
      }

      if (hasDayConflict) {
        conflictDays += 1;
      }
    }

    return {
      monthIndex,
      monthName,
      classSessions,
      assignmentsDue,
      conflictDays,
    };
  });
}
