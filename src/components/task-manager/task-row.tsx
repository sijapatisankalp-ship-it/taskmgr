"use client";

import * as React from "react";
import { CalendarDays, Check, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  dueTone,
  formatDueLabel,
} from "@/lib/task-utils";
import type { Category, Task } from "@/lib/task-types";

interface TaskRowProps {
  task: Task;
  category?: Category;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  compact?: boolean;
}

export function TaskRow({
  task,
  category,
  onToggle,
  onEdit,
  onDelete,
  compact = false,
}: TaskRowProps) {
  const completed = task.status === "completed";
  const tone = dueTone(task);
  const dotColor = completed
    ? "bg-emerald-500"
    : tone === "overdue"
      ? "bg-rose-500"
      : tone === "today"
        ? "bg-amber-500"
        : "bg-slate-300";

  return (
    <div className="group relative flex items-start gap-3 overflow-hidden rounded-xl border border-border bg-card p-4 transition-colors hover:border-slate-300 hover:bg-slate-50/60">
      <span
        aria-hidden
        className={cn("absolute inset-y-0 left-0 w-1", dotColor)}
      />
      <Checkbox
        checked={completed}
        onCheckedChange={() => onToggle(task.id)}
        aria-label={completed ? "Reopen task" : "Mark task complete"}
        className="mt-0.5 size-[18px]"
      />
      <div className="min-w-0 flex-1 pl-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="task-title"
            className={cn(
              "text-sm font-medium text-foreground",
              completed && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </span>
          {!completed && tone === "overdue" ? (
            <span className="text-xs font-medium text-rose-600">
              Overdue
            </span>
          ) : null}
          {!completed && tone === "today" ? (
            <span className="text-xs font-medium text-amber-600">Due today</span>
          ) : null}
        </div>

        {!compact && task.description ? (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {task.description}
          </p>
        ) : null}

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" />
            {formatDueLabel(task)}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
              PRIORITY_CLASS[task.priority],
            )}
          >
            {PRIORITY_LABEL[task.priority]}
          </span>
          {category ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              {category.name}
            </span>
          ) : null}
          {completed ? (
            <span className="inline-flex items-center gap-1 text-emerald-600">
              <Check className="size-3.5" />
              Completed
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-rose-600"
          onClick={() => onDelete(task)}
          aria-label={`Delete ${task.title}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}
