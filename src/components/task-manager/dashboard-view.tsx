"use client";

import * as React from "react";
import { CalendarDays, CheckCircle2, Sun } from "lucide-react";
import { StatCards } from "@/components/task-manager/stat-cards";
import { TaskList } from "@/components/task-manager/task-list";
import { WeeklyProgress } from "@/components/task-manager/weekly-progress";
import { useNow } from "@/components/task-manager/use-now";
import { Button } from "@/components/ui/button";
import { computeStats, formatFullDate, greeting, isToday, isUpcoming } from "@/lib/task-utils";
import type { Category, Task } from "@/lib/task-types";

interface DashboardViewProps {
  /** All tasks — used for the summary statistics and weekly progress. */
  tasks: Task[];
  /** Tasks matching the current search / filters — used for the task lists. */
  filteredTasks: Task[];
  categories: Category[];
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onAddTask: () => void;
}

export function DashboardView({
  tasks,
  filteredTasks,
  categories,
  onToggle,
  onEdit,
  onDelete,
  onAddTask,
}: DashboardViewProps) {
  const now = useNow();
  const stats = React.useMemo(() => computeStats(tasks, now), [tasks, now]);
  const filtered = filteredTasks.length !== tasks.length;

  const todayTasks = React.useMemo(
    () =>
      filteredTasks
        .filter((t) => isToday(t, now))
        .sort((a, b) => (a.dueTime ?? "99").localeCompare(b.dueTime ?? "99")),
    [filteredTasks, now],
  );

  const upcomingTasks = React.useMemo(
    () =>
      filteredTasks
        .filter((t) => t.status === "pending" && isUpcoming(t, now))
        .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
        .slice(0, 5),
    [filteredTasks, now],
  );

  const recentlyCompleted = React.useMemo(
    () =>
      filteredTasks
        .filter((t) => t.status === "completed")
        .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
        .slice(0, 5),
    [filteredTasks],
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1
          data-testid="greeting"
          className="text-2xl font-semibold tracking-tight text-foreground"
        >
          {greeting(now)}
        </h1>
        <p className="text-sm text-muted-foreground">
          {formatFullDate(now)} · You have {stats.pending} pending{" "}
          {stats.pending === 1 ? "task" : "tasks"}.
        </p>
        {filtered ? (
          <p className="text-xs font-medium text-indigo-600">
            Filters active — showing {filteredTasks.length} of {tasks.length}{" "}
            tasks
          </p>
        ) : null}
      </header>

      <StatCards stats={stats} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
          <header className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Sun className="size-4 text-amber-500" />
              Today&apos;s Tasks
            </h2>
            <span className="text-xs text-muted-foreground">
              {todayTasks.length}
            </span>
          </header>
          <TaskList
            tasks={todayTasks}
            categories={categories}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
            emptyTitle="Nothing due today"
            emptyDescription="Enjoy the calm — or add a task for today."
            emptyAction={
              <Button size="sm" variant="outline" onClick={onAddTask}>
                Add a task
              </Button>
            }
          />
        </section>

        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
          <header className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CalendarDays className="size-4 text-indigo-500" />
              Upcoming Tasks
            </h2>
            <span className="text-xs text-muted-foreground">
              {upcomingTasks.length}
            </span>
          </header>
          <TaskList
            tasks={upcomingTasks}
            categories={categories}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
            emptyTitle="Nothing scheduled ahead"
            emptyDescription="Give your future self something to look forward to."
            emptyAction={
              <Button size="sm" variant="outline" onClick={onAddTask}>
                Add a task
              </Button>
            }
          />
        </section>

        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
          <header className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CheckCircle2 className="size-4 text-emerald-500" />
              Recently Completed
            </h2>
            <span className="text-xs text-muted-foreground">
              {recentlyCompleted.length}
            </span>
          </header>
          <TaskList
            tasks={recentlyCompleted}
            categories={categories}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
            emptyTitle="No completed tasks yet"
            emptyDescription="Finish a task and it will be listed here."
          />
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-foreground">
            Weekly Productivity Progress
          </h2>
          <WeeklyProgress tasks={tasks} />
        </section>
      </div>
    </div>
  );
}
