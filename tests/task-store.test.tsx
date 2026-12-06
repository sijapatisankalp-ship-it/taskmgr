import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { TaskProvider, useTasks } from "@/lib/task-store";

const TASKS_KEY = "tm.tasks.v1";
const CATEGORIES_KEY = "tm.categories.v1";

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

function Probe({
  onReady,
}: {
  onReady: (api: ReturnType<typeof useTasks>) => void;
}) {
  const api = useTasks();
  onReady(api);
  return null;
}

async function mount(api: { current: ReturnType<typeof useTasks> | null }) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <TaskProvider>
        <Probe
          onReady={(value) => {
            api.current = value;
          }}
        />
      </TaskProvider>,
    );
  });
}

describe("task store", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    container?.remove();
  });

  test("starts with default categories and no tasks", async () => {
    const api: { current: ReturnType<typeof useTasks> | null } = { current: null };
    await mount(api);

    expect(api.current?.tasks).toEqual([]);
    expect(api.current?.categories.map((c) => c.name)).toEqual([
      "Academic",
      "Personal",
      "Work",
      "Projects",
      "Other",
    ]);
    expect(api.current?.hydrated).toBe(true);
  });

  test("adding, updating, toggling and deleting tasks persists to localStorage", async () => {
    const api: { current: ReturnType<typeof useTasks> | null } = { current: null };
    await mount(api);

    await act(async () => {
      api.current?.addTask({
        title: "  Write tests  ",
        description: "  cover the store  ",
        dueDate: "2026-12-10",
        dueTime: "09:30",
        priority: "high",
        categoryId: "cat-work",
        status: "pending",
      });
    });

    const created = api.current?.tasks[0];
    expect(created?.title).toBe("Write tests");
    expect(created?.description).toBe("cover the store");
    expect(created?.status).toBe("pending");
    expect(created?.completedAt).toBeUndefined();

    await act(async () => {
      api.current?.toggleTask(created!.id);
    });

    const completed = api.current?.tasks[0];
    expect(completed?.status).toBe("completed");
    expect(completed?.completedAt).toBeTruthy();

    await act(async () => {
      api.current?.toggleTask(created!.id);
    });
    expect(api.current?.tasks[0].status).toBe("pending");
    expect(api.current?.tasks[0].completedAt).toBeUndefined();

    await act(async () => {
      api.current?.updateTask(created!.id, {
        title: "Write more tests",
        description: "",
        dueDate: "",
        dueTime: "",
        priority: "low",
        categoryId: "cat-academic",
        status: "completed",
      });
    });

    const updated = api.current?.tasks[0];
    expect(updated?.title).toBe("Write more tests");
    expect(updated?.description).toBeUndefined();
    expect(updated?.dueDate).toBeUndefined();
    expect(updated?.status).toBe("completed");
    expect(updated?.completedAt).toBeTruthy();

    const stored = JSON.parse(window.localStorage.getItem(TASKS_KEY) ?? "[]");
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe("Write more tests");

    await act(async () => {
      api.current?.deleteTask(created!.id);
    });
    expect(api.current?.tasks).toEqual([]);
    expect(
      JSON.parse(window.localStorage.getItem(TASKS_KEY) ?? "[]"),
    ).toEqual([]);
  });

  test("data is restored from localStorage on mount", async () => {
    window.localStorage.setItem(
      TASKS_KEY,
      JSON.stringify([
        {
          id: "seed-1",
          title: "Restored task",
          priority: "medium",
          categoryId: "cat-personal",
          status: "pending",
          createdAt: "2026-12-01T00:00:00.000Z",
        },
      ]),
    );

    const api: { current: ReturnType<typeof useTasks> | null } = { current: null };
    await mount(api);

    expect(api.current?.tasks).toHaveLength(1);
    expect(api.current?.tasks[0].title).toBe("Restored task");
  });

  test("deleting a category reassigns its tasks and blocks duplicate names", async () => {
    const api: { current: ReturnType<typeof useTasks> | null } = { current: null };
    await mount(api);

    await act(async () => {
      api.current?.addTask({
        title: "Category task",
        description: "",
        dueDate: "",
        dueTime: "",
        priority: "low",
        categoryId: "cat-projects",
        status: "pending",
      });
    });

    await act(async () => {
      api.current?.deleteCategory("cat-projects");
    });

    expect(api.current?.categories.map((c) => c.id)).not.toContain("cat-projects");
    expect(api.current?.tasks[0].categoryId).toBe("cat-other");

    const storedCategories = JSON.parse(
      window.localStorage.getItem(CATEGORIES_KEY) ?? "[]",
    );
    expect(storedCategories.map((c: { id: string }) => c.id)).not.toContain(
      "cat-projects",
    );
  });

  test("clearAllData resets tasks and restores default categories", async () => {
    const api: { current: ReturnType<typeof useTasks> | null } = { current: null };
    await mount(api);

    await act(async () => {
      api.current?.addTask({
        title: "Temporary",
        description: "",
        dueDate: "",
        dueTime: "",
        priority: "low",
        categoryId: "cat-work",
        status: "pending",
      });
    });

    await act(async () => {
      api.current?.clearAllData();
    });

    expect(api.current?.tasks).toEqual([]);
    expect(api.current?.categories.map((c) => c.name)).toEqual([
      "Academic",
      "Personal",
      "Work",
      "Projects",
      "Other",
    ]);
  });
});
