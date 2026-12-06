"use client";

import * as React from "react";
import Image from "next/image";
import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ViewKey } from "@/lib/task-types";

export const NAV_ITEMS: {
  key: ViewKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "tasks", label: "My Tasks", icon: ListTodo },
  { key: "today", label: "Today", icon: CalendarDays },
  { key: "upcoming", label: "Upcoming", icon: CalendarClock },
  { key: "completed", label: "Completed", icon: CheckCircle2 },
  { key: "categories", label: "Categories", icon: FolderKanban },
];

interface SidebarProps {
  view: ViewKey;
  onViewChange: (view: ViewKey) => void;
  counts: Partial<Record<ViewKey, number>>;
  onAddTask: () => void;
  onNavigate?: () => void;
}

export function Sidebar({
  view,
  onViewChange,
  counts,
  onAddTask,
  onNavigate,
}: SidebarProps) {
  return (
    <div className="flex h-full flex-col gap-6 p-5">
      <div className="flex items-center gap-2.5 px-1">
        <Image
          src="/icon.png"
          alt=""
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-xl"
        />
        <div className="leading-tight">
          <p className="text-sm font-semibold text-foreground">Taskly</p>
          <p className="text-xs text-muted-foreground">Personal tasks</p>
        </div>
      </div>

      <Button
        onClick={() => {
          onAddTask();
          onNavigate?.();
        }}
        className="w-full justify-center rounded-xl"
      >
        <Plus className="size-4" />
        Add Task
      </Button>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = view === item.key;
          const count = counts[item.key];
          return (
            <button
              key={item.key}
              type="button"
              data-testid={`nav-${item.key}`}
              onClick={() => {
                onViewChange(item.key);
                onNavigate?.();
              }}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-muted-foreground hover:bg-slate-100 hover:text-foreground",
              )}
            >
              <item.icon className="size-4 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              {typeof count === "number" && count > 0 ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600",
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl border border-border bg-slate-50 p-4">
        <p className="text-xs font-medium text-foreground">
          Stored on this device
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Your tasks and categories are saved locally in your browser.
        </p>
      </div>
    </div>
  );
}
