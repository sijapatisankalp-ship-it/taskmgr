"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category, Filters, Priority, SortKey, TaskStatus } from "@/lib/task-types";
import { PRIORITY_LABEL, STATUS_LABEL } from "@/lib/task-utils";

interface FiltersBarProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  categories: Category[];
  showStatusFilter?: boolean;
}

export function FiltersBar({
  filters,
  onFiltersChange,
  categories,
  showStatusFilter = true,
}: FiltersBarProps) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    onFiltersChange({ ...filters, [key]: value });

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          placeholder="Search tasks by title…"
          className="pl-9"
          aria-label="Search tasks by title"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={filters.categoryId}
          onValueChange={(v) => set("categoryId", v)}
        >
          <SelectTrigger className="w-[160px]" aria-label="Filter by category">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.priority}
          onValueChange={(v) => set("priority", v as Priority | "all")}
        >
          <SelectTrigger className="w-[140px]" aria-label="Filter by priority">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {(["high", "medium", "low"] as Priority[]).map((p) => (
              <SelectItem key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {showStatusFilter ? (
          <Select
            value={filters.status}
            onValueChange={(v) => set("status", v as TaskStatus | "all")}
          >
            <SelectTrigger className="w-[140px]" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">{STATUS_LABEL.pending}</SelectItem>
              <SelectItem value="completed">{STATUS_LABEL.completed}</SelectItem>
            </SelectContent>
          </Select>
        ) : null}

        <Select
          value={filters.sort}
          onValueChange={(v) => set("sort", v as SortKey)}
        >
          <SelectTrigger className="w-[150px]" aria-label="Sort tasks">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dueDate">Sort: Due date</SelectItem>
            <SelectItem value="createdAt">Sort: Created date</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
