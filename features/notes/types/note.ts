export type NoteKind = "class" | "quick";

export interface Note {
  id: string;
  kind: NoteKind;
  classId: string | null;
  className: string | null;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteClassOption {
  id: string;
  name: string;
}

export interface NoteFormValues {
  kind: NoteKind;
  classId: string | null;
  title: string;
  content: string;
}

export interface NoteFieldErrors {
  kind?: string[];
  classId?: string[];
  title?: string[];
  content?: string[];
}