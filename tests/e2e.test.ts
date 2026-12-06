import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import puppeteer, {
  type Browser,
  type ElementHandle,
  type Page,
} from "puppeteer-core";

const BASE_URL = process.env.APP_URL ?? "http://localhost:4000";

let browser: Browser;
let page: Page;

async function clickByText(selector: string, text: string) {
  const handle = await page.evaluateHandle(
    (sel, txt) => {
      const nodes = Array.from(document.querySelectorAll(sel));
      return nodes.find((n) => n.textContent?.trim() === txt) ?? null;
    },
    selector,
    text,
  );
  const element = handle.asElement() as ElementHandle<Element> | null;
  if (!element) throw new Error(`No ${selector} with text "${text}"`);
  await element.click();
}

/** Waits until no dialog/alert overlay is covering the page. */
async function waitForOverlaysToClose() {
  await page.waitForFunction(
    () =>
      document.querySelectorAll(
        "[data-slot='dialog-overlay'], [data-slot='alert-dialog-overlay']",
      ).length === 0,
  );
}

describe("browser smoke test", () => {
  beforeAll(async () => {
    browser = await puppeteer.launch({
      executablePath: "/usr/bin/google-chrome",
      headless: true,
      args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
    });
    page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000 });

    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    (page as Page & { __errors?: string[] }).__errors = errors;
  });

  afterAll(async () => {
    await browser?.close();
  });

  test("full task lifecycle in a real browser", async () => {
    await page.goto(BASE_URL, { waitUntil: "networkidle2" });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: "networkidle2" });

    // Dashboard is the landing view.
    await page.waitForSelector('[data-testid="greeting"]');
    const greeting = await page.$eval('[data-testid="greeting"]', (el) =>
      el.textContent,
    );
    expect(greeting).toMatch(/Good (morning|afternoon|evening)|Working late/);

    // Create a task.
    await clickByText("button", "Add Task");
    await page.waitForSelector("#task-title");
    await page.type("#task-title", "Ship the landing page");
    await page.type("#task-description", "Design approved, just needs code");
    await page.$eval("#task-due-date", (el) => {
      const input = el as HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(input, new Date().toISOString().slice(0, 10));
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await clickByText("button", "Add task");
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="stat-total"]')?.textContent === "1",
    );

    // It shows on the dashboard as today's task.
    await page.waitForFunction(
      () => document.body.textContent?.includes("Ship the landing page"),
    );

    // Wait for the dialog overlay to finish animating away so it does not
    // intercept the clicks below.
    await page.waitForFunction(
      () =>
        document.querySelectorAll("[data-slot='dialog-overlay']").length === 0,
    );

    // Complete it.
    await page.click('[role="checkbox"]');    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="stat-completed"]')?.textContent ===
        "1",
    );

    // Reopen it.
    await page.click('[role="checkbox"]');
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="stat-completed"]')?.textContent ===
        "0",
    );

    // Persistence across a reload.
    await page.reload({ waitUntil: "networkidle2" });
    await page.waitForSelector('[data-testid="stat-total"]');
    expect(
      await page.$eval('[data-testid="stat-total"]', (el) => el.textContent),
    ).toBe("1");

    // Delete it via the confirmation dialog.
    await page.click('[data-testid="nav-tasks"]');
    await page.waitForSelector('[data-testid="task-title"]');
    await page.click('button[aria-label^="Delete"]');
    await page.waitForFunction(() =>
      document.body.textContent?.includes("Delete this task?"),
    );
    await clickByText("button", "Delete task");
    await waitForOverlaysToClose();
    await page.click('[data-testid="nav-dashboard"]');
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="stat-total"]')?.textContent === "0",
    );

    // No console/page errors along the way.
    const errors = (page as Page & { __errors?: string[] }).__errors ?? [];
    expect(errors).toEqual([]);
  }, 90_000);

  test("mobile layout renders without errors", async () => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(BASE_URL, { waitUntil: "networkidle2" });
    await page.waitForSelector('[data-testid="greeting"]');

    const sidebarHidden = await page.evaluate(() => {
      const aside = document.querySelector("aside");
      if (!aside) return false;
      return window.getComputedStyle(aside).display === "none";
    });
    expect(sidebarHidden).toBe(true);

    // The mobile menu button opens the navigation drawer.
    await page.click('button[aria-label="Open navigation"]');
    await page.waitForSelector('[data-testid="nav-tasks"]');
    expect(errors).toEqual([]);
  }, 90_000);
});
