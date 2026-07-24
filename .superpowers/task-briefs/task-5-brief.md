# Task 5: Home Page (Dashboard)

## Context

The modal components (Task 4) are complete. Now build the Home page — the dashboard showing monthly spending overview with charts.

**Working directory:** `d:/记账app/`

## Existing Interfaces

From Task 2:
- `getMonthlyStats(year, month): Promise<MonthlyStats>` — returns { total, count, categories[], dailyTotals[], vsLastMonth }
- `MonthlyStats` has: `total: number, count: number, categories: CategoryStats[], dailyTotals: DailyStats[], vsLastMonth: number`
- `CategoryStats`: `{ category_id, category_name, category_icon, total, count, percentage }`
- `DailyStats`: `{ date, total, count }`

From Task 3:
- `useAppStore` with `currentYear`, `currentMonth`, `refreshKey`
- `getMonthRange()` in `src/lib/format.ts`

From Task 4:
- `formatMoney()` in `src/lib/format.ts`
- `<AddExpenseModal>`

## Implementation

### Step 1: Write constants for chart colors

Create `src/lib/constants.ts`:

```ts
export const CHART_COLORS = [
  "#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0", "#9966FF",
  "#FF9F40", "#FF6384", "#C9CBCF", "#7BC67E", "#E76F9E",
];

export const MONTH_NAMES = [
  "1月", "2月", "3月", "4月", "5月", "6月",
  "7月", "8月", "9月", "10月", "11月", "12月",
];
```

### Step 2: Write chart components

Create `src/components/ExpenseCharts.tsx` with three chart components using Recharts:

1. **CategoryPieChart** — `{ data: CategoryStats[] }`
   - PieChart with innerRadius={50} outerRadius={90} (donut)
   - Label shows category name + percentage
   - Uses CHART_COLORS

2. **TrendLineChart** — `{ data: DailyStats[] }`
   - LineChart with date (MM-DD) on X, amount on Y
   - Blue line (#1677ff), dots, grid, tooltip

3. **CategoryBarChart** — `{ data: CategoryStats[] }`
   - BarChart layout="vertical" for ranking
   - Blue bars, tooltip with ¥ formatting

### Step 3: Write Home page

Write `src/pages/Home.tsx`:

Layout:
- Top bar: month selector `<Select>` (1月-12月) on left, "记一笔" `<Button type="primary" icon={<PlusOutlined />}>` on right
- 3 stat cards in a Row:
  - 本月支出 (total, ¥ format, color red if vsLastMonth > 0 else green)
  - 笔数 (count)
  - 日均支出 (total / days elapsed)
- Two side-by-side Card columns:
  - Left: "分类占比" with CategoryPieChart
  - Right: "每日趋势" with TrendLineChart
- AddExpenseModal (controlled by state)

Data loading:
- Call `getMonthlyStats(currentYear, currentMonth)` on mount and whenever `refreshKey` changes
- Show `Spin` while loading
- Show Empty placeholder if no data

### Step 4: Verify build

```bash
npm run build
```

No TypeScript errors.

### Step 5: Commit

```bash
git add .
git commit -m "feat: implement home page dashboard with charts and stats"
```

## Verification

- Dashboard loads monthly stats
- Charts render with data
- Empty state shown when no records
- Fast记账 button opens modal
- Month selector changes data

## Report

Write to: `d:/记账app/.superpowers/task-briefs/task-5-report.md`
