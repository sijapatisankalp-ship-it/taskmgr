import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { TaskManagerApp } from "@/components/task-manager/app-shell";
import { TaskProvider } from "@/lib/task-store";

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

async function render() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <TaskProvider>
        <TaskManagerApp />
      </TaskProvider>,
    );
  });
}

const q = <T extends Element = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector);

const qAll = <T extends Element = HTMLElement>(selector: string) =>
  Array.from(document.querySelectorAll<T>(selector));

async function click(element: Element | null | undefined) {
  if (!element) throw new Error("element not found");
  await act(async () => {
    (element as HTMLElement).click();
  });
}

async function type(element: Element | null | undefined, value: string) {
  if (!element) throw new Error("element not found");
  await act(async () => {
    const input = element as HTMLInputElement | HTMLTextAreaElement;
    const proto =
      input instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function button(label: string) {
  return qAll("button").find((b) => b.textContent?.trim() === label);
}

async function addTask(title: string) {
  await click(button("Add Task"));
  await type(q<HTMLInputElement>("#task-title"), title);
  await click(button("Add task"));
}

describe("task manager app", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await render();
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    container?.remove();
    document.body.innerHTML = "";
  });

  test("opens straight to the dashboard with the four stat cards", () => {
    expect(q('[data-testid="greeting"]')?.textContent).toMatch(
      /Good (morning|afternoon|evening)|Working late/,
    );
    expect(q('[data-testid="stat-total"]')?.textContent).toBe("0");
    expect(q('[data-testid="stat-pending"]')?.textContent).toBe("0");
    expect(q('[data-testid="stat-completed"]')?.textContent).toBe("0");
    expect(q('[data-testid="stat-overdue"]')?.textContent).toBe("0");
    expect(document.body.textContent).toContain("Today's Tasks");
    expect(document.body.textContent).toContain("Upcoming Tasks");
    expect(document.body.textContent).toContain("Recently Completed");
    expect(document.body.textContent).toContain("Weekly Productivity Progress");
  });

  test("shows friendly empty states when there are no tasks", () => {
    const emptyTitles = qAll('[data-testid="empty-title"]').map(
      (n) => n.textContent,
    );
    expect(emptyTitles).toContain("Nothing due today");
    expect(emptyTitles).toContain("Nothing scheduled ahead");
    expect(emptyTitles).toContain("No completed tasks yet");
  });

  test("creating a task updates the statistics immediately", async () => {
    await addTask("Buy groceries");

    expect(q('[data-testid="stat-total"]')?.textContent).toBe("1");
    expect(q('[data-testid="stat-pending"]')?.textContent).toBe("1");

    await click(q('[data-testid="nav-tasks"]'));
    expect(q('[data-testid="task-title"]')?.textContent).toBe("Buy groceries");
  });

  test("title is required", async () => {
    await click(button("Add Task"));
    await click(button("Add task"));

    expect(document.body.textContent).toContain("A task title is required.");
    expect(q('[data-testid="stat-total"]')?.textContent).toBe("0");
  });

  test("navigating to My Tasks lists existing tasks", async () => {
    await addTask("Read a book");

    await click(q('[data-testid="nav-tasks"]'));

    expect(q('[data-testid="view-title"]')?.textContent).toContain("My Tasks");
    expect(q('[data-testid="task-title"]')?.textContent).toBe("Read a book");
  });

  test("completing a task updates the completed counter and can be reopened", async () => {
    await addTask("Ship it");
    await click(q('[data-testid="nav-tasks"]'));

    const checkbox = q<HTMLElement>('[role="checkbox"]');
    await click(checkbox);
    await click(q('[data-testid="nav-dashboard"]'));
    expect(q('[data-testid="stat-completed"]')?.textContent).toBe("1");

    await click(q('[data-testid="nav-tasks"]'));
    await click(q<HTMLElement>('[role="checkbox"]'));
    await click(q('[data-testid="nav-dashboard"]'));
    expect(q('[data-testid="stat-completed"]')?.textContent).toBe("0");
    expect(q('[data-testid="stat-pending"]')?.textContent).toBe("1");
  });

  test("deleting a task asks for confirmation", async () => {
    await addTask("Temporary task");
    await click(q('[data-testid="nav-tasks"]'));

    const deleteButton = q<HTMLElement>(
      'button[aria-label="Delete Temporary task"]',
    );
    expect(deleteButton).not.toBeNull();

    await click(deleteButton);
    expect(document.body.textContent).toContain("Delete this task?");

    await click(button("Cancel"));
    expect(q('[data-testid="task-title"]')?.textContent).toBe("Temporary task");

    await click(deleteButton);
    await click(button("Delete task"));
    await click(q('[data-testid="nav-dashboard"]'));
    expect(q('[data-testid="stat-total"]')?.textContent).toBe("0");
  });

  test("search filters tasks by title", async () => {
    await addTask("Alpha task");
    await addTask("Beta task");
    await click(q('[data-testid="nav-tasks"]'));

    const search = q<HTMLInputElement>(
      'input[aria-label="Search tasks by title"]',
    );
    await type(search, "alpha");

    const titles = qAll('[data-testid="task-title"]').map((n) => n.textContent);
    expect(titles).toEqual(["Alpha task"]);
  });

  test("data survives a remount (localStorage persistence)", async () => {
    await addTask("Persisted task");

    await act(async () => {
      root.unmount();
    });
    container.remove();
    document.body.innerHTML = "";

    await render();

    expect(q('[data-testid="stat-total"]')?.textContent).toBe("1");
    await click(q('[data-testid="nav-tasks"]'));
    expect(q('[data-testid="task-title"]')?.textContent).toBe("Persisted task");
    expect(
      JSON.parse(window.localStorage.getItem("tm.tasks.v1") ?? "[]"),
    ).toHaveLength(1);
  });

  test("clear all data asks for confirmation and resets the store", async () => {
    await addTask("Doomed task");

    const moreButton = q<HTMLElement>('button[aria-label="More actions"]');
    expect(moreButton).not.toBeNull();
    await act(async () => {
      moreButton!.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
      );
    });
    await click(
      qAll('[role="menuitem"]').find(
        (item) => item.textContent?.trim() === "Clear all data",
      ),
    );

    expect(document.body.textContent).toContain("Clear all data?");
    await click(button("Clear everything"));

    expect(q('[data-testid="stat-total"]')?.textContent).toBe("0");
  });
});
