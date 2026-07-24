# 收入记账功能 — 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为记账app添加收入记账功能，支持记录收入流水、收入分类管理、收入/支出综合统计。

**Architecture:** 新增 `incomes` 表和 `income_categories` 表（与现有 `expenses`/`categories` 结构对称）。TypeScript 类型新增 `Income`/`IncomeWithCategory` 等。UI 层重构记账弹窗为 TransactionModal（支持支出/收入切换），首页/账单/统计/设置四个页面全部适配收支双模式。

**Tech Stack:** Tauri 2.x / React 18 / TypeScript / Ant Design 5.x / SQLite (tauri-plugin-sql)

## 全局约束

- 所有金额单位为人民币元，显示时保留两位小数（`formatMoney` 函数）
- 数据库操作统一封装在 `src/db/` 中，不散落在页面组件里
- UI 组件优先使用 Ant Design 内置组件
- 收入用绿色（`#52c41a`），支出用红色（`#ff4d4f`），结余用蓝色（`#1677ff`）
- 类型定义集中在 `src/types/index.ts`

---

### Task 1: 添加收入相关类型定义

**文件:**
- Modify: `src/types/index.ts`

**接口:**
- Produces: `Income`, `IncomeWithCategory`, `AddIncomeInput`, `MonthlyIncomeStats`, `TransactionType` 类型

- [ ] **Step 1: 在 `src/types/index.ts` 末尾添加收入类型**

追加以下类型定义：

```typescript
// Transaction type for income/expense toggle
export type TransactionType = 'expense' | 'income';

// Income record
export interface Income {
  id: number;
  amount: number;
  category_id: number;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
}

// Income with joined category info
export interface IncomeWithCategory extends Income {
  category_name: string;
  category_icon: string;
  parent_category_name: string;
}

// Input for adding an income record
export interface AddIncomeInput {
  amount: number;
  category_id: number;
  note?: string;
  date: string;
}

// Monthly income statistics (same shape as MonthlyStats)
export interface MonthlyIncomeStats {
  total: number;
  count: number;
  categories: CategoryStats[];
  dailyTotals: DailyStats[];
  vsLastMonth: number;
}

// Unified transaction type for mixed bill list
export interface TransactionItem {
  id: number;
  type: TransactionType;
  amount: number;
  category_id: number;
  category_name: string;
  category_icon: string;
  parent_category_name: string;
  note: string;
  date: string;
  created_at: string;
  updated_at: string;
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/types/index.ts
git commit -m "feat: add income-related type definitions"
```

---

### Task 2: 数据库初始化 — 增加 incomes 表和 income_categories 表

**文件:**
- Modify: `src/db/index.ts`

**接口:**
- Consumes: 无（独立任务）
- Produces: 应用启动时自动创建 `incomes` 和 `income_categories` 表，并写入收入分类种子数据

- [ ] **Step 1: 在 `src/db/index.ts` 的 `initDatabase()` 中添加建表语句**

在 `CREATE TABLE IF NOT EXISTS expenses` 之后追加：

```typescript
// Create income_categories table
await database.execute(`
  CREATE TABLE IF NOT EXISTS income_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    parent_id INTEGER,
    icon TEXT NOT NULL DEFAULT '💰',
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (parent_id) REFERENCES income_categories(id)
  )
`);

// Create incomes table
await database.execute(`
  CREATE TABLE IF NOT EXISTS incomes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    category_id INTEGER NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (category_id) REFERENCES income_categories(id)
  )
`);

// Create indexes for incomes
await database.execute(
  "CREATE INDEX IF NOT EXISTS idx_incomes_date ON incomes(date)"
);
await database.execute(
  "CREATE INDEX IF NOT EXISTS idx_incomes_category_id ON incomes(category_id)"
);
```

- [ ] **Step 2: 在 `seedCategories` 函数之后添加 `seedIncomeCategories`**

```typescript
async function seedIncomeCategories(database: Database): Promise<void> {
  const groups: CategoryGroup[] = [
    { name: "工资薪酬", icon: "💰", children: ["工资", "奖金", "补贴"] },
    { name: "兼职外快", icon: "🆓", children: ["兼职", "稿费", "咨询费"] },
    { name: "投资收益", icon: "📈", children: ["基金", "股票", "利息"] },
    { name: "人情收入", icon: "🎁", children: ["红包", "礼物"] },
    { name: "其他收入", icon: "🏪", children: ["退款", "报销", "意外收入"] },
  ];

  for (let parentIdx = 0; parentIdx < groups.length; parentIdx++) {
    const group = groups[parentIdx];
    const parentResult = await database.execute(
      "INSERT INTO income_categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
      [group.name, null, group.icon, parentIdx]
    );
    const parentId = parentResult.lastInsertId!;
    for (let childIdx = 0; childIdx < group.children.length; childIdx++) {
      await database.execute(
        "INSERT INTO income_categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
        [group.children[childIdx], parentId, group.icon, childIdx]
      );
    }
  }
}
```

- [ ] **Step 3: 在 `initDatabase` 的 categories seed 之后调用 `seedIncomeCategories`**

```typescript
// Seed income categories if the table is empty
const incomeCategoryRows = await database.select<{ count: number }[]>(
  "SELECT COUNT(*) as count FROM income_categories"
);
if (incomeCategoryRows[0].count === 0) {
  await seedIncomeCategories(database);
}
```

- [ ] **Step 4: Commit**

```bash
git add -A src/db/index.ts
git commit -m "feat: add incomes and income_categories tables to DB init"
```

---

### Task 3: 创建收入分类数据操作层

**文件:**
- Create: `src/db/incomeCategories.ts`

**接口:**
- Consumes: `Category`, `CategoryWithChildren`, `AddCategoryInput` 类型（来自 `@/types`）
- Produces: `getAllIncomeCategories()`, `getIncomeCategoriesFlat()`, `getIncomeCategoryById()`, `addIncomeCategory()`, `updateIncomeCategory()`, `deleteIncomeCategory()`

- [ ] **Step 1: 创建 `src/db/incomeCategories.ts`**

```typescript
import { getDb } from ".";
import type { Category, CategoryWithChildren, AddCategoryInput } from "@/types";

const TABLE = "income_categories";

/**
 * Get all income categories as a tree structure (parents with children nested).
 */
export async function getAllIncomeCategories(): Promise<CategoryWithChildren[]> {
  const db = await getDb();
  const rows = await db.select<Category[]>(
    `SELECT * FROM ${TABLE} ORDER BY sort_order, id`
  );

  const parents = new Map<number, CategoryWithChildren>();
  const children: Category[] = [];

  for (const row of rows) {
    if (row.parent_id === null) {
      parents.set(row.id, { ...row, children: [] });
    } else {
      children.push(row);
    }
  }

  for (const child of children) {
    const parent = parents.get(child.parent_id!);
    if (parent) {
      parent.children.push(child);
    }
  }

  return Array.from(parents.values());
}

/**
 * Get all income categories as a flat list.
 */
export async function getIncomeCategoriesFlat(): Promise<Category[]> {
  const db = await getDb();
  return db.select<Category[]>(
    `SELECT * FROM ${TABLE} ORDER BY sort_order, id`
  );
}

/**
 * Get a single income category by ID.
 */
export async function getIncomeCategoryById(
  id: number
): Promise<Category | null> {
  const db = await getDb();
  const rows = await db.select<Category[]>(
    `SELECT * FROM ${TABLE} WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

