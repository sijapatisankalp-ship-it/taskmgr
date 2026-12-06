export type Priority = "low" | "medium" | "high";

export type TaskStatus = "pending" | "completed";

export interface Task {
  id: string;
  title: string;
  description?: string;
  /** ISO date string, e.g. "2026-12-06" */
  dueDate?: string;
  /** 24h time string, e.g. "09:30" */
  dueTime?: string;
  priority: Priority;
  categoryId: string;
  status: TaskStatus;
  createdAt: string;
  completedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export type ViewKey =
  | "dashboard"
  | "tasks"
  | "today"
  | "upcoming"
  | "completed"
  | "categories";

export type SortKey = "dueDate" | "createdAt";

export interface Filters {
  search: string;
  categoryId: string;
  priority: Priority | "all";
  status: TaskStatus | "all";
  sort: SortKey;
}
