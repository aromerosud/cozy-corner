import type { NoteKind } from "@/features/notes/types/note";

export type AssignmentStatus = "pending" | "completed";


export type NoteCategory = NoteKind;

export interface ScheduleSlot {
    id: string;
    title: string;
    courseCode: string;
    timeLabel: string;
    locationOrMode: string;
    isNext?: boolean;
}

export interface AssignmentItem {
    id: string;
    title: string;
    courseCode: string;
    dueDate: string | null;
    status: AssignmentStatus;
}

export interface NoteSummaryItem {
    id: string;
    title: string;
    excerpt: string;
    category: NoteCategory;
    className: string | null;
    updatedAt: string;
}

export interface WellnessPromptItem {
    id: string;
    label: string;
    detail: string;
    kind: "hydration" | "meal" | "break";
    enabled: boolean;
}

export interface DashboardOverviewData {
    studentName: string;
    programSummary: string;
    streakDays: number;
    schedule: ScheduleSlot[];
    assignments: AssignmentItem[];
    notes: NoteSummaryItem[];
    wellnessPrompts: WellnessPromptItem[];
}