/**
 * Add a new income category. Returns the new category's ID.
 */
export async function addIncomeCategory(input: AddCategoryInput): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO ${TABLE} (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)`,
    [input.name, input.parent_id ?? null, input.icon ?? "💰", input.sort_order ?? 0]
  );
  return result.lastInsertId!;
}

/**
 * Update an existing income category.
 */
export async function updateIncomeCategory(
  id: number,
  input: Partial<AddCategoryInput>
): Promise<void> {
  const db = await getDb();
  const entries = Object.entries(input).filter(
    ([_, v]) => v !== undefined
  ) as [string, string | number | null][];
  if (entries.length === 0) return;

  const setClauses = entries.map(([key], i) => `${key} = $${i + 1}`);
  const values = entries.map(([_, v]) => v);

  values.push(id);
  await db.execute(
    `UPDATE ${TABLE} SET ${setClauses.join(", ")} WHERE id = $${entries.length + 1}`,
    values
  );
}

/**
 * Delete an income category and its children.
 * Throws if any incomes reference this category or its children.
 */
export async function deleteIncomeCategory(id: number): Promise<void> {
  const db = await getDb();

  const children = await db.select<Category[]>(
    `SELECT * FROM ${TABLE} WHERE parent_id = $1`,
    [id]
  );
  const childIds = children.map((c) => c.id);
  const allIds = [id, ...childIds];

  const placeholders = allIds.map((_, i) => `$${i + 1}`).join(", ");
  const expenseCheck = await db.select<{ count: number }[]>(
    `SELECT COUNT(*) as count FROM incomes WHERE category_id IN (${placeholders})`,
    allIds
  );

  if (expenseCheck[0].count > 0) {
    throw new Error(
      `Cannot delete category: ${expenseCheck[0].count} income record(s) still reference this category or its children`
    );
  }

  for (const childId of childIds) {
    await db.execute(`DELETE FROM ${TABLE} WHERE id = $1`, [childId]);
  }
  await db.execute(`DELETE FROM ${TABLE} WHERE id = $1`, [id]);
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/db/incomeCategories.ts
git commit -m "feat: add income categories CRUD operations"
```

---

### Task 4: 创建收入记录数据操作层

**文件:**
- Create: `src/db/incomes.ts`

**接口:**
- Consumes: `IncomeWithCategory`, `AddIncomeInput`, `DateRange`, `MonthlyIncomeStats`, `CategoryStats`, `DailyStats` 类型
- Produces: `addIncome()`, `updateIncome()`, `deleteIncome()`, `getIncomesByDateRange()`, `getMonthlyIncomeStats()`

- [ ] **Step 1: 创建 `src/db/incomes.ts`**

