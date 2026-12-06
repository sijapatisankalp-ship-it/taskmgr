import type { Category, Priority, Task, TaskStatus } from "./task-types";

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-academic", name: "Academic", color: "#6366f1" },
  { id: "cat-personal", name: "Personal", color: "#10b981" },
  { id: "cat-work", name: "Work", color: "#f59e0b" },
  { id: "cat-projects", name: "Projects", color: "#ec4899" },
  { id: "cat-other", name: "Other", color: "#64748b" },
];

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const PRIORITY_CLASS: Record<Priority, string> = {
  low: "bg-slate-100 text-slate-600 ring-slate-200",
  medium: "bg-amber-100 text-amber-700 ring-amber-200",
  high: "bg-rose-100 text-rose-700 ring-rose-200",
};

export const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: "Pending",
  completed: "Completed",
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayKey(now: Date = new Date()): string {
  return toDateKey(now);
}

/** Parses a "YYYY-MM-DD" key into a local Date at midnight. */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function daysFromToday(key: string, now: Date = new Date()): number {
  const target = parseDateKey(key).getTime();
  const base = parseDateKey(todayKey(now)).getTime();
  return Math.round((target - base) / 86_400_000);
}

/**
 * A task is overdue when its due date (with time, if any) is in the past.
 * A task due today without a specific time is not overdue until the day ends.
 */
export function isOverdue(task: Task, now: Date = new Date()): boolean {
  if (task.status === "completed" || !task.dueDate) return false;
  if (task.dueDate === todayKey(now)) {
    if (!task.dueTime) return false;
    return new Date(`${task.dueDate}T${task.dueTime}`).getTime() < now.getTime();
  }
  const due = task.dueTime
    ? new Date(`${task.dueDate}T${task.dueTime}`)
    : parseDateKey(task.dueDate);
  return due.getTime() < now.getTime();
}

export function isToday(task: Task, now: Date = new Date()): boolean {
  return task.dueDate === todayKey(now);
}

export function isUpcoming(task: Task, now: Date = new Date()): boolean {
  if (!task.dueDate) return false;
  return daysFromToday(task.dueDate, now) > 0;
}

export type DueTone = "overdue" | "today" | "upcoming" | "none";

export function dueTone(task: Task, now: Date = new Date()): DueTone {
  if (task.status === "completed") return "none";
  if (isOverdue(task, now)) return "overdue";
  if (isToday(task, now)) return "today";
  if (isUpcoming(task, now)) return "upcoming";
  return "none";
}

export const DUE_TONE_CLASS: Record<DueTone, string> = {
  overdue: "bg-rose-500",
  today: "bg-amber-500",
  upcoming: "bg-slate-300",
  none: "bg-emerald-500",
};

export function formatDueLabel(task: Task, now: Date = new Date()): string {
  if (!task.dueDate) return "No due date";
  const diff = daysFromToday(task.dueDate, now);
  const time = task.dueTime ? ` · ${task.dueTime}` : "";
  if (diff === 0) return `Today${time}`;
  if (diff === 1) return `Tomorrow${time}`;
  if (diff === -1) return `Yesterday${time}`;
  if (diff < 0) return `${Math.abs(diff)} days overdue`;
  if (diff < 7) return `In ${diff} days${time}`;
  return `${parseDateKey(task.dueDate).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}${time}`;
}

export function formatFullDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return "Working late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export interface Stats {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
}

export function computeStats(tasks: Task[], now: Date = new Date()): Stats {
  const pending = tasks.filter((t) => t.status === "pending");
  return {
    total: tasks.length,
    pending: pending.length,
    completed: tasks.length - pending.length,
    overdue: pending.filter((t) => isOverdue(t, now)).length,
  };
}

export interface DayProgress {
  key: string;
  label: string;
  completed: number;
  created: number;
}

/** Progress for the last 7 days (including today), oldest first. */
export function weeklyProgress(tasks: Task[], now: Date = new Date()): DayProgress[] {
  const days: DayProgress[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push({
      key: toDateKey(d),
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      completed: 0,
      created: 0,
    });
  }
  const index = new Map(days.map((d) => [d.key, d]));
  for (const task of tasks) {
    if (!task.completedAt) {
      const createdKey = task.createdAt.slice(0, 10);
      const entry = index.get(createdKey);
      if (entry) entry.created += 1;
    }
    const completedKey = task.completedAt?.slice(0, 10);
    if (completedKey) {
      const entry = index.get(completedKey);
      if (entry) entry.completed += 1;
    }
  }
  return days;
}

export function filterTasks(
  tasks: Task[],
  filters: {
    search: string;
    categoryId: string;
    priority: Priority | "all";
    status: TaskStatus | "all";
  },
): Task[] {
  const query = filters.search.trim().toLowerCase();
  return tasks.filter((task) => {
    if (query && !task.title.toLowerCase().includes(query)) return false;
    if (filters.categoryId !== "all" && task.categoryId !== filters.categoryId)
      return false;
    if (filters.priority !== "all" && task.priority !== filters.priority)
      return false;
    if (filters.status !== "all" && task.status !== filters.status) return false;
    return true;
  });
}

export function sortTasks(tasks: Task[], sort: "dueDate" | "createdAt"): Task[] {
  return [...tasks].sort((a, b) => {
    if (sort === "createdAt") {
      return b.createdAt.localeCompare(a.createdAt);
    }
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    const av = `${a.dueDate}T${a.dueTime ?? "23:59"}`;
    const bv = `${b.dueDate}T${b.dueTime ?? "23:59"}`;
    return av.localeCompare(bv);
  });
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function tasksToCsv(tasks: Task[], categories: Category[]): string {
  const nameOf = new Map(categories.map((c) => [c.id, c.name]));
  const header = [
    "Title",
    "Description",
    "Due Date",
    "Due Time",
    "Priority",
    "Category",
    "Status",
    "Created At",
    "Completed At",
  ];
  const rows = tasks.map((task) =>
    [
      task.title,
      task.description ?? "",
      task.dueDate ?? "",
      task.dueTime ?? "",
      PRIORITY_LABEL[task.priority],
      nameOf.get(task.categoryId) ?? "Other",
      STATUS_LABEL[task.status],
      task.createdAt,
      task.completedAt ?? "",
    ]
      .map((cell) => escapeCsv(cell))
      .join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
