"use client";

import * as React from "react";
import { Menu, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Sidebar } from "@/components/task-manager/sidebar";
import { FiltersBar } from "@/components/task-manager/filters-bar";
import { ActionsMenu } from "@/components/task-manager/actions-menu";
import { DashboardView } from "@/components/task-manager/dashboard-view";
import { TasksView } from "@/components/task-manager/tasks-view";
import { CategoriesView } from "@/components/task-manager/categories-view";
import { TaskFormDialog } from "@/components/task-manager/task-form-dialog";
import { ConfirmDialog } from "@/components/task-manager/confirm-dialog";
import { useNow } from "@/components/task-manager/use-now";
import { useTasks } from "@/lib/task-store";
import {
  computeStats,
  downloadFile,
  filterTasks,
  isToday,
  isUpcoming,
  sortTasks,
  tasksToCsv,
  todayKey,
} from "@/lib/task-utils";
import type { Filters, Task, ViewKey } from "@/lib/task-types";

const defaultFilters: Filters = {
  search: "",
  categoryId: "all",
  priority: "all",
  status: "all",
  sort: "dueDate",
};

const VIEW_META: Record<
  ViewKey,
  { title: string; description: string; emptyTitle: string; emptyDescription: string }
> = {
  dashboard: {
    title: "Dashboard",
    description: "An overview of everything on your plate.",
    emptyTitle: "",
    emptyDescription: "",
  },
  tasks: {
    title: "My Tasks",
    description: "Every task you have created.",
    emptyTitle: "No tasks yet",
    emptyDescription: "Create your first task to get started.",
  },
  today: {
    title: "Today",
    description: "Tasks due today.",
    emptyTitle: "Nothing due today",
    emptyDescription: "Tasks with today's date will appear here.",
  },
  upcoming: {
    title: "Upcoming",
    description: "Tasks with a future due date.",
    emptyTitle: "Nothing upcoming",
    emptyDescription: "Give a task a future due date and it will show up here.",
  },
  completed: {
    title: "Completed",
    description: "Everything you have finished.",
    emptyTitle: "No completed tasks",
    emptyDescription: "Finished tasks are archived here.",
  },
  categories: {
    title: "Categories",
    description: "",
    emptyTitle: "",
    emptyDescription: "",
  },
};

