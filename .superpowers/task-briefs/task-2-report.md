# Task 2: Database Layer — Report

## Status

DONE

## Files Created

| File | Purpose |
|------|---------|
| `src/types/index.ts` | All TypeScript interfaces (Category, Expense, MonthlyStats, etc.) |
| `src/db/index.ts` | Database singleton (`getDb()`), table creation, indexes, seed data |
| `src/db/categories.ts` | Category CRUD: getAllCategories, getCategoriesFlat, getCategoryById, addCategory, updateCategory, deleteCategory |
| `src/db/expenses.ts` | Expense CRUD: addExpense, updateExpense, deleteExpense, getExpensesByDateRange, getMonthlyStats |

## Files Modified

| File | Change |
|------|--------|
| `src/main.tsx` | Wrapped React root render inside `initDatabase().then(...)` |
| `src/db/.gitkeep` | Removed (directory now has real files) |
| `src/types/.gitkeep` | Removed (directory now has real files) |

## Implementation Details

- **Database**: Uses `Database.load("sqlite:jizhang.db")` from `@tauri-apps/plugin-sql` v2 with singleton pattern via `getDb()`
- **Tables**: `categories` (with self-referencing FK for parent/child) and `expenses` (FK to categories)
- **Indexes**: Created on `expenses.date` and `expenses.category_id`
- **Seed data**: 10 parent categories with 2–5 children each, all with emoji icons (seeded only when categories table is empty)
- **Parameterized queries**: All use `$1, $2, ...` syntax
- **deleteCategory**: Fetches child IDs first, checks ALL affected category IDs for expense references in a single query, throws descriptive error if found, then deletes children before parent
- **getMonthlyStats**: Returns totals, per-category breakdown with percentage, daily totals for trend chart, and percentage change vs previous month
- **vsLastMonth logic**: (current - prev) / prev * 100; returns 100 if prev was zero but current is positive; 0 if both zero

## Test Results

```
npm run build

> jizhang-app@0.0.0 build
> tsc -b && vite build

vite v5.4.21 building for production...
✓ 35 modules transformed.
dist/index.html                 0.45 kB │ gzip:  0.30 kB
dist/assets/index-CzjbYsEh.css  0.18 kB │ gzip:  0.16 kB
dist/assets/index-C-ey0NSr.js  145.11 kB │ gzip: 47.24 kB
✓ built in 558ms
```

**Zero TypeScript errors. Zero warnings.**

## Commits Made

- `e3355fc` feat: implement database layer — types, SQL init, category/expense CRUD, monthly stats

## Concerns

None.
