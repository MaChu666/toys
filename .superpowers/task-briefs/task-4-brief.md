# Task 4: Add Expense Modal & Category Picker

## Context

Layout and routing (Task 3) is complete. Now create the reusable components for adding/editing expenses: a cascading category picker and a modal form.

**Working directory:** `d:/记账app/`

## Existing Interfaces

From Task 2 (`src/types/index.ts`):
- `Category`, `CategoryWithChildren`, `AddExpenseInput`, `Expense`
- `getAllCategories(): Promise<CategoryWithChildren[]>` — returns tree structure
- `addExpense(input: AddExpenseInput): Promise<number>` — INSERT
- `updateExpense(id, input): Promise<void>` — UPDATE

From Task 3 (`src/stores/appStore.ts`):
- `triggerRefresh()` — bump to reload data after CRUD

## Implementation

### Step 1: Write format utilities

Create `src/lib/format.ts`:

```ts
/** Format amount as CNY, e.g. 12.5 → "¥12.50" */
export function formatMoney(amount: number): string {
  return `¥${amount.toFixed(2)}`;
}

/** Format date "2026-07-24" → "7月24日" */
export function formatDate(dateStr: string): string {
  const [, month, day] = dateStr.split("-");
  return `${parseInt(month)}月${parseInt(day)}日`;
}

/** Get current date as YYYY-MM-DD */
export function today(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Get month range: first day to first day of next month */
export function getMonthRange(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  return { start, end };
}
```

### Step 2: Write CategoryPicker component

Create `src/components/CategoryPicker.tsx`:

A two-level cascading selector:
1. First `<Select>` for parent categories (shows icon + name, e.g. "🍜 餐饮美食")
2. When parent selected, show second `<Select>` for children categories

Props: `value?: number` (category_id), `onChange?: (categoryId: number) => void`

Auto-select first child when parent changes. Load categories from `getAllCategories()` on mount.

### Step 3: Write AddExpenseModal component

Create `src/components/AddExpenseModal.tsx`:

Props:
```ts
interface Props {
  open: boolean;
  onClose: () => void;
  editData?: { id: number; amount: number; category_id: number; note: string; date: string };
}
```

A modal form using `antd Modal + Form`:
- Amount: `<InputNumber prefix="¥" precision={2} min={0.01}>`
- Category: `<CategoryPicker>`
- Date: `<DatePicker>` with `dayjs` (default today)
- Note: `<Input.TextArea rows={2}>` (optional)

On submit: call `addExpense()` or `updateExpense()` from `expenses.ts`, then `triggerRefresh()` from store.

Support both "add" and "edit" modes — if `editData` is provided, populate form and call update on save.

### Step 4: Verify build

```bash
cd d:/记账app
npm run build
```

Expected: zero TypeScript errors.

### Step 5: Commit

```bash
git add .
git commit -m "feat: add expense modal with category picker"
```

## Verification

- `npm run build` passes with no errors
- CategoryPicker loads categories on mount
- Modal can open and close
- Form validates required fields (amount, category)
- dayjs integration works for date picking

## Report

Write to: `d:/记账app/.superpowers/task-briefs/task-4-report.md`
