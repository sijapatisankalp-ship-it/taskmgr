"use client";

import * as React from "react";
import { CheckCircle2, CircleDashed, Clock4, ListTodo } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Stats } from "@/lib/task-utils";

interface StatCardsProps {
  stats: Stats;
}

export function StatCards({ stats }: StatCardsProps) {
  const items = [
    {
      id: "total",
      label: "Total Tasks",
      value: stats.total,
      icon: ListTodo,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      id: "pending",
      label: "Pending Tasks",
      value: stats.pending,
      icon: CircleDashed,
      accent: "bg-slate-100 text-slate-600",
    },
    {
      id: "completed",
      label: "Completed Tasks",
      value: stats.completed,
      icon: CheckCircle2,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      id: "overdue",
      label: "Overdue Tasks",
      value: stats.overdue,
      icon: Clock4,
      accent: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
        >
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-11",
              item.accent,
            )}
          >
            <item.icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p
              data-testid={`stat-${item.id}`}
              className="text-2xl font-semibold tracking-tight text-foreground"
            >
              {item.value}
            </p>
            <p className="text-xs leading-tight text-muted-foreground">
              {item.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
