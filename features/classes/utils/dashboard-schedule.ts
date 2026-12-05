
import type { ScheduleSlot } from "@/types/dashboard";

interface ScheduledClass {
  id: string;
  name: string;
  meetingDays: string[];
  startTime: string;
  endTime: string;
  location: string | null;
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function buildTodaySchedule(
  classes: ScheduledClass[],
  timeZone: string,
  now: Date = new Date(),
): ScheduleSlot[] {
  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone,
  }).format(now);

  const currentTime = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(now);

  const todayClasses = classes
    .filter((classItem) =>
      classItem.meetingDays.includes(today),
    )
    .sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    );

  const nextClass = todayClasses.find(
    (classItem) =>
      classItem.startTime.slice(0, 5) >= currentTime,
  );

  return todayClasses.map((classItem) => ({
    id: classItem.id,
    title: classItem.name,
    courseCode: "",
    timeLabel: `${formatTime(classItem.startTime)} – ${formatTime(classItem.endTime)}`,
    locationOrMode:
      classItem.location || "Location not specified",
    isNext: classItem.id === nextClass?.id,
  }));
}
