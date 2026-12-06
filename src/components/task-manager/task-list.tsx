"use client";

import * as React from "react";
import { Inbox } from "lucide-react";
import { TaskRow } from "@/components/task-manager/task-row";
import { EmptyState } from "@/components/task-manager/empty-state";
import type { Category, Task } from "@/lib/task-types";

interface TaskListProps {
  tasks: Task[];
  categories: Category[];
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
}

export function TaskList({
  tasks,
  categories,
  onToggle,
  onEdit,
  onDelete,
  emptyTitle = "No tasks here",
  emptyDescription = "Tasks you add will show up here.",
  emptyAction,
}: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={<Inbox />}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-2">
      {tasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          category={categoryMap.get(task.categoryId)}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
