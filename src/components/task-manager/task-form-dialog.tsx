"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category, Priority, Task, TaskStatus } from "@/lib/task-types";
import { PRIORITY_LABEL, STATUS_LABEL } from "@/lib/task-utils";

export interface TaskFormValues {
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  priority: Priority;
  categoryId: string;
  status: TaskStatus;
}

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
  categories: Category[];
  onSubmit: (values: TaskFormValues) => void;
}

const emptyValues = (categoryId: string): TaskFormValues => ({
  title: "",
  description: "",
  dueDate: "",
  dueTime: "",
  priority: "medium",
  categoryId,
  status: "pending",
});

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  categories,
  onSubmit,
}: TaskFormDialogProps) {
  const [values, setValues] = React.useState<TaskFormValues>(
    emptyValues(categories[0]?.id ?? ""),
  );
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (task) {
      setValues({
        title: task.title,
        description: task.description ?? "",
        dueDate: task.dueDate ?? "",
        dueTime: task.dueTime ?? "",
        priority: task.priority,
        categoryId: task.categoryId,
        status: task.status,
      });
    } else {
      setValues(emptyValues(categories[0]?.id ?? ""));
    }
  }, [open, task, categories]);

  const update = <K extends keyof TaskFormValues>(
    key: K,
    value: TaskFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (key === "title" && value.trim()) setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!values.title.trim()) {
      setError("A task title is required.");
      return;
    }
    if (!values.categoryId) {
      toast.error("Create a category first.");
      return;
    }
    onSubmit(values);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription>
            {task
              ? "Update the details of this task."
              : "Capture what needs to get done."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              value={values.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="e.g. Finish the project proposal"
              aria-invalid={!!error}
              autoFocus
            />
            {error ? (
              <p className="text-xs font-medium text-destructive">{error}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="task-description">
              Description{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Textarea
              id="task-description"
              value={values.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Add any extra details"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="task-due-date">Due date</Label>
              <Input
                id="task-due-date"
                type="date"
                value={values.dueDate}
                onChange={(e) => update("dueDate", e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="task-due-time">
                Due time{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="task-due-time"
                type="time"
                value={values.dueTime}
                onChange={(e) => update("dueTime", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label>Priority</Label>
              <Select
                value={values.priority}
                onValueChange={(v) => update("priority", v as Priority)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["low", "medium", "high"] as Priority[]).map((p) => (
                    <SelectItem key={p} value={p}>
                      {PRIORITY_LABEL[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Category</Label>
              <Select
                value={values.categoryId}
                onValueChange={(v) => update("categoryId", v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Status</Label>
              <Select
                value={values.status}
                onValueChange={(v) => update("status", v as TaskStatus)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["pending", "completed"] as TaskStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="sm:mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">{task ? "Save changes" : "Add task"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
