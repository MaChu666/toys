# Task 7: Statistics Page — Report

## Status

**Completed.** Implemented the Statistics page with monthly/annual toggle, stat cards, and charts. Build passes with zero errors.

## Commits

- `feat: implement statistics page with monthly/annual toggle`

## Build Results

- TypeScript: zero errors
- Vite build: zero errors (one pre-existing chunk size warning, unrelated)
- Dist: index.html, assets/index.css, assets/index.js

## Implementation Details

**File:** `src/pages/Statistics.tsx`

- **Top bar:** Dynamic title (`{year}年{month}月支出统计` / `{year}年支出统计`) on the left, Ant Design `Segmented` control ("月度 | 年度") on the right
- **3 stat cards:**
  - 本月/本年支出 — displays `formatMoney()` value with up/down arrow and percentage change (vsLastMonth for monthly, vsLastYear for annual)
  - 总笔数 — simple count with "笔" suffix
  - 日均支出 — total / days in period (handles current month/year partial periods correctly)
- **Charts (two-column layout):**
  - Left: "分类排行" — `CategoryBarChart` (horizontal bar) fed from aggregated categories
  - Right: "支出趋势" — `TrendLineChart` (line chart) fed from aggregated daily totals
- **Monthly mode:** calls `getMonthlyStats(currentYear, currentMonth)` directly
- **Annual mode:** `getAnnualStats()` loops months 1–12, sums totals/counts, merges category stats (same category_id summed, percentages recalculated), collects all dailyTotals sorted by date, and computes vsLastYear
- **Loading/empty:** `<Spin>` wrapper with conditional `<Empty>` when `count === 0`

## Concerns

- `vsLastMonth` field in `MonthlyStats` is repurposed as `vsLastYear` in annual mode (same field name, different computation). This is pragmatic given the shared type, but could be confusing if the type is used strictly elsewhere.
- Annual mode makes 12 + 12 = 24 sequential DB calls (current year + previous year for comparison). For very large datasets this could be slow; a dedicated `getAnnualStats` SQL query would be more efficient.
