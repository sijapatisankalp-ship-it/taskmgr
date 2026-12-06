"use client";

import * as React from "react";
import { DEFAULT_CATEGORIES } from "@/lib/task-utils";
import type { Category, Task } from "@/lib/task-types";

const TASKS_KEY = "tm.tasks.v1";
const CATEGORIES_KEY = "tm.categories.v1";

export interface TaskInput {
  title: string;
  description?: string;
  dueDate?: string;
  dueTime?: string;
  priority: Task["priority"];
  categoryId: string;
  status: Task["status"];
}

interface TaskStore {
  tasks: Task[];
  categories: Category[];
  hydrated: boolean;
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, input: TaskInput) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  addCategory: (name: string, color: string) => void;
  updateCategory: (id: string, name: string, color: string) => void;
  deleteCategory: (id: string) => void;
  clearAllData: () => void;
}

const TaskContext = React.createContext<TaskStore | null>(null);

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as T;
    return fallback;
  } catch {
    return fallback;
  }
}

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [categories, setCategories] = React.useState<Category[]>(
    DEFAULT_CATEGORIES,
  );
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setTasks(readJSON<Task[]>(TASKS_KEY, []));
    const stored = readJSON<Category[] | null>(CATEGORIES_KEY, null);
    setCategories(
      stored && stored.length > 0 ? stored : DEFAULT_CATEGORIES,
    );
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
      window.localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    } catch {
      /* storage unavailable — ignore */
    }
  }, [tasks, categories, hydrated]);

  const addTask = React.useCallback((input: TaskInput) => {
    const task: Task = {
      id: uid(),
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      dueDate: input.dueDate || undefined,
      dueTime: input.dueTime || undefined,
      priority: input.priority,
      categoryId: input.categoryId,
      status: input.status,
      createdAt: new Date().toISOString(),
      completedAt:
        input.status === "completed" ? new Date().toISOString() : undefined,
    };
    setTasks((prev) => [task, ...prev]);
  }, []);

  const updateTask = React.useCallback((id: string, input: TaskInput) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const wasCompleted = task.status === "completed";
        const isCompleted = input.status === "completed";
        let completedAt = task.completedAt;
        if (isCompleted && !wasCompleted) completedAt = new Date().toISOString();
        if (!isCompleted && wasCompleted) completedAt = undefined;
        return {
          ...task,
          title: input.title.trim(),
          description: input.description?.trim() || undefined,
          dueDate: input.dueDate || undefined,
          dueTime: input.dueTime || undefined,
          priority: input.priority,
          categoryId: input.categoryId,
          status: input.status,
          completedAt,
        };
      }),
    );
  }, []);

  const deleteTask = React.useCallback((id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  }, []);

  const toggleTask = React.useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const nextCompleted = task.status !== "completed";
        return {
          ...task,
          status: nextCompleted ? "completed" : "pending",
          completedAt: nextCompleted ? new Date().toISOString() : undefined,
        };
      }),
    );
  }, []);

  const addCategory = React.useCallback((name: string, color: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCategories((prev) => [
      ...prev,
      { id: uid(), name: trimmed, color },
    ]);
  }, []);

  const updateCategory = React.useCallback(
    (id: string, name: string, color: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setCategories((prev) =>
        prev.map((cat) =>
          cat.id === id ? { ...cat, name: trimmed, color } : cat,
        ),
      );
    },
    [],
  );

  const deleteCategory = React.useCallback(
    (id: string) => {
      setCategories((prev) => {
        const remaining = prev.filter((cat) => cat.id !== id);
        const fallback =
          remaining.find((cat) => cat.id === "cat-other") ?? remaining[0];
        if (fallback) {
          setTasks((all) =>
            all.map((task) =>
              task.categoryId === id
                ? { ...task, categoryId: fallback.id }
                : task,
            ),
          );
        }
        return remaining;
      });
    },
    [],
  );

  const clearAllData = React.useCallback(() => {
    setTasks([]);
    setCategories(DEFAULT_CATEGORIES);
  }, []);

  const value = React.useMemo<TaskStore>(
    () => ({
      tasks,
      categories,
      hydrated,
      addTask,
      updateTask,
      deleteTask,
      toggleTask,
      addCategory,
      updateCategory,
      deleteCategory,
      clearAllData,
    }),
    [
      tasks,
      categories,
      hydrated,
      addTask,
      updateTask,
      deleteTask,
      toggleTask,
      addCategory,
      updateCategory,
      deleteCategory,
      clearAllData,
    ],
  );

  return (
    <TaskContext.Provider value={value}>{children}</TaskContext.Provider>
  );
}

export function useTasks(): TaskStore {
  const ctx = React.useContext(TaskContext);
  if (!ctx) throw new Error("useTasks must be used within TaskProvider");
  return ctx;
}
