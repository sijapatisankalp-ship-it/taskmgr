import { describe, expect, test } from "bun:test";
import {
  computeStats,
  daysFromToday,
  filterTasks,
  isOverdue,
  isToday,
  isUpcoming,
  sortTasks,
  tasksToCsv,
  toDateKey,
  weeklyProgress,
} from "@/lib/task-utils";
import type { Task } from "@/lib/task-types";

const now = new Date(2026, 11, 6, 10, 0, 0);

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: overrides.id ?? "t1",
    title: overrides.title ?? "Task",
    description: overrides.description,
    dueDate: overrides.dueDate,
    dueTime: overrides.dueTime,
    priority: overrides.priority ?? "medium",
    categoryId: overrides.categoryId ?? "cat-other",
    status: overrides.status ?? "pending",
    createdAt: overrides.createdAt ?? "2026-12-01T08:00:00.000Z",
    completedAt: overrides.completedAt,
  };
}

describe("date helpers", () => {
  test("toDateKey pads month and day", () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  test("daysFromToday handles past, today and future", () => {
    expect(daysFromToday("2026-12-06", now)).toBe(0);
    expect(daysFromToday("2026-12-07", now)).toBe(1);
    expect(daysFromToday("2026-12-05", now)).toBe(-1);
  });

  test("daysFromToday crosses month and year boundaries", () => {
    expect(daysFromToday("2027-01-02", now)).toBe(27);
    expect(daysFromToday("2026-11-30", now)).toBe(-6);
    expect(daysFromToday("2026-01-01", now)).toBe(-339);
  });
});

describe("task status", () => {
  test("overdue only applies to pending tasks with a past due date", () => {
    expect(isOverdue(makeTask({ dueDate: "2026-12-05" }), now)).toBe(true);
    expect(
      isOverdue(
        makeTask({ dueDate: "2026-12-05", status: "completed" }),
        now,
      ),
    ).toBe(false);
    expect(isOverdue(makeTask({ dueDate: "2026-12-06" }), now)).toBe(false);
    expect(isOverdue(makeTask({}), now)).toBe(false);
  });

  test("a task due today is overdue only once its time has passed", () => {
    expect(
      isOverdue(makeTask({ dueDate: "2026-12-06", dueTime: "09:00" }), now),
    ).toBe(true);
    expect(
      isOverdue(makeTask({ dueDate: "2026-12-06", dueTime: "18:00" }), now),
    ).toBe(false);
  });

  test("today respects the due time", () => {
    expect(isToday(makeTask({ dueDate: "2026-12-06" }), now)).toBe(true);
    expect(
      isToday(makeTask({ dueDate: "2026-12-06", dueTime: "18:00" }), now),
    ).toBe(true);
    expect(isToday(makeTask({ dueDate: "2026-12-07" }), now)).toBe(false);
  });

  test("upcoming is strictly in the future", () => {
    expect(isUpcoming(makeTask({ dueDate: "2026-12-07" }), now)).toBe(true);
    expect(isUpcoming(makeTask({ dueDate: "2026-12-06" }), now)).toBe(false);
    expect(isUpcoming(makeTask({}), now)).toBe(false);
  });
});

describe("stats", () => {
  test("counts total, pending, completed and overdue", () => {
    const tasks = [
      makeTask({ id: "a", dueDate: "2026-12-05" }),
      makeTask({ id: "b", dueDate: "2026-12-07" }),
      makeTask({ id: "c", status: "completed", dueDate: "2026-12-04" }),
    ];
    expect(computeStats(tasks, now)).toEqual({
      total: 3,
      pending: 2,
      completed: 1,
      overdue: 1,
    });
  });
});

describe("weekly progress", () => {
  test("returns 7 days ending today and counts completions", () => {
    const tasks = [
      makeTask({
        id: "a",
        completedAt: new Date(2026, 11, 6, 9, 0).toISOString(),
        createdAt: new Date(2026, 11, 4, 9, 0).toISOString(),
      }),
      makeTask({
        id: "b",
        createdAt: new Date(2026, 11, 6, 9, 0).toISOString(),
      }),
    ];
    const days = weeklyProgress(tasks, now);
    expect(days).toHaveLength(7);
    expect(days[6].key).toBe("2026-12-06");
    expect(days[6].completed).toBe(1);
    expect(days[6].created).toBe(1);
    expect(days[0].key).toBe("2026-11-30");
  });
});

describe("filtering and sorting", () => {
  const tasks = [
    makeTask({ id: "a", title: "Buy milk", categoryId: "cat-personal", priority: "low" }),
    makeTask({ id: "b", title: "Write report", categoryId: "cat-work", priority: "high" }),
    makeTask({ id: "c", title: "Study math", categoryId: "cat-academic", priority: "medium", status: "completed" }),
  ];

  test("search matches title case-insensitively", () => {
    const result = filterTasks(tasks, {
      search: "milk",
      categoryId: "all",
      priority: "all",
      status: "all",
    });
    expect(result.map((t) => t.id)).toEqual(["a"]);
  });

  test("filters by category, priority and status", () => {
    expect(
      filterTasks(tasks, {
        search: "",
        categoryId: "cat-work",
        priority: "all",
        status: "all",
      }).map((t) => t.id),
    ).toEqual(["b"]);
    expect(
      filterTasks(tasks, {
        search: "",
        categoryId: "all",
        priority: "low",
        status: "all",
      }).map((t) => t.id),
    ).toEqual(["a"]);
    expect(
      filterTasks(tasks, {
        search: "",
        categoryId: "all",
        priority: "all",
        status: "completed",
      }).map((t) => t.id),
    ).toEqual(["c"]);
  });

  test("sorts by due date with undated tasks last", () => {
    const sorted = sortTasks(
      [
        makeTask({ id: "none" }),
        makeTask({ id: "late", dueDate: "2026-12-20" }),
        makeTask({ id: "early", dueDate: "2026-12-07" }),
      ],
      "dueDate",
    );
    expect(sorted.map((t) => t.id)).toEqual(["early", "late", "none"]);
  });

  test("sorts by creation date newest first", () => {
    const sorted = sortTasks(
      [
        makeTask({ id: "old", createdAt: "2026-11-01T00:00:00.000Z" }),
        makeTask({ id: "new", createdAt: "2026-12-05T00:00:00.000Z" }),
      ],
      "createdAt",
    );
    expect(sorted.map((t) => t.id)).toEqual(["new", "old"]);
  });
});

describe("csv export", () => {
  test("escapes commas, quotes and newlines", () => {
    const csv = tasksToCsv(
      [makeTask({ title: 'Review "Q3", notes', description: "line1\nline2" })],
      [{ id: "cat-other", name: "Other", color: "#64748b" }],
    );
    const lines = csv.split("\n");
    expect(lines[0]).toContain("Title,Description");
    expect(csv).toContain('"Review ""Q3"", notes"');
    expect(csv).toContain('"line1\nline2"');
  });
});
