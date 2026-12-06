import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { CategoriesView } from "@/components/task-manager/categories-view";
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
        <CategoriesView />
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
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function button(label: string) {
  return qAll("button").find((b) => b.textContent?.trim() === label);
}

describe("categories view", () => {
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

  test("lists the default categories", () => {
    const names = qAll("li span.font-medium").map((n) => n.textContent);
    expect(names).toEqual([
      "Academic",
      "Personal",
      "Work",
      "Projects",
      "Other",
    ]);
  });

  test("creates a category", async () => {
    await click(button("New category"));
    await type(q<HTMLInputElement>("#category-name"), "Health");
    await click(button("Create category"));

    const names = qAll("li span.font-medium").map((n) => n.textContent);
    expect(names).toContain("Health");

    const stored = JSON.parse(
      window.localStorage.getItem("tm.categories.v1") ?? "[]",
    );
    expect(stored.map((c: { name: string }) => c.name)).toContain("Health");
  });

  test("rejects an empty category name", async () => {
    await click(button("New category"));
    await click(button("Create category"));

    expect(document.body.textContent).toContain("Category name is required.");
  });

  test("rejects a duplicate category name", async () => {
    await click(button("New category"));
    await type(q<HTMLInputElement>("#category-name"), "Work");
    await click(button("Create category"));

    expect(document.body.textContent).toContain(
      "A category with that name already exists.",
    );
  });

  test("renames a category", async () => {
    const editButton = q<HTMLElement>('button[aria-label="Edit Work"]');
    await click(editButton);

    const input = q<HTMLInputElement>("#category-name");
    await type(input, "Office");
    await click(button("Save changes"));

    const names = qAll("li span.font-medium").map((n) => n.textContent);
    expect(names).toContain("Office");
    expect(names).not.toContain("Work");
  });

  test("deleting a category asks for confirmation", async () => {
    const deleteButton = q<HTMLElement>('button[aria-label="Delete Work"]');
    await click(deleteButton);

    expect(document.body.textContent).toContain('Delete "Work"?');

    await click(button("Cancel"));
    const names = qAll("li span.font-medium").map((n) => n.textContent);
    expect(names).toContain("Work");
  });
});