export function TaskManagerApp() {
  const {
    tasks,
    categories,
    hydrated,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    clearAllData,
  } = useTasks();

  const [view, setView] = React.useState<ViewKey>("dashboard");
  const [filters, setFilters] = React.useState<Filters>(defaultFilters);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<Task | null>(null);
  const [clearOpen, setClearOpen] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  const now = useNow();
  const stats = React.useMemo(() => computeStats(tasks, now), [tasks, now]);

  const counts = React.useMemo(
    () => ({
      tasks: tasks.length,
      today: tasks.filter((t) => isToday(t, now)).length,
      upcoming: tasks.filter(
        (t) => t.status === "pending" && isUpcoming(t, now),
      ).length,
      completed: stats.completed,
      categories: categories.length,
    }),
    [tasks, now, stats.completed, categories.length],
  );

  const openCreate = React.useCallback(() => {
    setEditingTask(null);
    setFormOpen(true);
  }, []);

  const openEdit = React.useCallback((task: Task) => {
    setEditingTask(task);
    setFormOpen(true);
  }, []);

  const handleSubmit = React.useCallback(
    (values: {
      title: string;
      description: string;
      dueDate: string;
      dueTime: string;
      priority: Task["priority"];
      categoryId: string;
      status: Task["status"];
    }) => {
      if (editingTask) {
        updateTask(editingTask.id, values);
        toast.success("Task updated");
      } else {
        addTask(values);
        toast.success("Task added");
      }
    },
    [editingTask, addTask, updateTask],
  );

  /** Tasks matching the user's search / filter selections. */
  const matchingTasks = React.useMemo(
    () =>
      filterTasks(tasks, {
        search: filters.search,
        categoryId: filters.categoryId,
        priority: filters.priority,
        status: view === "completed" ? "all" : filters.status,
      }),
    [tasks, filters, view],
  );

  /** Matching tasks narrowed down to the current view. */
  const visibleTasks = React.useMemo(() => {
    let base = matchingTasks;
    const key = todayKey(now);

    if (view === "today") {
      base = matchingTasks.filter((t) => t.dueDate === key);
    } else if (view === "upcoming") {
      base = matchingTasks.filter(
        (t) => t.status === "pending" && !!t.dueDate && t.dueDate > key,
      );
    } else if (view === "completed") {
      base = matchingTasks.filter((t) => t.status === "completed");
    }

    return sortTasks(base, filters.sort);
  }, [matchingTasks, view, now, filters.sort]);

  const handleExportJson = React.useCallback(() => {
    downloadFile(
      `tasks-${todayKey(now)}.json`,
      JSON.stringify(
        { exportedAt: new Date().toISOString(), tasks, categories },
        null,
        2,
      ),
      "application/json",
    );
    toast.success("Exported tasks as JSON");
  }, [tasks, categories, now]);

  const handleExportCsv = React.useCallback(() => {
    downloadFile(
      `tasks-${todayKey(now)}.csv`,
      tasksToCsv(tasks, categories),
      "text/csv;charset=utf-8",
    );
    toast.success("Exported tasks as CSV");
  }, [tasks, categories, now]);

  const navTitle = VIEW_META[view].title;

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-white md:block">
        <div className="sticky top-0 h-screen">
          <Sidebar
            view={view}
            onViewChange={setView}
            counts={counts}
            onAddTask={openCreate}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 md:px-8">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="size-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <Sidebar
                  view={view}
                  onViewChange={setView}
                  counts={counts}
                  onAddTask={openCreate}
                  onNavigate={() => setMobileNavOpen(false)}
                />
              </SheetContent>
            </Sheet>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-semibold text-foreground">
                {navTitle}
              </h1>
            </div>

            <ActionsMenu
              onExportJson={handleExportJson}
              onExportCsv={handleExportCsv}
              onClearAll={() => setClearOpen(true)}
            />

            <Button
              onClick={openCreate}
              size="sm"
              className="rounded-lg md:hidden"
            >
              <Plus className="size-4" />
              Add Task
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
            {view !== "categories" ? (
              <FiltersBar
                filters={filters}
                onFiltersChange={setFilters}
                categories={categories}
                showStatusFilter={view !== "completed"}
              />
            ) : null}

            {!hydrated ? (
              <div
                data-testid="loading"
                className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sm text-muted-foreground"
              >
                <span className="size-5 animate-spin rounded-full border-2 border-border border-t-indigo-600" />
                Loading your tasks…
              </div>
            ) : view === "dashboard" ? (
              <DashboardView
                tasks={tasks}
                filteredTasks={matchingTasks}
                categories={categories}
                onToggle={toggleTask}
                onEdit={openEdit}
                onDelete={setPendingDelete}
                onAddTask={openCreate}
              />
            ) : view === "categories" ? (
              <CategoriesView />
            ) : (
              <TasksView
                tasks={visibleTasks}
                categories={categories}
                onToggle={toggleTask}
                onEdit={openEdit}
                onDelete={setPendingDelete}
                title={VIEW_META[view].title}
                description={VIEW_META[view].description}
                count={visibleTasks.length}
                emptyTitle={VIEW_META[view].emptyTitle}
                emptyDescription={VIEW_META[view].emptyDescription}
                emptyAction={
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="size-4" />
                    Add a task
                  </Button>
                }
              />
            )}
          </div>
        </main>
      </div>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingTask(null);
        }}
        task={editingTask}
        categories={categories}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this task?"
        description={`"${pendingDelete?.title ?? ""}" will be permanently removed.`}
        confirmLabel="Delete task"
        onConfirm={() => {
          if (pendingDelete) {
            deleteTask(pendingDelete.id);
            toast.success("Task deleted");
          }
          setPendingDelete(null);
        }}
      />

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="Clear all data?"
        description="All tasks will be deleted and categories reset to their defaults. This cannot be undone."
        confirmLabel="Clear everything"
        onConfirm={() => {
          clearAllData();
          setFilters(defaultFilters);
          toast.success("All data cleared");
        }}
      />
    </div>
  );
}
