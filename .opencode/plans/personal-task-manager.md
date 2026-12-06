# Personal Task Manager — Implementation Plan (approved)

Single-user, no auth, no backend. LocalStorage only. Stack: existing Next.js 16 App Router,
React 19, TypeScript, Tailwind v4, shadcn/ui components already installed in `src/components/ui`.

## Decisions (confirmed with user)

- Navigation: **single client-side page**, sidebar switches views in place (no routes).
- Seed data: **none**. Fresh start empty with friendly empty states.
- Add/Edit form: **centered modal dialog** (shadcn `Dialog`).

## Files to create

### 1. `src/lib/task-types.ts`
Types: `Priority = "low" | "medium" | "high"`, `TaskStatus = "pending" | "completed"`,
`Task { id, title, description?, dueDate? (YYYY-MM-DD), dueTime? (HH:mm), priority, categoryId,
status, createdAt (ISO), completedAt? (ISO) }`, `Category { id, name, color }`,
`ViewKey = "dashboard" | "tasks" | "today" | "upcoming" | "completed" | "categories"`,
`SortKey = "dueDate" | "createdAt"`, `Filters { search, categoryId, priority, status, sort }`.

### 2. `src/lib/task-utils.ts` (pure helpers, no React)
- `DEFAULT_CATEGORIES`: Academic (indigo #6366f1), Personal (#10b981), Work (#f59e0b),
  Projects (#ec4899), Other (#64748b).
- `PRIORITY_LABEL`, `PRIORITY_CLASS` (low=slate, medium=amber, high=rose),
  `STATUS_LABEL`, `DUE_TONE_CLASS` (overdue=rose-500, today=amber-500, upcoming=slate-300,
  completed=emerald-500).
- Date helpers: `toDateKey`, `todayKey`, `parseDateKey`, `daysFromToday` (local-midnight math,
  no UTC shift bugs).
- `isOverdue(task)` → pending + due date(+time) in the past; `isToday`; `isUpcoming`;
  `dueTone(task)`; `formatDueLabel` ("Today · 09:30", "Tomorrow", "3 days overdue", "In 4 days",
  else "Dec 12"); `formatFullDate`; `greeting(date)` (Working late / Good morning /
  Good afternoon / Good evening).
- `computeStats(tasks)` → `{ total, pending, completed, overdue }`.
- `weeklyProgress(tasks)` → last 7 days `{ key, label, completed, created }[]`.
- `filterTasks(tasks, filters)` (title substring, category, priority, status) and
  `sortTasks(tasks, sort)` (dueDate asc with no-date last; createdAt desc).
- `tasksToCsv(tasks, categories)` (RFC-4180 quoting, header row) and
  `downloadFile(filename, content, mime)` (Blob + anchor click).

### 3. `src/lib/task-store.tsx` (client context store)
- `"use client"`. `TaskProvider` + `useTasks()` hook.
- State: `tasks: Task[]`, `categories: Category[]`, `hydrated: boolean`.
- Load from `localStorage` keys `tm.tasks.v1` / `tm.categories.v1` inside `useEffect`
  (avoids SSR/hydration mismatch). Missing/invalid keys → `[]` / `DEFAULT_CATEGORIES`.
- Persist both back to `localStorage` in an effect that only runs once `hydrated === true`.
- Actions: `addTask`, `updateTask`, `deleteTask`, `toggleTask` (sets `completedAt` /
  clears it on reopen), `addCategory`, `renameCategory` (edit name+color), `deleteCategory`
  (tasks reassigned to `Other`, or the first remaining category if `Other` was deleted),
  `clearAllData` (wipe tasks, restore `DEFAULT_CATEGORIES`).
- `ids` via `crypto.randomUUID()` with a fallback.

### 4. `src/components/task-manager/` components
- `app-shell.tsx` — client root. Holds `view` state; renders `Sidebar` + main column
  (header with search/filters/sort/export/clear + current view).
- `sidebar.tsx` — logo/title, nav buttons for the 6 views with active state and per-view
  counts, prominent indigo "Add Task" button. Mobile: collapsed into a `Sheet` opened by a
  hamburger in the header (`md:flex` desktop sidebar, `md:hidden` sheet).
- `topbar.tsx` — search input (title), category `Select`, priority `Select`, status `Select`,
  sort `Select`, export dropdown (JSON / CSV), "Clear all data" item (opens confirm dialog).
- `stat-cards.tsx` — 4 cards (Total / Pending / Completed / Overdue) with icon, value, label;
  responsive 2-col mobile → 4-col desktop.
- `dashboard-view.tsx` — greeting + full current date, stat cards, then 2×2 grid:
  Today's Tasks, Upcoming Tasks (next 5), Recently Completed (last 5), Weekly Productivity
  Progress (7 CSS bars + per-day completed counts + overall % via `Progress`).
- `tasks-view.tsx` — generic list view; applies view-specific base filter
  (all / due today / future-due / completed) then user filters + sort.
- `task-list.tsx` — renders `TaskRow` items in a rounded card list, or `EmptyState`.
- `task-row.tsx` — `Checkbox` toggles completion; title (line-through + muted when completed);
  description line; due label with colored dot; `Badge` for priority; category chip with its
  color; row-level edit (opens form dialog) and delete (confirm dialog) buttons.
- `task-form-dialog.tsx` — controlled form: title (required, inline error if empty),
  description textarea, due date (`<input type=date>`), due time (`<input type=time>`),
  priority select, category select, status select. Used for both add and edit.
- `categories-view.tsx` — list of categories with task counts and color swatch; inline
  add form; edit (name + color) and delete with confirmation.
- `empty-state.tsx` — icon + title + description + optional action, per view.
- `confirm-dialog.tsx` — generic `AlertDialog` wrapper (title, description, confirm label,
  destructive style) for delete task / delete category / clear all data.

### 5. `src/app/page.tsx`
Replace boilerplate with `<TaskManagerApp />` (client component) — opens straight to the
dashboard, no auth/redirect.

### 6. `src/app/layout.tsx`
Update `metadata.title` → "Taskly — Personal Task Manager" and description.
Keep the existing Ideavo script and `Toaster`/`TooltipProvider`.

## Styling changes
- `src/app/globals.css`: in `:root` set `--background: oklch(0.985 0.003 260)` (off-white),
  `--foreground: oklch(0.21 0.012 260)` (charcoal), `--primary: oklch(0.51 0.19 272)` (indigo),
  `--primary-foreground: oklch(0.99 0 0)`, `--ring: oklch(0.51 0.19 272)`, keep neutral
  secondary/muted/border. Leave the `.dark` block untouched (app is light-only).
- Cards: `rounded-xl border bg-card shadow-sm`; generous `gap-6`/`p-6` spacing;
  hover states with `transition-colors`; subtle `animate-in fade-in` on view change.

## Behavior notes
- Statistics recompute from the live task array on every render → always up to date.
- Delete requires confirmation (`AlertDialog`); category delete reassigns tasks.
- Form validation: title required (error text under the field, submit blocked).
- Export: JSON = `{ exportedAt, tasks, categories }`; CSV = `tasksToCsv`.
- Clear all data: confirm → `clearAllData()` → toast.
- Toasts via the already-installed `sonner` (`toast.success/error`).

## Verification
1. `bun run typecheck` (repo script: `tsc --noEmit`) — must pass.
2. Manually exercise in the running dev server (port 4000): create, edit, complete/reopen,
   delete, search/filter/sort, category CRUD, refresh persistence, export downloads,
   clear-all confirmation, responsive layout at mobile width.
