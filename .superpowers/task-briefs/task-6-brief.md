# Task 6: Bill List Page

## Context

Home page (Task 5) is done. Now build the Bill List page showing all expenses grouped by date with filter, edit, and delete.

**Working directory:** `d:/记账app/`

## Existing Interfaces

From Task 2:
- `getExpensesByDateRange(range, categoryId?): Promise<ExpenseWithCategory[]>`
  - `ExpenseWithCategory`: extends Expense with `category_name`, `category_icon`, `parent_category_name`
- `deleteExpense(id): Promise<void>`
- `getAllCategories(): Promise<CategoryWithChildren[]>`

From Task 3:
- `useAppStore` with `refreshKey`, `triggerRefresh()`
- `getMonthRange()` in `src/lib/format.ts`

From Task 4:
- `formatMoney()`, `formatDate()` in `src/lib/format.ts`
- `<AddExpenseModal>` with editData support

## Implementation

Write `src/pages/BillList.tsx`:

Layout:
- Top category filter: `<Select>` with all parent categories, allowClear
- If filter active, show "清除筛选" button

Data loading:
- Load expenses for current month using `getMonthRange(currentYear, currentMonth)`
- If categoryFilter is set, pass it to `getExpensesByDateRange`
- Re-fetch when `refreshKey` or `categoryFilter` changes
- Show `Spin` while loading

Display:
- Group expenses by date into a Record<date, ExpenseWithCategory[]>
- Sort dates descending
- For each date group, show header "7月24日" then a `<List>` of expenses
- Each list item shows: category icon (24px), parent/category name, note (or gray "无备注"), amount (¥X.XX) in bold on the right
- Actions: "编辑" button, "删除" Popconfirm with danger DeleteOutlined icon

Edit: click "编辑" → open AddExpenseModal with editData
Delete: confirm → deleteExpense(id) → message.success → triggerRefresh()

Empty state: `<Empty description="暂无账单记录" />`

### Verify build

```bash
npm run build
```

### Commit

```bash
git add .
git commit -m "feat: implement bill list page with filter and edit/delete"
```

## Report

Write to: `d:/记账app/.superpowers/task-briefs/task-6-report.md`
