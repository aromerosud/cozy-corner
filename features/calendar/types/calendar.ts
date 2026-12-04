export type CalendarViewMode = "day" | "week" | "month" | "year";

export type CalendarLayoutMode = "grid" | "list";

export type CalendarItemKind = "class" | "assignment";

export type WeekdayName =
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

export interface CalendarClassItem {
  id: string;
  name: string;
  meetingDays: WeekdayName[];
  startTime: string;
  endTime: string;
  location: string | null;
  color: string | null;
}

export interface CalendarAssignmentItem {
  id: string;
  classId: string | null;
  className: string | null;
  classColor: string | null;
  title: string;
  description: string | null;
  dueDate: string | null;
  completed: boolean;
}

export interface CalendarData {
  classes: CalendarClassItem[];
  datedAssignments: CalendarAssignmentItem[];
  undatedAssignments: CalendarAssignmentItem[];
}

export interface CalendarScheduleEvent {
  id: string;
  sourceId: string;
  kind: CalendarItemKind;
  title: string;
  subtitle: string | null;
  dateKey: string;
  timeLabel: string;
  sortKey: string;
  color: string;
  hasConflict: boolean;
  completed?: boolean;
  href: string;
}

export interface CalendarDayCell {
  date: Date;
  dateKey: string;
  inCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarScheduleEvent[];
}
