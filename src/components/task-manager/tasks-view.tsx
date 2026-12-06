"use client";

import * as React from "react";
import { TaskList } from "@/components/task-manager/task-list";
import type { Category, Task } from "@/lib/task-types";

interface TasksViewProps {
  tasks: Task[];
  categories: Category[];
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: React.ReactNode;
  title: string;
  description: string;
  count?: number;
}

export function TasksView({
  tasks,
  categories,
  onToggle,
  onEdit,
  onDelete,
  emptyTitle,
  emptyDescription,
  emptyAction,
  title,
  description,
  count,
}: TasksViewProps) {
  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2
          data-testid="view-title"
          className="text-lg font-semibold tracking-tight text-foreground"
        >
          {title}
          {typeof count === "number" ? (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {count}
            </span>
          ) : null}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>

      <TaskList
        tasks={tasks}
        categories={categories}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        emptyAction={emptyAction}
      />
    </section>
  );
}
