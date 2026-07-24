# Task 2: Database Layer (Types + SQL Operations)

## Context

This is the second task for the 记账app (expense tracking app). The Tauri + React scaffold is set up from Task 1. Now you need to create the database layer: TypeScript types, SQLite database initialization with seed data, and CRUD functions for categories and expenses.

**Working directory:** `d:/记账app/`

## Interfaces Produced

- `initDatabase(): Promise<void>` — creates tables and seeds categories
- `getAllCategories(): Promise<CategoryWithChildren[]>` — returns categories as tree
- `getCategoriesFlat(): Promise<Category[]>` — returns flat list
- `getCategoryById(id: number): Promise<Category | null>`
- `addCategory(input: AddCategoryInput): Promise<number>`
- `updateCategory(id: number, input: Partial<AddCategoryInput>): Promise<void>`
- `deleteCategory(id: number): Promise<void>` (throws if expenses exist)
- `addExpense(input: AddExpenseInput): Promise<number>`
- `updateExpense(id: number, input: Partial<AddExpenseInput>): Promise<void>`
- `deleteExpense(id: number): Promise<void>`
- `getExpensesByDateRange(range: DateRange, categoryId?: number): Promise<ExpenseWithCategory[]>`
- `getMonthlyStats(year: number, month: number): Promise<MonthlyStats>`

## Steps

### Step 1: Write TypeScript types

Create `src/types/index.ts` with ALL of the following types:

```ts
export interface Category {
  id: number;
  name: string;
  parent_id: number | null;
  icon: string;
  sort_order: number;
}

export interface CategoryWithChildren extends Category {
  children: Category[];
}

export interface Expense {
  id: number;
  amount: number;
  category_id: number;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseWithCategory extends Expense {
  category_name: string;
  category_icon: string;
  parent_category_name: string;
}

export interface AddExpenseInput {
  amount: number;
  category_id: number;
  note?: string;
  date: string;
}

export interface AddCategoryInput {
  name: string;
  parent_id?: number | null;
  icon?: string;
  sort_order?: number;
}

export interface DateRange {
  start: string;
  end: string;
}

export interface CategoryStats {
  category_id: number;
  category_name: string;
  category_icon: string;
  total: number;
  count: number;
  percentage: number;
}

export interface DailyStats {
  date: string;
  total: number;
  count: number;
}

export interface MonthlyStats {
  total: number;
  count: number;
  categories: CategoryStats[];
  dailyTotals: DailyStats[];
  vsLastMonth: number;
}
```

### Step 2: Write database initialization

Create `src/db/index.ts`:

The database module should:
- Use `Database.load("sqlite:jizhang.db")` from `@tauri-apps/plugin-sql`
- Export a `getDb()` singleton function
- Create `categories` and `expenses` tables
- Create indexes on `expenses.date` and `expenses.category_id`
- Seed ALL categories (see Step 3) if the categories table is empty

### Step 3: Seed data

Seed the following two-level category system (10 parent categories):

```
餐饮美食 → 三餐饮食, 外卖, 零食饮品, 水果
交通出行 → 公交地铁, 打车, 停车过路费, 加油, 火车/飞机
居住物业 → 房租/房贷, 水电燃气, 物业费, 维修
购物消费 → 服饰鞋包, 日用百货, 数码电子, 美妆护肤
娱乐休闲 → 电影演出, 运动健身, 游戏, 旅游度假
学习提升 → 书籍, 课程培训, 考试报名
医疗健康 → 门诊, 药品, 体检, 住院
通讯网络 → 手机话费, 宽带
人情社交 → 聚餐聚会, 礼物红包, 恋爱花费
其他 → 快递邮寄, 杂项
```

Each parent category gets an emoji icon (🍜🚗🏠🛍️🎬📚🏥📞🤝📦).

### Step 4: Category CRUD

Create `src/db/categories.ts` with:

- `getAllCategories()` — SELECT * FROM categories, build tree structure in JS
- `getCategoryById(id)` — SELECT * FROM categories WHERE id = $1
- `addCategory(input)` — INSERT INTO categories
- `updateCategory(id, input)` — dynamic UPDATE based on provided fields
- `deleteCategory(id)` — DELETE children first, then parent. Check for expenses referencing this category or its children, and throw if found.
- `getCategoriesFlat()` — flat list for simpler queries

### Step 5: Expense CRUD + statistics

Create `src/db/expenses.ts` with:

- `addExpense(input)` — INSERT with validation that category exists
- `updateExpense(id, input)` — dynamic UPDATE with updated_at
- `deleteExpense(id)` — DELETE by id
- `getExpensesByDateRange(range, categoryId?)` — JOIN with categories to get name/icon/parent_name
- `getMonthlyStats(year, month)` — aggregate query returning MonthlyStats with:
  - Total amount and count for the month
  - Per-category breakdown with percentages
  - Daily totals for trend chart
  - vsLastMonth percentage change

### Step 6: Wire initDatabase into app startup

Modify `src/main.tsx` to call `initDatabase()` before rendering:

```tsx
import { initDatabase } from "./db";

initDatabase().then(() => {
  // original ReactDOM.createRoot code here
});
```

Remove the placeholder App.css content. Keep the CSS import minimal.

### Step 7: Update existing files

- Remove src/App.css default content (keep minimal body styles if needed)
- Update src/App.tsx to be a minimal placeholder (will be expanded in Task 3)
- Keep src/main.tsx clean

## Verification

- `npm run build` passes with no TypeScript errors
- All types are properly exported
- Database functions use proper parameterized queries ($1, $2, etc.)
- Seed data covers all 10 categories and their children
- The deleteCategory function checks for expense references

## Report

Write report to: `d:/记账app/.superpowers/task-briefs/task-2-report.md`

Report format:
- Status: DONE / DONE_WITH_CONCERNS / NEEDS_CONTEXT / BLOCKED
- Commits made
- Test results (npm run build output)
- Concerns