```typescript
import { getDb } from ".";
import type {
  IncomeWithCategory,
  AddIncomeInput,
  DateRange,
  MonthlyIncomeStats,
  CategoryStats,
  DailyStats,
} from "@/types";

export async function addIncome(input: AddIncomeInput): Promise<number> {
  const db = await getDb();

  const categoryCheck = await db.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM income_categories WHERE id = $1",
    [input.category_id]
  );
  if (categoryCheck[0].count === 0) {
    throw new Error(`Income category with id ${input.category_id} does not exist`);
  }

  const result = await db.execute(
    "INSERT INTO incomes (amount, category_id, note, date) VALUES ($1, $2, $3, $4)",
    [input.amount, input.category_id, input.note ?? "", input.date]
  );
  return result.lastInsertId!;
}

export async function updateIncome(
  id: number,
  input: Partial<AddIncomeInput>
): Promise<void> {
  const db = await getDb();

  const entries = Object.entries(input).filter(
    ([_, v]) => v !== undefined
  ) as [string, string | number][];

  if (entries.length === 0) return;

  const setClauses = entries.map(([key], i) => `${key} = $${i + 1}`);
  const values = entries.map(([_, v]) => v);

  setClauses.push(`updated_at = datetime('now', 'localtime')`);

  values.push(id);
  await db.execute(
    `UPDATE incomes SET ${setClauses.join(", ")} WHERE id = $${entries.length + 1}`,
    values
  );
}

export async function deleteIncome(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM incomes WHERE id = $1", [id]);
}

export async function getIncomesByDateRange(
  range: DateRange,
  categoryId?: number
): Promise<IncomeWithCategory[]> {
  const db = await getDb();

  let query = `
    SELECT e.*,
           c.name AS category_name,
           c.icon AS category_icon,
           COALESCE(p.name, '') AS parent_category_name
    FROM incomes e
    JOIN income_categories c ON e.category_id = c.id
    LEFT JOIN income_categories p ON c.parent_id = p.id
    WHERE e.date >= $1 AND e.date <= $2
  `;
  const values: unknown[] = [range.start, range.end];

  if (categoryId !== undefined) {
    query += ` AND (e.category_id = $${values.length + 1} OR c.parent_id = $${values.length + 1})`;
    values.push(categoryId);
  }

  query += " ORDER BY e.date DESC, e.id DESC";

  return db.select<IncomeWithCategory[]>(query, values);
}

export async function getMonthlyIncomeStats(
  year: number,
  month: number
): Promise<MonthlyIncomeStats> {
  const db = await getDb();

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;

  let nextYear = year;
  let nextMonth = month + 1;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear++;
  }
  const endDate = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;

  const totals = await db.select<{ total: number; count: number }[]>(
    `SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
     FROM incomes
     WHERE date >= $1 AND date < $2`,
    [startDate, endDate]
  );
  const monthTotal = totals[0].total;
  const monthCount = totals[0].count;

  const rawCategories = await db.select<
    {
      category_id: number;
      category_name: string;
      category_icon: string;
      total: number;
      count: number;
    }[]
  >(
    `SELECT c.id AS category_id,
            c.name AS category_name,
            c.icon AS category_icon,
            SUM(e.amount) AS total,
            COUNT(*) AS count
     FROM incomes e
     JOIN income_categories c ON e.category_id = c.id
     WHERE e.date >= $1 AND e.date < $2
     GROUP BY c.id, c.name, c.icon
     ORDER BY total DESC`,
    [startDate, endDate]
  );

  const categories: CategoryStats[] = rawCategories.map((cat) => ({
    ...cat,
    percentage:
      monthTotal > 0 ? Math.round((cat.total / monthTotal) * 10000) / 100 : 0,
  }));

  const dailyTotals = await db.select<DailyStats[]>(
    `SELECT date,
            SUM(amount) AS total,
            COUNT(*) AS count
     FROM incomes
     WHERE date >= $1 AND date < $2
     GROUP BY date
     ORDER BY date`,
    [startDate, endDate]
  );

  // vsLastMonth
  let prevYear = year;
  let prevMonth = month - 1;
  if (prevMonth < 1) {
    prevMonth = 12;
    prevYear--;
  }
  const prevStartDate = `${prevYear}-${String(prevMonth).padStart(2, "0")}-01`;

  let prevEndYear = prevYear;
  let prevEndMonth = prevMonth + 1;
  if (prevEndMonth > 12) {
    prevEndMonth = 1;
    prevEndYear++;
  }
  const prevEndDate = `${prevEndYear}-${String(prevEndMonth).padStart(2, "0")}-01`;

  const prevTotals = await db.select<{ total: number }[]>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM incomes
     WHERE date >= $1 AND date < $2`,
    [prevStartDate, prevEndDate]
  );
  const prevTotal = prevTotals[0].total;

  let vsLastMonth: number;
  if (prevTotal > 0) {
    vsLastMonth = Math.round(((monthTotal - prevTotal) / prevTotal) * 10000) / 100;
  } else if (monthTotal > 0) {
    vsLastMonth = 100;
  } else {
    vsLastMonth = 0;
  }

  return {
    total: monthTotal,
    count: monthCount,
    categories,
    dailyTotals,
    vsLastMonth,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/db/incomes.ts
git commit -m "feat: add incomes CRUD and stats operations"
```

---

### Task 5: CategoryPicker 增加类型支持

**文件:**
- Modify: `src/components/CategoryPicker.tsx`

**接口:**
- Consumes: TransactionType 类型
- Produces: 接受 `type` prop，根据类型加载对应分类树

- [ ] **Step 1: 修改 `CategoryPicker.tsx` 支持 `type` prop**

```typescript
import { useEffect, useState } from "react";
import { Select } from "antd";
import { getAllCategories } from "@/db/categories";
import { getAllIncomeCategories } from "@/db/incomeCategories";
import type { CategoryWithChildren, TransactionType } from "@/types";

interface Props {
  value?: number;
  onChange?: (categoryId: number) => void;
  type?: TransactionType;  // NEW
}

export default function CategoryPicker({ value, onChange, type = "expense" }: Props) {
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [parentId, setParentId] = useState<number | null>(null);

  useEffect(() => {
    const loader = type === "income" ? getAllIncomeCategories : getAllCategories;
    loader().then(setCategories);
  }, [type]);  // Re-fetch when type changes

  // Derive parent ID from the current value when categories or value changes
  useEffect(() => {
    if (value === undefined || value === null) {
      setParentId(null);
      return;
    }
    for (const parent of categories) {
      if (parent.id === value) {
        setParentId(parent.id);
        return;
      }
      for (const child of parent.children) {
        if (child.id === value) {
          setParentId(parent.id);
          return;
        }
      }
    }
    setParentId(null);
  }, [value, categories]);

  const handleParentChange = (newParentId: number) => {
    setParentId(newParentId);
    const parent = categories.find((c) => c.id === newParentId);
    if (parent && parent.children.length > 0) {
      onChange?.(parent.children[0].id);
    }
  };

  const selectedParent = categories.find((c) => c.id === parentId);
  const hasChildren = selectedParent && selectedParent.children.length > 0;

  return (
    <div style={{ display: "flex", gap: 8 }}>
      <Select
        placeholder={type === "income" ? "选择收入分类" : "选择分类"}
        value={parentId}
        onChange={handleParentChange}
        style={{ flex: 1 }}
        options={categories.map((cat) => ({
          value: cat.id,
          label: `${cat.icon} ${cat.name}`,
        }))}
      />
      {hasChildren && (
        <Select
          placeholder="选择子分类"
          value={value ?? undefined}
          onChange={onChange}
          style={{ flex: 1 }}
          options={selectedParent!.children.map((child) => ({
            value: child.id,
            label: child.name,
          }))}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/components/CategoryPicker.tsx
git commit -m "feat: CategoryPicker supports income/expense type switching"
```

---

### Task 6: 重构记账弹窗为 TransactionModal

**文件:**
- Create: `src/components/TransactionModal.tsx`
- Delete: `src/components/AddExpenseModal.tsx`

**接口:**
- Consumes: `TransactionType`, `AddExpenseInput`, `AddIncomeInput`
- Produces: 统一记账弹窗，支持支出/收入切换

- [ ] **Step 1: 创建 `src/components/TransactionModal.tsx`**

```typescript
import { useEffect, useState } from "react";
import { Modal, Form, InputNumber, DatePicker, Input, Segmented, message } from "antd";
import dayjs from "dayjs";
import CategoryPicker from "./CategoryPicker";
import { addExpense, updateExpense } from "@/db/expenses";
import { addIncome, updateIncome } from "@/db/incomes";
import { useAppStore } from "@/stores/appStore";
import { today } from "@/lib/format";
import type { TransactionType, AddExpenseInput, AddIncomeInput } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  editData?: {
    id: number;
    amount: number;
    category_id: number;
    note: string;
    date: string;
  };
  defaultType?: TransactionType;
}

export default function TransactionModal({ open, onClose, editData, defaultType = "expense" }: Props) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [txType, setTxType] = useState<TransactionType>(defaultType);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);

  useEffect(() => {
    if (open) {
      setTxType(defaultType);
      if (editData) {
        form.setFieldsValue({
          amount: editData.amount,
          category_id: editData.category_id,
          date: dayjs(editData.date),
          note: editData.note,
        });
      } else {
        form.resetFields();
      }
    }
  }, [open, editData, form, defaultType]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      const common = {
        amount: values.amount,
        category_id: values.category_id,
        date: values.date.format("YYYY-MM-DD"),
        note: values.note ?? "",
      };

      if (txType === "expense") {
        if (editData) {
          await updateExpense(editData.id, common as AddExpenseInput);
        } else {
          await addExpense(common as AddExpenseInput);
        }
      } else {
        if (editData) {
          await updateIncome(editData.id, common as AddIncomeInput);
        } else {
          await addIncome(common as AddIncomeInput);
        }
      }

      message.success(editData ? "修改成功" : "添加成功");
      triggerRefresh();
      onClose();
    } catch (err) {
      if (err && typeof err === "object" && "errorFields" in err) {
        return;
      }
      message.error("操作失败");
    } finally {
      setLoading(false);
    }
  };

  const title = editData
    ? (txType === "expense" ? "编辑支出" : "编辑收入")
    : (txType === "expense" ? "添加支出" : "添加收入");

  const amountColor = txType === "income" ? "#52c41a" : undefined;

  return (
    <Modal
      title={title}
      open={open}
      onOk={handleOk}
      onCancel={onClose}
      confirmLoading={loading}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ date: dayjs(today()) }}
      >
        <Form.Item label="类型">
          <Segmented
            block
            value={txType}
            onChange={(val) => setTxType(val as TransactionType)}
            options={[
              { value: "expense", label: "支出" },
              { value: "income", label: "收入" },
            ]}
          />
        </Form.Item>
        <Form.Item
          name="amount"
          label="金额"
          rules={[
            { required: true, message: "请输入金额" },
            { type: "number", min: 0.01, message: "金额必须大于0" },
          ]}
        >
          <InputNumber
            prefix="¥"
            precision={2}
            min={0.01}
            style={{ width: "100%" }}
            placeholder="0.00"
          />
        </Form.Item>
        <Form.Item
          name="category_id"
          label="分类"
          rules={[{ required: true, message: "请选择分类" }]}
        >
          <CategoryPicker type={txType} />
        </Form.Item>
        <Form.Item
          name="date"
          label="日期"
          rules={[{ required: true, message: "请选择日期" }]}
        >
          <DatePicker style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item name="note" label="备注">
          <Input.TextArea rows={2} placeholder="可选" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
```

- [ ] **Step 2: 删除 `src/components/AddExpenseModal.tsx`**

```bash
rm src/components/AddExpenseModal.tsx
```

- [ ] **Step 3: Commit**

```bash
git add -A src/components/TransactionModal.tsx
git rm src/components/AddExpenseModal.tsx
git commit -m "feat: replace AddExpenseModal with TransactionModal supporting income/expense"
```

---

### Task 7: 更新图表组件支持双数据

**文件:**
- Modify: `src/components/ExpenseCharts.tsx`

- [ ] **Step 1: 重命名并扩展图表组件**

将 `TrendLineChart` 改为支持双线（收入+支出），新增 `DualTrendLineChart`：

```typescript
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar,
} from "recharts";
import { CHART_COLORS } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import type { CategoryStats, DailyStats } from "@/types";

