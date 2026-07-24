# 收入记账功能 — 设计文档

## 概述

为现有的记账应用增加收入记账能力，支持记录收入流水、收入分类管理、收入/支出综合统计。

## 数据模型

### 新增表：`incomes`

```sql
CREATE TABLE IF NOT EXISTS incomes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL NOT NULL,
  category_id INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (category_id) REFERENCES income_categories(id)
);
CREATE INDEX IF NOT EXISTS idx_incomes_date ON incomes(date);
CREATE INDEX IF NOT EXISTS idx_incomes_category_id ON incomes(category_id);
```

### 新增表：`income_categories`

结构与 `categories` 表相同，存储收入分类。

```sql
CREATE TABLE IF NOT EXISTS income_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  parent_id INTEGER,
  icon TEXT NOT NULL DEFAULT '💰',
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (parent_id) REFERENCES income_categories(id)
);
```

### 种子数据：收入分类

| 一级大类 | 二级小类 |
|---------|---------|
| 💰 工资薪酬 | 工资、奖金、补贴 |
| 🆓 兼职外快 | 兼职、稿费、咨询费 |
| 📈 投资收益 | 基金、股票、利息 |
| 🎁 人情收入 | 红包、礼物 |
| 🏪 其他收入 | 退款、报销、意外收入 |

## 类型定义（TypeScript）

新增以下类型：

- `Income` — 收入记录（字段同 `Expense`）
- `IncomeWithCategory` — 带分类信息的收入记录
- `AddIncomeInput` — 新增收入输入
- `MonthlyIncomeStats` — 月收入统计（结构与 `MonthlyStats` 一致）
- `IncomeCategory` — 可复用 `Category` 类型
- `IncomeCategoryWithChildren` — 可复用 `CategoryWithChildren` 类型
- `ExpenseType` — 字面量联合类型 `'expense' | 'income'`

## 数据操作层

### `src/db/incomes.ts`

与 `src/db/expenses.ts` 对称的 CRUD 操作：

- `addIncome(input: AddIncomeInput): Promise<number>`
- `updateIncome(id, input: Partial<AddIncomeInput>): Promise<void>`
- `deleteIncome(id: number): Promise<void>`
- `getIncomesByDateRange(range: DateRange, categoryId?: number): Promise<IncomeWithCategory[]>`
- `getMonthlyIncomeStats(year: number, month: number): Promise<MonthlyIncomeStats>`

### `src/db/incomeCategories.ts`

与 `src/db/categories.ts` 对称的分类管理操作。考虑将两种分类的通用逻辑提取为 shared 函数，减少重复代码。

### DB 初始化 `src/db/index.ts`

在 `initDatabase()` 中增加 `incomes` 表和 `income_categories` 表的创建及种子数据写入。

## UI 层改动

### 1. 记账弹窗 `AddExpenseModal` → 重构为 `TransactionModal`

- 顶部增加「支出 / 收入」Segmented 切换
- 切换时分类选择器 `CategoryPicker` 加载对应的分类体系（支出分类 vs 收入分类）
- 标题动态切换：「添加支出」/「添加收入」/「编辑支出」/「编辑收入」
- 提交时根据当前类型调用 `addExpense` / `addIncome` 或 `updateExpense` / `updateIncome`

### 2. `CategoryPicker` 支持类型参数

- 新增 `type` prop（`'expense' | 'income'`），控制在两种分类树间切换
- 默认 `'expense'`，保持向后兼容

### 3. 首页仪表盘 `Home`

- **统计卡**：从 2 张扩展到 3 张
  - 本月收入（绿色 ¥xx）
  - 本月支出（红色 ¥xx）
  - 本月结余 = 收入 - 支出（蓝色，负值显示红色）
- **分类占比图**：增加 Segmented 切换「支出分布」/「收入分布」
- **每日趋势图**：改为同时展示收入和支出两条折线（双线对比），或增加切换
- 环比变化：收入展示环比上月增减百分比

### 4. 账单列表 `BillList`

- 收入和支出混合按日期倒序排列，合并为统一的流水列表
- 每行 UI：
  - 收入用绿色 `+¥xxx` 前缀
  - 支出用红色 `-¥xxx` 前缀（或保持现有 `¥xxx`）
  - 分类图标 + 名称 + 备注
- 顶部增加类型筛选：「全部 / 支出 / 收入」
- 编辑/删除功能对两种类型都支持

数据源变更：需要分别查询 `expenses` 和 `incomes`，按日期合并排序后在内存中渲染。

### 5. 统计页面 `Statistics`

- 顶部概览：本月/本年总收入、总支出、净结余
- 日均指标：日均收入 / 日均支出
- 分类排行：用 Segmented 切换「支出排行」/「收入排行」，柱状图展示
- 趋势图：收入和支出两条折线同时展示，便于对比

### 6. 设置页面 `Settings`

- 分类管理：用 Tab 切换「支出分类」/「收入分类」，各自管理对应的分类树
- CSV 导出：增加收入数据导出，或合并导出所有流水

### 7. 图表组件 `ExpenseCharts`

- `CategoryPieChart` → 通用化，支持收入和支出数据分别展示
- `TrendLineChart` → 支持双折线（收入和支出）
- `CategoryBarChart` → 通用化

## 数据流

### 添加收入记录

```
用户点击"记一笔" → 选择"收入" → 填写金额/分类/日期/备注 → 提交
  → TransactionModal 根据类型调用 addIncome()
  → src/db/incomes.ts → Tauri SQL 插件 → SQLite incomes 表
  → 刷新首页/账单列表
```

### 账单列表加载

```
BillList 加载 → 并行查询 getExpensesByDateRange + getIncomesByDateRange
  → 按日期合并排序
  → 根据类型筛选过滤
  → 渲染混合列表
```

## 变更文件清单

| 文件 | 变更类型 |
|------|---------|
| `src/types/index.ts` | 新增 Income 相关类型 |
| `src/db/index.ts` | initDatabase 增加 incomes 表、income_categories 表创建和种子 |
| `src/db/incomes.ts` | 新建 — 收入 CRUD |
| `src/db/incomeCategories.ts` | 新建 — 收入分类 CRUD |
| `src/db/categories.ts` | 提取通用函数供两种分类复用 |
| `src/db/expenses.ts` | 无改动（保持纯支出） |
| `src/components/TransactionModal.tsx` | 新建（从 AddExpenseModal 重构） |
| `src/components/AddExpenseModal.tsx` | 删除（被 TransactionModal 替代） |
| `src/components/CategoryPicker.tsx` | 增加 type prop 支持两种分类 |
| `src/components/ExpenseCharts.tsx` | 通用化，支持双线/双数据源 |
| `src/pages/Home.tsx` | 增加收入卡片、双饼图切换、双线趋势 |
| `src/pages/BillList.tsx` | 混合展示收入和支出 |
| `src/pages/Statistics.tsx` | 统一收入+支出视图 |
| `src/pages/Settings.tsx` | 分类管理增加收入分类 tab |
| `src/lib/format.ts` | 可能新增格式化方法 |
