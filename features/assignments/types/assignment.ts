
export interface Assignment {
  id: string;
  classId: string | null;
  className: string | null;
  title: string;
  description: string | null;
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
}

export interface AssignmentClassOption {
  id: string;
  name: string;
}

export interface AssignmentFormValues {
  title: string;
  classId: string;
  description: string;
  dueDate: string;
}

export interface AssignmentValidationErrors {
  title?: string[];
  classId?: string[];
  description?: string[];
  dueDate?: string[];
  completed?: string[];
}

export interface AssignmentApiError {
  error: string;
  details?: {
    formErrors: string[];
    fieldErrors: AssignmentValidationErrors;
  };
}

export type AssignmentFilter =
  | "all"
  | "pending"
  | "completed";