"use client";

import * as React from "react";
import { Progress } from "@/components/ui/progress";
import { weeklyProgress } from "@/lib/task-utils";
import type { Task } from "@/lib/task-types";

interface WeeklyProgressProps {
  tasks: Task[];
}

export function WeeklyProgress({ tasks }: WeeklyProgressProps) {
  const days = React.useMemo(() => weeklyProgress(tasks), [tasks]);
  const max = Math.max(1, ...days.map((d) => d.completed));
  const total = days.reduce((sum, d) => sum + d.completed, 0);
  const percent = Math.round((total / 7) * 100);

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-2xl font-semibold tracking-tight text-foreground">
            {total}
          </p>
          <p className="text-xs text-muted-foreground">
            tasks completed this week
          </p>
        </div>
        <span className="text-sm font-medium text-indigo-600">{percent}%</span>
      </div>

      <Progress value={percent} className="h-1.5" />

      <div className="flex flex-1 items-end justify-between gap-2 pt-2">
        {days.map((day) => {
          const height = Math.max(4, Math.round((day.completed / max) * 100));
          const isToday = day.key === days[days.length - 1]?.key;
          return (
            <div
              key={day.key}
              className="flex flex-1 flex-col items-center gap-2"
              title={`${day.label}: ${day.completed} completed`}
            >
              <span className="text-[11px] font-medium text-muted-foreground">
                {day.completed || ""}
              </span>
              <div className="flex h-24 w-full items-end">
                <div
                  className={
                    isToday
                      ? "w-full rounded-md bg-indigo-500 transition-all"
                      : "w-full rounded-md bg-indigo-200 transition-all"
                  }
                  style={{ height: `${height}%` }}
                />
              </div>
              <span
                className={
                  isToday
                    ? "text-[11px] font-semibold text-indigo-600"
                    : "text-[11px] text-muted-foreground"
                }
              >
                {day.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
