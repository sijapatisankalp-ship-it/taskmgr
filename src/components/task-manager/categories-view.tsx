"use client";

import * as React from "react";
import { Check, FolderPlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/task-manager/confirm-dialog";
import { useTasks } from "@/lib/task-store";
import type { Category } from "@/lib/task-types";

const COLOR_OPTIONS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#0ea5e9",
  "#8b5cf6",
  "#ef4444",
  "#64748b",
];

interface CategoryFormState {
  id: string | null;
  name: string;
  color: string;
}

export function CategoriesView() {
  const { categories, tasks, addCategory, updateCategory, deleteCategory } =
    useTasks();
  const [form, setForm] = React.useState<CategoryFormState | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<Category | null>(
    null,
  );

  const countFor = React.useCallback(
    (id: string) => tasks.filter((t) => t.categoryId === id).length,
    [tasks],
  );

  const startCreate = () => {
    setError(null);
    setForm({ id: null, name: "", color: COLOR_OPTIONS[0] });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    if (!form.name.trim()) {
      setError("Category name is required.");
      return;
    }
    const duplicate = categories.some(
      (c) =>
        c.id !== form.id && c.name.toLowerCase() === form.name.trim().toLowerCase(),
    );
    if (duplicate) {
      setError("A category with that name already exists.");
      return;
    }
    if (form.id) {
      updateCategory(form.id, form.name, form.color);
      toast.success("Category updated");
    } else {
      addCategory(form.name, form.color);
      toast.success("Category created");
    }
    setForm(null);
    setError(null);
  };

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Categories
        </h2>
        <p className="text-sm text-muted-foreground">
          Organise your tasks into groups you create and manage.
        </p>
      </header>

      {form ? (
        <form
          onSubmit={submit}
          className="flex flex-col gap-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-5"
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="category-name">
              {form.id ? "Rename category" : "New category"}
            </Label>
            <Input
              id="category-name"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                if (error) setError(null);
              }}
              placeholder="e.g. Health"
              autoFocus
              aria-invalid={!!error}
            />
            {error ? (
              <p className="text-xs font-medium text-destructive">{error}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label>Colour</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm({ ...form, color })}
                  aria-label={`Select colour ${color}`}
                  className={
                    form.color === color
                      ? "flex size-8 items-center justify-center rounded-full ring-2 ring-indigo-500 ring-offset-2"
                      : "flex size-8 items-center justify-center rounded-full transition-transform hover:scale-110"
                  }
                  style={{ backgroundColor: color }}
                >
                  {form.color === color ? (
                    <Check className="size-4 text-white" />
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" size="sm">
              {form.id ? "Save changes" : "Create category"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setForm(null);
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button
          variant="outline"
          className="w-fit"
          onClick={startCreate}
        >
          <FolderPlus className="size-4" />
          New category
        </Button>
      )}

      <ul className="flex flex-col gap-2">
        {categories.map((category) => (
          <li
            key={category.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm transition-colors hover:bg-slate-50/60"
          >
            <span
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: category.color }}
            />
            <span className="flex-1 truncate text-sm font-medium text-foreground">
              {category.name}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {countFor(category.id)}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${category.name}`}
              onClick={() => {
                setError(null);
                setForm({
                  id: category.id,
                  name: category.name,
                  color: category.color,
                });
              }}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-rose-600"
              aria-label={`Delete ${category.name}`}
              onClick={() => setPendingDelete(category)}
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>

      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No categories yet. Create one to start organising your tasks.
        </p>
      ) : null}

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Delete "${pendingDelete?.name}"?`}
        description="Tasks in this category will be moved to another category. This cannot be undone."
        confirmLabel="Delete category"
        onConfirm={() => {
          if (pendingDelete) {
            deleteCategory(pendingDelete.id);
            toast.success("Category deleted");
          }
          setPendingDelete(null);
        }}
      />
    </section>
  );
}
