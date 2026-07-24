# Task 7: Statistics Page

## Context

All core components are built. Now implement the Statistics page with monthly/annual toggle and charts.

**Working directory:** `d:/记账app/`

## Existing Interfaces

From Task 2:
- `getMonthlyStats(year, month): Promise<MonthlyStats>`

From Task 3:
- `useAppStore` with `currentYear`, `currentMonth`

From Task 5:
- `<CategoryBarChart>` and `<TrendLineChart>` in `src/components/ExpenseCharts.tsx`
- `formatMoney()` in `src/lib/format.ts`

## Implementation

Write `src/pages/Statistics.tsx`:

Layout:
- Top bar: title "{year}年{month}月支出统计" on left, Segmented control "月度 | 年度" on right
- 3 stat cards in a Row (same pattern as Home page):
  - 总支出 (with vs previous period %)
  - 总笔数
  - 日均支出
- Two Card columns:
  - Left: "分类排行" with CategoryBarChart (horizontal bar chart)
  - Right: "支出趋势" with TrendLineChart

Data loading for **monthly** mode:
- Call `getMonthlyStats(currentYear, currentMonth)`
- Display as-is

Data loading for **annual** mode:
- Loop through all 12 months calling `getMonthlyStats(currentYear, m)`
- Aggregate totals across all months
- Aggregate category totals (sum same categories across months)
- Collect all daily totals
- Calculate vs previous year
- Show as annual view

Handle loading state with `<Spin>` and empty state with `<Empty>`.

### Verify build

```bash
npm run build
```

### Commit

```bash
git add .
git commit -m "feat: implement statistics page with monthly/annual toggle"
```

## Report

Write to: `d:/记账app/.superpowers/task-briefs/task-7-report.md`