interface CategoryPieChartProps {
  data: CategoryStats[];
}

interface TrendLineChartProps {
  data: DailyStats[];
}

interface DualTrendLineChartProps {
  expenseData: DailyStats[];
  incomeData: DailyStats[];
}

interface CategoryBarChartProps {
  data: CategoryStats[];
}

export function CategoryPieChart({ data }: CategoryPieChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          dataKey="total"
          nameKey="category_name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={90}
          label={({ name, percent }: { name?: string; percent?: number }) =>
            `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`
          }
        >
          {data.map((_, index) => (
            <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value: unknown) => formatMoney(Number(value))} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function TrendLineChart({ data }: TrendLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="date"
          tickFormatter={(val: string) => val.slice(5)}
        />
        <YAxis />
        <Tooltip
          formatter={(value: unknown) => [formatMoney(Number(value)), "金额"]}
          labelFormatter={(label) => String(label).slice(5)}
        />
        <Line
          type="monotone"
          dataKey="total"
          stroke="#1677ff"
          strokeWidth={2}
          dot={{ r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DualTrendLineChart({ expenseData, incomeData }: DualTrendLineChartProps) {
  // Merge expense and income data into a single array by date
  const dateMap = new Map<string, { date: string; expense: number; income: number }>();

  for (const d of expenseData) {
    dateMap.set(d.date, { date: d.date, expense: d.total, income: 0 });
  }
  for (const d of incomeData) {
    const existing = dateMap.get(d.date);
    if (existing) {
      existing.income = d.total;
    } else {
      dateMap.set(d.date, { date: d.date, expense: 0, income: d.total });
    }
  }

  const mergedData = Array.from(dateMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={mergedData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="date"
          tickFormatter={(val: string) => val.slice(5)}
        />
        <YAxis />
        <Tooltip
          formatter={(value: unknown, name: string) => [
            formatMoney(Number(value)),
            name === "expense" ? "支出" : "收入",
          ]}
          labelFormatter={(label) => String(label).slice(5)}
        />
        <Line
          type="monotone"
          dataKey="expense"
          name="expense"
          stroke="#ff4d4f"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
        <Line
          type="monotone"
          dataKey="income"
          name="income"
          stroke="#52c41a"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CategoryBarChart({ data }: CategoryBarChartProps) {
  const sortedData = [...data].sort((a, b) => b.total - a.total);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={sortedData} layout="vertical" margin={{ left: 10, right: 10 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" />
        <YAxis type="category" dataKey="category_name" width={80} />
        <Tooltip
          formatter={(value: unknown) => formatMoney(Number(value))}
          labelStyle={{ fontWeight: "bold" }}
        />
        <Bar dataKey="total" fill="#1677ff" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/components/ExpenseCharts.tsx
git commit -m "feat: add DualTrendLineChart for income/expense dual-line display"
```

---

### Task 8: 更新首页仪表盘

**文件:**
- Modify: `src/pages/Home.tsx`

- [ ] **Step 1: 重写 `Home.tsx` 以支持收入数据**

核心变化：
1. 同时加载 `getMonthlyStats` 和 `getMonthlyIncomeStats`
2. 三张统计卡：收入（绿）、支出（红）、结余（蓝）
3. 饼图支持切换收支
4. 趋势线改为双线对比

完整文件内容：

```typescript
import { useEffect, useState, useCallback } from "react";
import {
  Row, Col, Card, Statistic, Select, Button, Spin, Empty, Space, Segmented,
} from "antd";
import { PlusOutlined, ArrowUpOutlined, ArrowDownOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getMonthlyStats } from "@/db/expenses";
import { getMonthlyIncomeStats } from "@/db/incomes";
import { formatMoney } from "@/lib/format";
import { MONTH_NAMES } from "@/lib/constants";
import { CategoryPieChart, DualTrendLineChart } from "@/components/ExpenseCharts";
import TransactionModal from "@/components/TransactionModal";
import type { MonthlyStats, TransactionType } from "@/types";

function getDaysElapsed(year: number, month: number): number {
  const now = new Date();
  if (year === now.getFullYear() && month === now.getMonth() + 1) {
    return now.getDate();
  }
  return new Date(year, month, 0).getDate();
}

export default function Home() {
  const { currentYear, currentMonth, setCurrentMonth, refreshKey } = useAppStore();
  const [expenseStats, setExpenseStats] = useState<MonthlyStats | null>(null);
  const [incomeStats, setIncomeStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [chartType, setChartType] = useState<TransactionType>("expense");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [expense, income] = await Promise.all([
          getMonthlyStats(currentYear, currentMonth),
          getMonthlyIncomeStats(currentYear, currentMonth),
        ]);
        if (!cancelled) {
          setExpenseStats(expense);
          setIncomeStats(income);
        }
      } catch (err) {
        console.error("Failed to load stats:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [currentYear, currentMonth, refreshKey]);

  const handleMonthChange = useCallback((month: number) => {
    setCurrentMonth(currentYear, month);
  }, [currentYear, setCurrentMonth]);

  const daysElapsed = getDaysElapsed(currentYear, currentMonth);

  const incomeTotal = incomeStats?.total ?? 0;
  const expenseTotal = expenseStats?.total ?? 0;
  const balance = incomeTotal - expenseTotal;
  const incomeCount = incomeStats?.count ?? 0;
  const expenseCount = expenseStats?.count ?? 0;

  // Income vs last month
  const incomeVsLastMonth = incomeStats?.vsLastMonth ?? 0;
  const incomeVsColor = incomeVsLastMonth > 0 ? "#52c41a" : incomeVsLastMonth < 0 ? "#ff4d4f" : "#999";
  const incomeVsIcon = incomeVsLastMonth > 0 ? <ArrowUpOutlined /> : incomeVsLastMonth < 0 ? <ArrowDownOutlined /> : null;

  // Expense vs last month
  const expenseVsLastMonth = expenseStats?.vsLastMonth ?? 0;
  const expenseVsColor = expenseVsLastMonth > 0 ? "#ff4d4f" : expenseVsLastMonth < 0 ? "#52c41a" : "#999";
  const expenseVsIcon = expenseVsLastMonth > 0 ? <ArrowUpOutlined /> : expenseVsLastMonth < 0 ? <ArrowDownOutlined /> : null;

  const noData = (expenseStats?.count ?? 0) === 0 && (incomeStats?.count ?? 0) === 0;

  // Select which data to show in pie chart
  const pieData = chartType === "income"
    ? incomeStats?.categories ?? []
    : expenseStats?.categories ?? [];

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      {/* Top bar */}
      <Row justify="space-between" align="middle">
        <Col>
          <Select
            value={currentMonth}
            onChange={handleMonthChange}
            style={{ width: 120 }}
            options={MONTH_NAMES.map((name, idx) => ({
              value: idx + 1,
              label: name,
            }))}
          />
        </Col>
        <Col>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setModalOpen(true)}
          >
            记一笔
          </Button>
        </Col>
      </Row>

      <Spin spinning={loading}>
        {noData ? (
          <Empty description="暂无数据" style={{ marginTop: 60 }} />
        ) : (
          <>
            {/* Stat cards: Income | Expense | Balance */}
            <Row gutter={16}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="本月收入"
                    value={incomeTotal}
                    formatter={() => formatMoney(incomeTotal)}
                    valueStyle={{ color: "#52c41a", fontSize: 28 }}
                    suffix={
                      incomeVsIcon ? (
                        <span style={{ fontSize: 14, color: incomeVsColor, marginLeft: 8 }}>
                          {incomeVsIcon} {Math.abs(incomeVsLastMonth)}%
                        </span>
                      ) : undefined
                    }
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="本月支出"
                    value={expenseTotal}
                    formatter={() => formatMoney(expenseTotal)}
                    valueStyle={{ color: "#ff4d4f", fontSize: 28 }}
                    suffix={
                      expenseVsIcon ? (
                        <span style={{ fontSize: 14, color: expenseVsColor, marginLeft: 8 }}>
                          {expenseVsIcon} {Math.abs(expenseVsLastMonth)}%
                        </span>
                      ) : undefined
                    }
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="本月结余"
                    value={balance}
                    formatter={() => formatMoney(balance)}
                    valueStyle={{
                      color: balance >= 0 ? "#1677ff" : "#ff4d4f",
                      fontSize: 28,
                    }}
                  />
                </Card>
              </Col>
            </Row>

            {/* Charts */}
            <Row gutter={16}>
              <Col span={12}>
                <Card
                  title={
                    <Space>
                      <span>分类占比</span>
                      <Segmented
                        size="small"
                        value={chartType}
                        onChange={(val) => setChartType(val as TransactionType)}
                        options={[
                          { value: "expense", label: "支出" },
                          { value: "income", label: "收入" },
                        ]}
                      />
                    </Space>
                  }
                >
                  {pieData.length > 0 ? (
                    <CategoryPieChart data={pieData} />
                  ) : (
                    <Empty description="暂无分类数据" />
                  )}
                </Card>
              </Col>
              <Col span={12}>
                <Card title="每日收支趋势">
                  {(expenseStats?.dailyTotals.length ?? 0) > 0 || (incomeStats?.dailyTotals.length ?? 0) > 0 ? (
                    <DualTrendLineChart
                      expenseData={expenseStats?.dailyTotals ?? []}
                      incomeData={incomeStats?.dailyTotals ?? []}
                    />
                  ) : (
                    <Empty description="暂无每日数据" />
                  )}
                </Card>
              </Col>
            </Row>

            {/* Summary row */}
            <Row gutter={16}>
              <Col span={12}>
                <Card>
                  <Statistic title="支出笔数" value={expenseCount} suffix="笔" />
                </Card>
              </Col>
              <Col span={12}>
                <Card>
                  <Statistic title="收入笔数" value={incomeCount} suffix="笔" />
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Spin>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </Space>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/pages/Home.tsx
git commit -m "feat: update Home page with income cards and dual charts"
```

---

### Task 9: 更新账单列表支持收支混合展示

**文件:**
- Modify: `src/pages/BillList.tsx`

- [ ] **Step 1: 重写 `BillList.tsx` 支持收支混合**

核心变化：
1. 并行加载支出和收入数据
2. 合并按日期排序
3. 收入用绿色 +¥，支出用红色 -¥
4. 顶部增加「全部/支出/收入」筛选
5. 编辑/删除支持两种类型

```typescript
import { useEffect, useState, useCallback } from "react";
import {
  Select, Button, Spin, Empty, List, Popconfirm, message, Space, Typography, Segmented,
} from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getExpensesByDateRange, deleteExpense } from "@/db/expenses";
import { getIncomesByDateRange, deleteIncome } from "@/db/incomes";
import { getAllCategories } from "@/db/categories";
import { getAllIncomeCategories } from "@/db/incomeCategories";
import { getMonthRange, formatMoney, formatDate } from "@/lib/format";
import TransactionModal from "@/components/TransactionModal";
import type {
  ExpenseWithCategory, IncomeWithCategory,
  CategoryWithChildren, TransactionItem, TransactionType,
} from "@/types";

type FilterType = "all" | "expense" | "income";

export default function BillList() {
  const { currentYear, currentMonth, refreshKey, triggerRefresh } = useAppStore();
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>(undefined);
  const [expenseCategories, setExpenseCategories] = useState<CategoryWithChildren[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<CategoryWithChildren[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState<{
    id: number;
    amount: number;
    category_id: number;
    note: string;
    date: string;
  } | undefined>(undefined);
  const [editType, setEditType] = useState<TransactionType>("expense");

  // Load categories for filter dropdowns
  useEffect(() => {
    getAllCategories().then(setExpenseCategories);
    getAllIncomeCategories().then(setIncomeCategories);
  }, []);

  // Load all transactions
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const range = getMonthRange(currentYear, currentMonth);

        const [expenses, incomes] = await Promise.all([
          getExpensesByDateRange(range, categoryFilter),
          getIncomesByDateRange(range, categoryFilter),
        ]);

        // Merge into TransactionItem[]
        const expenseItems: TransactionItem[] = expenses.map((e) => ({
          ...e,
          type: "expense" as const,
        }));
        const incomeItems: TransactionItem[] = incomes.map((i) => ({
          id: i.id,
          type: "income" as const,
          amount: i.amount,
          category_id: i.category_id,
          category_name: i.category_name,
          category_icon: i.category_icon,
          parent_category_name: i.parent_category_name,
          note: i.note,
          date: i.date,
          created_at: i.created_at,
          updated_at: i.updated_at,
        }));

        const all = [...expenseItems, ...incomeItems].sort((a, b) => {
          const dateCmp = b.date.localeCompare(a.date);
          if (dateCmp !== 0) return dateCmp;
          return b.id - a.id;
        });

        if (!cancelled) setTransactions(all);
      } catch (err) {
        console.error("Failed to load transactions:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [currentYear, currentMonth, refreshKey, categoryFilter]);

  // Filter by type
  const filtered = transactions.filter(
    (t) => filterType === "all" || t.type === filterType
  );

  // Group by date
  const grouped = filtered.reduce<Record<string, TransactionItem[]>>((acc, item) => {
    if (!acc[item.date]) acc[item.date] = [];
    acc[item.date].push(item);
    return acc;
  }, {});

  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const handleEdit = (item: TransactionItem) => {
    setEditType(item.type);
    setEditData({
      id: item.id,
      amount: item.amount,
      category_id: item.category_id,
      note: item.note,
      date: item.date,
    });
    setModalOpen(true);
  };

  const handleDelete = async (item: TransactionItem) => {
    try {
      if (item.type === "expense") {
        await deleteExpense(item.id);
      } else {
        await deleteIncome(item.id);
      }
      message.success("删除成功");
      triggerRefresh();
    } catch (err) {
      message.error("删除失败");
    }
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setEditData(undefined);
  };

  // Build filter category options based on current type filter
  const filterCategoryOptions =
    filterType === "income"
      ? incomeCategories
      : filterType === "expense"
        ? expenseCategories
        : [...expenseCategories, ...incomeCategories];

  const noData = !loading && filtered.length === 0;

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      {/* Filters */}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Segmented
          value={filterType}
          onChange={(val) => {
            setFilterType(val as FilterType);
            setCategoryFilter(undefined);
          }}
          options={[
            { value: "all", label: "全部" },
            { value: "expense", label: "支出" },
            { value: "income", label: "收入" },
          ]}
        />
        <Select
          allowClear
          placeholder="按分类筛选"
          style={{ width: 200 }}
          value={categoryFilter}
          onChange={(val) => setCategoryFilter(val ?? undefined)}
          options={filterCategoryOptions.map((cat) => ({
            value: cat.id,
            label: `${cat.icon} ${cat.name}`,
          }))}
        />
        {categoryFilter !== undefined && (
          <Button size="small" onClick={() => setCategoryFilter(undefined)}>
            清除筛选
          </Button>
        )}
      </div>

      <Spin spinning={loading}>
        {noData ? (
          <Empty description="暂无账单记录" style={{ marginTop: 60 }} />
        ) : (
          dates.map((date) => (
            <div key={date}>
              <Typography.Title level={5} style={{ marginBottom: 8 }}>
                {formatDate(date)}
              </Typography.Title>
              <List
                dataSource={grouped[date]}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button
                        key="edit"
                        type="link"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(item)}
                      >
                        编辑
                      </Button>,
                      <Popconfirm
                        key="delete"
                        title="确定删除该账单？"
                        onConfirm={() => handleDelete(item)}
                      >
                        <Button
                          type="link"
                          danger
                          icon={<DeleteOutlined />}
                        >
                          删除
                        </Button>
                      </Popconfirm>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <span style={{ fontSize: 24 }}>{item.category_icon}</span>
                      }
                      title={
                        item.parent_category_name
                          ? `${item.parent_category_name} / ${item.category_name}`
                          : item.category_name
                      }
                      description={
                        item.note ? (
                          item.note
                        ) : (
                          <span style={{ color: "#999" }}>无备注</span>
                        )
                      }
                    />
                    <div
                      style={{
                        fontWeight: "bold",
                        fontSize: 16,
                        color: item.type === "income" ? "#52c41a" : "#ff4d4f",
                      }}
                    >
                      {item.type === "income" ? "+" : "-"}
                      {formatMoney(item.amount)}
                    </div>
                  </List.Item>
                )}
              />
            </div>
          ))
        )}
      </Spin>

      <TransactionModal
        open={modalOpen}
        onClose={handleModalClose}
        editData={editData}
        defaultType={editType}
      />
    </Space>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/pages/BillList.tsx
git commit -m "feat: BillList supports mixed income/expense display"
```

---

### Task 10: 更新统计页面为统一收支视图

**文件:**
- Modify: `src/pages/Statistics.tsx`

- [ ] **Step 1: 重写 `Statistics.tsx`**

核心变化：
1. 同时加载支出和收入统计
2. 顶部概览：总收入、总支出、净结余
3. 分类排行可切换收入/支出
4. 趋势图双线对比

```typescript
import { useEffect, useState } from "react";
import {
  Row, Col, Card, Statistic, Segmented, Spin, Empty, Space,
} from "antd";
import { ArrowUpOutlined, ArrowDownOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getMonthlyStats } from "@/db/expenses";
import { getMonthlyIncomeStats } from "@/db/incomes";
import { formatMoney } from "@/lib/format";
import { CategoryBarChart, DualTrendLineChart } from "@/components/ExpenseCharts";
import type { MonthlyStats, CategoryStats, DailyStats, TransactionType } from "@/types";

type ViewMode = "monthly" | "annual";

function getDaysInPeriod(year: number, month: number, mode: ViewMode): number {
  if (mode === "monthly") {
    const now = new Date();
    if (year === now.getFullYear() && month === now.getMonth() + 1) {
      return now.getDate();
    }
    return new Date(year, month, 0).getDate();
  }
  const now = new Date();
  if (year === now.getFullYear()) {
    const startOfYear = new Date(year, 0, 1);
    const diff = now.getTime() - startOfYear.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  }
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  return isLeap ? 366 : 365;
}

async function getAnnualStats(year: number): Promise<MonthlyStats> {
  let total = 0;
  let count = 0;
  const categoryMap = new Map<number, CategoryStats>();
  const allDailyTotals: DailyStats[] = [];

  for (let m = 1; m <= 12; m++) {
    const data = await getMonthlyStats(year, m);
    total += data.total;
    count += data.count;
    for (const cat of data.categories) {
      const existing = categoryMap.get(cat.category_id);
      if (existing) {
        existing.total += cat.total;
        existing.count += cat.count;
      } else {
        categoryMap.set(cat.category_id, { ...cat });
      }
    }
    allDailyTotals.push(...data.dailyTotals);
  }

  allDailyTotals.sort((a, b) => a.date.localeCompare(b.date));

  const categories: CategoryStats[] = Array.from(categoryMap.values());
  for (const cat of categories) {
    cat.percentage = total > 0 ? Math.round((cat.total / total) * 10000) / 100 : 0;
  }
  categories.sort((a, b) => b.total - a.total);

  let prevYearTotal = 0;
  for (let m = 1; m <= 12; m++) {
    const data = await getMonthlyStats(year - 1, m);
    prevYearTotal += data.total;
  }

  let vsLastYear: number;
  if (prevYearTotal > 0) {
    vsLastYear = Math.round(((total - prevYearTotal) / prevYearTotal) * 10000) / 100;
  } else if (total > 0) {
    vsLastYear = 100;
  } else {
    vsLastYear = 0;
  }

  return { total, count, categories, dailyTotals: allDailyTotals, vsLastMonth: vsLastYear };
}

async function getAnnualIncomeStats(year: number): Promise<MonthlyStats> {
  let total = 0;
  let count = 0;
  const categoryMap = new Map<number, CategoryStats>();
  const allDailyTotals: DailyStats[] = [];

  for (let m = 1; m <= 12; m++) {
    const data = await getMonthlyIncomeStats(year, m);
    total += data.total;
    count += data.count;
    for (const cat of data.categories) {
      const existing = categoryMap.get(cat.category_id);
      if (existing) {
        existing.total += cat.total;
        existing.count += cat.count;
      } else {
        categoryMap.set(cat.category_id, { ...cat });
      }
    }
    allDailyTotals.push(...data.dailyTotals);
  }

  allDailyTotals.sort((a, b) => a.date.localeCompare(b.date));

  const categories: CategoryStats[] = Array.from(categoryMap.values());
  for (const cat of categories) {
    cat.percentage = total > 0 ? Math.round((cat.total / total) * 10000) / 100 : 0;
  }
  categories.sort((a, b) => b.total - a.total);

  let prevYearTotal = 0;
  for (let m = 1; m <= 12; m++) {
    const data = await getMonthlyIncomeStats(year - 1, m);
    prevYearTotal += data.total;
  }

  let vsLastYear: number;
  if (prevYearTotal > 0) {
    vsLastYear = Math.round(((total - prevYearTotal) / prevYearTotal) * 10000) / 100;
  } else if (total > 0) {
    vsLastYear = 100;
  } else {
    vsLastYear = 0;
  }

  return { total, count, categories, dailyTotals: allDailyTotals, vsLastMonth: vsLastYear };
}

export default function Statistics() {
  const { currentYear, currentMonth } = useAppStore();
  const [mode, setMode] = useState<ViewMode>("monthly");
  const [expenseStats, setExpenseStats] = useState<MonthlyStats | null>(null);
  const [incomeStats, setIncomeStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartCategoryType, setChartCategoryType] = useState<TransactionType>("expense");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        let expense: MonthlyStats;
        let income: MonthlyStats;
        if (mode === "monthly") {
          [expense, income] = await Promise.all([
            getMonthlyStats(currentYear, currentMonth),
            getMonthlyIncomeStats(currentYear, currentMonth),
          ]);
        } else {
          [expense, income] = await Promise.all([
            getAnnualStats(currentYear),
            getAnnualIncomeStats(currentYear),
          ]);
        }
        if (!cancelled) {
          setExpenseStats(expense);
          setIncomeStats(income);
        }
      } catch (err) {
        console.error("Failed to load statistics:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [currentYear, currentMonth, mode]);

  const daysElapsed = getDaysInPeriod(currentYear, currentMonth, mode);

  const incomeTotal = incomeStats?.total ?? 0;
  const expenseTotal = expenseStats?.total ?? 0;
  const balance = incomeTotal - expenseTotal;
  const incomeCount = incomeStats?.count ?? 0;
  const expenseCount = expenseStats?.count ?? 0;

  const dailyAvgIncome = incomeCount > 0 ? incomeTotal / daysElapsed : 0;
  const dailyAvgExpense = expenseCount > 0 ? expenseTotal / daysElapsed : 0;

  const noData = expenseCount === 0 && incomeCount === 0;

  const periodLabel = mode === "monthly" ? "本月" : "本年";
  const title = mode === "monthly"
    ? `${currentYear}年${currentMonth}月收支统计`
    : `${currentYear}年收支统计`;

  // Category bar chart data
  const barData = chartCategoryType === "income"
    ? incomeStats?.categories ?? []
    : expenseStats?.categories ?? [];

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      {/* Top bar */}
      <Row justify="space-between" align="middle">
        <Col>
          <h2 style={{ margin: 0 }}>{title}</h2>
        </Col>
        <Col>
          <Segmented
            options={[
              { value: "monthly", label: "月度" },
              { value: "annual", label: "年度" },
            ]}
            value={mode}
            onChange={(val) => setMode(val as ViewMode)}
          />
        </Col>
      </Row>

      <Spin spinning={loading}>
        {noData ? (
          <Empty description="暂无数据" style={{ marginTop: 60 }} />
        ) : (
          <>
            {/* Overview cards */}
            <Row gutter={16}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title={`${periodLabel}总收入`}
                    value={incomeTotal}
                    formatter={() => formatMoney(incomeTotal)}
                    valueStyle={{ color: "#52c41a", fontSize: 28 }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title={`${periodLabel}总支出`}
                    value={expenseTotal}
                    formatter={() => formatMoney(expenseTotal)}
                    valueStyle={{ color: "#ff4d4f", fontSize: 28 }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title={`${periodLabel}净结余`}
                    value={balance}
                    formatter={() => formatMoney(balance)}
                    valueStyle={{
                      color: balance >= 0 ? "#1677ff" : "#ff4d4f",
                      fontSize: 28,
                    }}
                  />
                </Card>
              </Col>
            </Row>

            {/* Daily averages */}
            <Row gutter={16}>
              <Col span={12}>
                <Card>
                  <Statistic title="日均收入" value={dailyAvgIncome} formatter={() => formatMoney(dailyAvgIncome)} />
                </Card>
              </Col>
              <Col span={12}>
                <Card>
                  <Statistic title="日均支出" value={dailyAvgExpense} formatter={() => formatMoney(dailyAvgExpense)} />
                </Card>
              </Col>
            </Row>

            {/* Charts */}
            <Row gutter={16}>
              <Col span={12}>
                <Card
                  title={
                    <Space>
                      <span>分类排行</span>
                      <Segmented
                        size="small"
                        value={chartCategoryType}
                        onChange={(val) => setChartCategoryType(val as TransactionType)}
                        options={[
                          { value: "expense", label: "支出" },
                          { value: "income", label: "收入" },
                        ]}
                      />
                    </Space>
                  }
                >
                  {barData.length > 0 ? (
                    <CategoryBarChart data={barData} />
                  ) : (
                    <Empty description="暂无分类数据" />
                  )}
                </Card>
              </Col>
              <Col span={12}>
                <Card title="收支趋势">
                  {(expenseStats?.dailyTotals.length ?? 0) > 0 || (incomeStats?.dailyTotals.length ?? 0) > 0 ? (
                    <DualTrendLineChart
                      expenseData={expenseStats?.dailyTotals ?? []}
                      incomeData={incomeStats?.dailyTotals ?? []}
                    />
                  ) : (
                    <Empty description="暂无每日数据" />
                  )}
                </Card>
              </Col>
            </Row>

            {/* Counts */}
            <Row gutter={16}>
              <Col span={12}>
                <Card>
                  <Statistic title="收入笔数" value={incomeCount} suffix="笔" />
                </Card>
              </Col>
              <Col span={12}>
                <Card>
                  <Statistic title="支出笔数" value={expenseCount} suffix="笔" />
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Spin>
    </Space>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/pages/Statistics.tsx
git commit -m "feat: Statistics shows unified income/expense view"
```

---

### Task 11: 更新设置页面 — 收入分类管理 + CSV 导出

**文件:**
- Modify: `src/pages/Settings.tsx`

- [ ] **Step 1: 修改 `Settings.tsx` 增加收入分类管理和导出增强**

核心变化：
1. 分类管理的 Tab 从「一级分类/二级分类」改为「支出分类/收入分类」，各自管理对应分类树
2. CSV 导出包含收入数据

```typescript
import { useEffect, useState, useCallback } from "react";
import {
  Card, Table, Button, Modal, Form, Input, Select, Tabs,
  Popconfirm, message, Space,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getAllCategories, addCategory, updateCategory, deleteCategory } from "@/db/categories";
import {
  getAllIncomeCategories, addIncomeCategory,
  updateIncomeCategory, deleteIncomeCategory,
} from "@/db/incomeCategories";
import { getDb } from "@/db";
import type { CategoryWithChildren, Category, AddCategoryInput } from "@/types";

interface ChildWithParentName extends Category {
  parentName: string;
}

export default function Settings() {
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const [expenseCategories, setExpenseCategories] = useState<CategoryWithChildren[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<CategoryWithChildren[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryType, setCategoryType] = useState<"expense" | "income">("expense");
  const [tabKey, setTabKey] = useState("parent");
  const [form] = Form.useForm();
  const [exportLoading, setExportLoading] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const [expense, income] = await Promise.all([
        getAllCategories(),
        getAllIncomeCategories(),
      ]);
      setExpenseCategories(expense);
      setIncomeCategories(income);
    } catch (err) {
      console.error("Failed to load categories:", err);
      message.error("加载分类失败");
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const activeCategories = categoryType === "income" ? incomeCategories : expenseCategories;

  // Flatten children for the child tab
  const allChildren: ChildWithParentName[] = activeCategories.flatMap(
    (parent) => parent.children.map((child) => ({ ...child, parentName: parent.name }))
  );

  const handleAdd = () => {
    setEditingCategory(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: Category) => {
    setEditingCategory(record);
    form.setFieldsValue({
      name: record.name,
      parent_id: record.parent_id ?? undefined,
      icon: record.icon,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      if (categoryType === "income") {
        await deleteIncomeCategory(id);
      } else {
        await deleteCategory(id);
      }
      message.success("删除成功");
      fetchCategories();
      triggerRefresh();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "删除失败，该分类下存在账单记录");
    }
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const input: AddCategoryInput = {
        name: values.name,
        parent_id: values.parent_id ?? null,
        icon: values.icon || undefined,
      };
      if (editingCategory) {
        if (categoryType === "income") {
          await updateIncomeCategory(editingCategory.id, input);
        } else {
          await updateCategory(editingCategory.id, input);
        }
        message.success("修改成功");
      } else {
        if (categoryType === "income") {
          await addIncomeCategory(input);
        } else {
          await addCategory(input);
        }
        message.success("添加成功");
      }
      setModalOpen(false);
      fetchCategories();
      triggerRefresh();
    } catch (err) {
      if (err && typeof err === "object" && "errorFields" in err) {
        return;
      }
      message.error("操作失败");
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const db = await getDb();
      const expenseRows = await db.select<{
        date: string; amount: number; parent_name: string;
        child_name: string; note: string; created_at: string;
      }[]>(
        `SELECT e.date, e.amount,
                CASE WHEN p.name IS NOT NULL THEN p.name ELSE c.name END as parent_name,
                CASE WHEN p.name IS NOT NULL THEN c.name ELSE '' END as child_name,
                e.note, e.created_at, '支出' as type
         FROM expenses e
         JOIN categories c ON e.category_id = c.id
         LEFT JOIN categories p ON c.parent_id = p.id
         ORDER BY e.date DESC, e.id DESC`
      );

      const incomeRows = await db.select<{
        date: string; amount: number; parent_name: string;
        child_name: string; note: string; created_at: string;
      }[]>(
        `SELECT e.date, e.amount,
                CASE WHEN p.name IS NOT NULL THEN p.name ELSE c.name END as parent_name,
                CASE WHEN p.name IS NOT NULL THEN c.name ELSE '' END as child_name,
                e.note, e.created_at, '收入' as type
         FROM incomes e
         JOIN income_categories c ON e.category_id = c.id
         LEFT JOIN income_categories p ON c.parent_id = p.id
         ORDER BY e.date DESC, e.id DESC`
      );

      const allRows = [...expenseRows, ...incomeRows].sort((a, b) =>
        b.date.localeCompare(a.date) || b.created_at.localeCompare(b.created_at)
      );

      const headers = ["日期", "类型", "金额", "大类", "小类", "备注", "创建时间"];
      const csvRows = allRows.map((row) =>
        [row.date, (row as any).type, row.amount, row.parent_name, row.child_name, row.note, row.created_at]
          .map((cell) => {
            const str = String(cell);
            if (str.includes(",") || str.includes('"') || str.includes("\n")) {
              return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
          })
          .join(",")
      );

      const bom = "\ufeff";
      const csvString = bom + headers.join(",") + "\n" + csvRows.join("\n");
      const blob = new Blob([csvString], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `记账数据_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      message.success("导出成功");
    } catch (err) {
      console.error("Export failed:", err);
      message.error("导出失败");
    } finally {
      setExportLoading(false);
    }
  };

  const parentColumns = [
    {
      title: "图标",
      dataIndex: "icon",
      key: "icon",
      width: 80,
      render: (icon: string) => <span style={{ fontSize: 20 }}>{icon}</span>,
    },
    {
      title: "名称",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "子分类数",
      key: "childrenCount",
      width: 100,
      render: (_: unknown, record: CategoryWithChildren) => record.children.length,
    },
    {
      title: "操作",
      key: "action",
      width: 140,
      render: (_: unknown, record: CategoryWithChildren) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除分类 "${record.name}" 吗？`}
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const childColumns = [
    {
      title: "所属大类",
      dataIndex: "parentName",
      key: "parentName",
    },
    {
      title: "名称",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "操作",
      key: "action",
      width: 140,
      render: (_: unknown, record: ChildWithParentName) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除分类 "${record.name}" 吗？`}
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const tabItems = [
    {
      key: "parent",
      label: "一级分类",
      children: (
        <Table
          dataSource={activeCategories}
          columns={parentColumns}
          rowKey="id"
          pagination={false}
          size="small"
        />
      ),
    },
    {
      key: "child",
      label: "二级分类",
      children: (
        <Table
          dataSource={allChildren}
          columns={childColumns}
          rowKey="id"
          pagination={false}
          size="small"
        />
      ),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      {/* Category Management Card */}
      <Card
        title={
          <Space>
            <span>分类管理</span>
            <Tabs
              size="small"
              activeKey={categoryType}
              onChange={(key) => setCategoryType(key as "expense" | "income")}
              items={[
                { key: "expense", label: "支出分类" },
                { key: "income", label: "收入分类" },
              ]}
              style={{ marginBottom: 0 }}
            />
          </Space>
        }
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加分类
          </Button>
        }
      >
        <Tabs activeKey={tabKey} onChange={setTabKey} items={tabItems} />
      </Card>

      {/* CSV Export Card */}
      <Card title="数据导出">
        <Button type="primary" onClick={handleExport} loading={exportLoading}>
          导出为 CSV
        </Button>
      </Card>

      {/* About Card */}
      <Card title="关于">
        <p><strong>记账app</strong> v1.0.0</p>
        <p>一个简单易用的个人记账应用，支持收支分类管理、数据统计与导出功能。</p>
      </Card>

      {/* Add/Edit Category Modal */}
      <Modal
        title={editingCategory ? "编辑分类" : "添加分类"}
        open={modalOpen}
        onOk={handleModalOk}
        onCancel={() => setModalOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="分类名称"
            rules={[{ required: true, message: "请输入分类名称" }]}
          >
            <Input placeholder="请输入分类名称" />
          </Form.Item>
          <Form.Item name="parent_id" label="上级分类">
            <Select
              allowClear
              placeholder="不选择则创建为一级分类"
              options={activeCategories.map((cat) => ({
                value: cat.id,
                label: cat.name,
              }))}
            />
          </Form.Item>
          <Form.Item name="icon" label="图标">
            <Input placeholder="输入 emoji，如 🍜" />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A src/pages/Settings.tsx
git commit -m "feat: Settings supports income categories and unified CSV export"
```

---

### Task 12: 更新所有引用 — Home 和 BillList 的导入

- [ ] **Step 1: 检查并更新所有页面中对 `AddExpenseModal` 的引用**

在 Task 6 中我已经将 `AddExpenseModal` 替换为 `TransactionModal`，并在 `Home.tsx` 和 `BillList.tsx` 中更新了导入。确认无误。

- [ ] **Step 2: 编译检查**

```bash
cd d:/jizhang-app && npx tsc --noEmit
```
预期：无编译错误。

- [ ] **Step 3: 最终提交**

```bash
git add -A
git commit -m "feat: complete income tracking feature - all pages adapted"
```
