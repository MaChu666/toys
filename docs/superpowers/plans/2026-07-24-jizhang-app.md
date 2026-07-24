# 记账app Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a cross-platform desktop expense tracking app (Windows + macOS) with SQLite storage, two-level category system, and statistical charts.

**Architecture:** Tauri 2.x binds a React/TypeScript frontend to a SQLite database via `@tauri-apps/plugin-sql`. The frontend uses Ant Design for UI, Recharts for charts, Zustand for state, and React Router for navigation. All data access goes through a `db/` layer that wraps the SQL plugin.

**Tech Stack:** Tauri 2.x, React 18, TypeScript, Ant Design 5.x, Recharts, Zustand, React Router 6, SQLite, Vite, pnpm

## Global Constraints

- All amounts are in CNY (人民币), displayed with 2 decimal places
- Date format: YYYY-MM-DD throughout the system
- UI language: Chinese (Simplified)
- Sidebar navigation with 4 pages: 首页 / 账单 / 统计 / 设置
- Database: SQLite via `@tauri-apps/plugin-sql`
- Package manager: pnpm
- State management: Zustand (no prop drilling)
- DB operations are in `src/db/` only — never in page components directly

---
## File Structure

```
记账app/
├── src/
│   ├── components/
│   │   ├── AppLayout.tsx         # 主布局（侧边栏+内容区）
│   │   ├── Sidebar.tsx            # 侧边导航栏
│   │   ├── AddExpenseModal.tsx    # 新增/编辑账单弹窗
│   │   ├── CategoryPicker.tsx     # 二级分类选择器
│   │   └── ExpenseCharts.tsx      # 图表组件集合
│   ├── pages/
│   │   ├── Home.tsx               # 首页-仪表盘
│   │   ├── BillList.tsx           # 账单列表页
│   │   ├── Statistics.tsx         # 统计报表页
│   │   └── Settings.tsx           # 设置页
│   ├── stores/
│   │   └── appStore.ts            # Zustand 全局状态
│   ├── lib/
│   │   ├── format.ts              # 金额/日期格式化工具
│   │   └── constants.ts           # 常量定义
│   ├── db/
│   │   ├── index.ts               # 数据库初始化 + 种子数据
│   │   ├── categories.ts          # 分类 CRUD
│   │   └── expenses.ts            # 账单 CRUD
│   ├── types/
│   │   └── index.ts               # 所有 TypeScript 类型
│   ├── App.tsx                    # 根组件（路由配置）
│   └── main.tsx                   # 入口
├── src-tauri/
│   ├── src/lib.rs                 # Rust 后端
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── claude.md
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `d:\记账app/` (project root via Tauri CLI)
- Create: `d:\记账app/src-tauri/Cargo.toml`
- Create: `d:\记账app/src-tauri/tauri.conf.json`
- Create: `d:\记账app/src-tauri/src/lib.rs`
- Create: `d:\记账app/package.json`
- Create: `d:\记账app/tsconfig.json`
- Create: `d:\记账app/vite.config.ts`
- Create: `d:\记账app/index.html`
- Create: `d:\记账app/src/main.tsx`
- Create: `d:\记账app/src/App.tsx`
- Create: `d:\记账app/src/vite-env.d.ts`

**Interfaces:**
- Consumes: nothing
- Produces: a scaffolded Tauri + React + TypeScript project with all dependencies installed

- [ ] **Step 1: Install pnpm if not available**

Run: `pnpm --version`
If not found, install: `npm install -g pnpm`

- [ ] **Step 2: Scaffold the Tauri project**

```bash
cd "d:\记账app"
pnpm create tauri-app jizhang-app --template react-ts --manager pnpm
```

If interactive, answer:
- Project name: `jizhang-app` → actually, we're already in 记账app dir, so let me adjust: create it in the current directory.

Actually, let's use `npm create tauri-app@latest` in the directory directly.

```bash
cd "d:\记账app"
# We'll create the project in the current directory
pnpm create tauri-app . --template react-ts --manager pnpm 2>/dev/null || true
# If the above doesn't work for the current dir, use the npm approach
# and move files manually
```

> If `pnpm create tauri-app` doesn't support `.` as target, use:
> ```bash
> cd "d:\记账app"
> npm create tauri-app@latest jizhang-app -- --template react-ts --manager pnpm
> # Then move contents of jizhang-app subdirectory up
> ```

- [ ] **Step 3: Install frontend dependencies**

```bash
cd "d:\记账app"
pnpm add antd @ant-design/icons recharts zustand react-router-dom
pnpm add @tauri-apps/plugin-sql @tauri-apps/plugin-shell
pnpm add -D @types/react @types/react-dom
```

- [ ] **Step 4: Add SQL plugin to Tauri's Cargo.toml**

Edit `src-tauri/Cargo.toml` and add under `[dependencies]`:

```toml
tauri-plugin-sql = { version = "2", features = ["sqlite"] }
```

Also add in `src-tauri/src/lib.rs`:

```rust
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

- [ ] **Step 5: Configure the SQL plugin permissions**

Edit `src-tauri/tauri.conf.json` to ensure the capabilities include SQL plugin permissions:

```json
{
  "identifier": "com.jizhang.app",
  "windows": [
    {
      "title": "记账app",
      "width": 1000,
      "height": 700,
      "minWidth": 800,
      "minHeight": 600,
      "resizable": true
    }
  ]
}
```

Create `src-tauri/capabilities/default.json` if it doesn't exist:

```json
{
  "identifier": "default",
  "description": "Default capability",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "sql:default",
    "sql:allow-load",
    "sql:allow-execute",
    "sql:allow-select"
  ]
}
```

- [ ] **Step 6: Verify the scaffold builds**

```bash
cd "d:\记账app"
pnpm tauri dev
```

Expected: A browser window (or native window) opens showing the default React + Tauri starter page.

- [ ] **Step 7: Set up the source directory structure**

```bash
cd "d:\记账app\src"
mkdir -p components pages stores lib db types
```

- [ ] **Step 8: Write tsconfig path aliases**

Edit `tsconfig.json` to add path aliases:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Also update `vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 9: Commit**

```bash
cd "d:\记账app"
git init
git add .
git commit -m "chore: scaffold Tauri + React + TypeScript project"
```

---

### Task 2: Database Layer (Types + SQL Operations)

**Files:**
- Create: `src/types/index.ts`
- Create: `src/db/index.ts`
- Create: `src/db/categories.ts`
- Create: `src/db/expenses.ts`
- Modify: `src/main.tsx`

**Interfaces:**
- Consumes: Tauri SQL plugin
- Produces: `initDatabase()` — returns void, creates tables and seeds data
- Produces: `getAllCategories(): CategoryWithChildren[]`
- Produces: `getExpensesByDateRange(start, end): Expense[]`
- Produces: `addExpense(data): number`
- Produces: `updateExpense(id, data): void`
- Produces: `deleteExpense(id): void`
- Produces: `addCategory(data): number`
- Produces: `updateCategory(id, data): void`
- Produces: `deleteCategory(id): void`
- Produces: `getStatistics(start, end): StatisticsData`

- [ ] **Step 1: Write TypeScript types**

Write `src/types/index.ts`:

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
  date: string;       // YYYY-MM-DD
  created_at: string;  // ISO 8601
  updated_at: string;  // ISO 8601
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

export interface UpdateExpenseInput extends Partial<AddExpenseInput> {
  id: number;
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
  vsLastMonth: number;  // percentage change
}
```

- [ ] **Step 2: Write database initialization + seed data**

Write `src/db/index.ts`:

```ts
import Database from "@tauri-apps/plugin-sql";

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load("sqlite:jizhang.db");
  }
  return db;
}

export async function initDatabase(): Promise<void> {
  const db = await getDb();

  // Create tables
  await db.execute(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER,
      icon TEXT DEFAULT '📦',
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (parent_id) REFERENCES categories(id)
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL CHECK(amount > 0),
      category_id INTEGER NOT NULL,
      note TEXT DEFAULT '',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  // Create index for date queries
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id)
  `);

  // Seed categories if empty
  const countResult = await db.select<[{ count: number }]>(
    "SELECT COUNT(*) as count FROM categories"
  );

  if (countResult[0].count === 0) {
    await seedCategories(db);
  }
}

async function seedCategories(db: Database): Promise<void> {
  const parents = [
    { name: "餐饮美食", icon: "🍜", children: ["三餐饮食", "外卖", "零食饮品", "水果"] },
    { name: "交通出行", icon: "🚗", children: ["公交地铁", "打车", "停车过路费", "加油", "火车/飞机"] },
    { name: "居住物业", icon: "🏠", children: ["房租/房贷", "水电燃气", "物业费", "维修"] },
    { name: "购物消费", icon: "🛍️", children: ["服饰鞋包", "日用百货", "数码电子", "美妆护肤"] },
    { name: "娱乐休闲", icon: "🎬", children: ["电影演出", "运动健身", "游戏", "旅游度假"] },
    { name: "学习提升", icon: "📚", children: ["书籍", "课程培训", "考试报名"] },
    { name: "医疗健康", icon: "🏥", children: ["门诊", "药品", "体检", "住院"] },
    { name: "通讯网络", icon: "📞", children: ["手机话费", "宽带"] },
    { name: "人情社交", icon: "🤝", children: ["聚餐聚会", "礼物红包", "恋爱花费"] },
    { name: "其他", icon: "📦", children: ["快递邮寄", "杂项"] },
  ];

  for (let i = 0; i < parents.length; i++) {
    const parent = parents[i];
    const parentResult = await db.execute(
      "INSERT INTO categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
      [parent.name, null, parent.icon, i]
    );
    const parentId = parentResult.lastInsertId;

    for (let j = 0; j < parent.children.length; j++) {
      const child = parent.children[j];
      await db.execute(
        "INSERT INTO categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
        [child, parentId, parent.icon, j]
      );
    }
  }
}
```

- [ ] **Step 3: Write category CRUD**

Write `src/db/categories.ts`:

```ts
import { getDb } from "./index";
import type { Category, CategoryWithChildren, AddCategoryInput } from "@/types";

export async function getAllCategories(): Promise<CategoryWithChildren[]> {
  const db = await getDb();
  const all = await db.select<Category[]>(
    "SELECT * FROM categories ORDER BY sort_order"
  );

  const parents = all.filter((c) => c.parent_id === null);
  return parents.map((parent) => ({
    ...parent,
    children: all.filter((c) => c.parent_id === parent.id),
  }));
}

export async function getCategoryById(id: number): Promise<Category | null> {
  const db = await getDb();
  const result = await db.select<Category[]>(
    "SELECT * FROM categories WHERE id = $1",
    [id]
  );
  return result[0] || null;
}

export async function addCategory(input: AddCategoryInput): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    "INSERT INTO categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
    [input.name, input.parent_id || null, input.icon || "📦", input.sort_order || 0]
  );
  return result.lastInsertId!;
}

export async function updateCategory(id: number, input: Partial<AddCategoryInput>): Promise<void> {
  const db = await getDb();
  const fields: string[] = [];
  const values: unknown[] = [];

  if (input.name !== undefined) { fields.push("name = $" + (values.length + 1)); values.push(input.name); }
  if (input.icon !== undefined) { fields.push("icon = $" + (values.length + 1)); values.push(input.icon); }
  if (input.sort_order !== undefined) { fields.push("sort_order = $" + (values.length + 1)); values.push(input.sort_order); }

  if (fields.length === 0) return;
  values.push(id);
  await db.execute(
    `UPDATE categories SET ${fields.join(", ")} WHERE id = $${values.length}`,
    values
  );
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDb();
  // Delete children first if it's a parent category
  await db.execute("DELETE FROM categories WHERE parent_id = $1", [id]);
  await db.execute("DELETE FROM categories WHERE id = $1", [id]);
}

export async function getCategoriesFlat(): Promise<Category[]> {
  const db = await getDb();
  return db.select<Category[]>(
    "SELECT * FROM categories ORDER BY sort_order"
  );
}
```

- [ ] **Step 4: Write expense CRUD + statistics queries**

Write `src/db/expenses.ts`:

```ts
import { getDb } from "./index";
import type {
  Expense, ExpenseWithCategory, AddExpenseInput,
  DateRange, MonthlyStats, CategoryStats, DailyStats,
} from "@/types";

export async function addExpense(input: AddExpenseInput): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const result = await db.execute(
    "INSERT INTO expenses (amount, category_id, note, date, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [input.amount, input.category_id, input.note || "", input.date, now, now]
  );
  return result.lastInsertId!;
}

export async function updateExpense(id: number, input: Partial<AddExpenseInput>): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const fields: string[] = [];
  const values: unknown[] = [];

  if (input.amount !== undefined) { fields.push("amount = $" + (values.length + 1)); values.push(input.amount); }
  if (input.category_id !== undefined) { fields.push("category_id = $" + (values.length + 1)); values.push(input.category_id); }
  if (input.note !== undefined) { fields.push("note = $" + (values.length + 1)); values.push(input.note); }
  if (input.date !== undefined) { fields.push("date = $" + (values.length + 1)); values.push(input.date); }

  fields.push("updated_at = $" + (values.length + 1));
  values.push(now);
  values.push(id);

  await db.execute(
    `UPDATE expenses SET ${fields.join(", ")} WHERE id = $${values.length}`,
    values
  );
}

export async function deleteExpense(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM expenses WHERE id = $1", [id]);
}

export async function getExpensesByDateRange(
  range: DateRange,
  categoryId?: number
): Promise<ExpenseWithCategory[]> {
  const db = await getDb();
  let sql = `
    SELECT e.*, c.name as category_name, c.icon as category_icon,
           p.name as parent_category_name
    FROM expenses e
    JOIN categories c ON e.category_id = c.id
    LEFT JOIN categories p ON c.parent_id = p.id
    WHERE e.date >= $1 AND e.date <= $2
  `;
  const params: unknown[] = [range.start, range.end];

  if (categoryId) {
    sql += " AND (e.category_id = $3 OR c.parent_id = $3)";
    params.push(categoryId);
  }

  sql += " ORDER BY e.date DESC, e.created_at DESC";

  return db.select<ExpenseWithCategory[]>(sql, params);
}

export async function getMonthlyStats(year: number, month: number): Promise<MonthlyStats> {
  const db = await getDb();
  const monthStr = `${year}-${String(month).padStart(2, "0")}`;
  const start = `${monthStr}-01`;
  // Calculate end of month
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;

  // Total and count
  const summary = await db.select<[{ total: number; count: number }]>(
    `SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count
     FROM expenses WHERE date >= $1 AND date < $2`,
    [start, end]
  );

  // By category
  const categories = await db.select<CategoryStats[]>(
    `SELECT c.id as category_id, c.name as category_name, c.icon as category_icon,
            COALESCE(SUM(e.amount), 0) as total, COUNT(e.id) as count
     FROM categories c
     LEFT JOIN expenses e ON c.id = e.category_id AND e.date >= $1 AND e.date < $2
     WHERE c.parent_id IS NULL
     GROUP BY c.id
     HAVING total > 0
     ORDER BY total DESC`,
    [start, end]
  );

  const grandTotal = summary[0].total || 0;
  const categoriesWithPercent = categories.map((c) => ({
    ...c,
    percentage: grandTotal > 0 ? Math.round((c.total / grandTotal) * 10000) / 100 : 0,
  }));

  // Daily totals
  const dailyTotals = await db.select<DailyStats[]>(
    `SELECT date, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
     FROM expenses WHERE date >= $1 AND date < $2
     GROUP BY date ORDER BY date`,
    [start, end]
  );

  // Previous month comparison
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevStart = `${prevYear}-${String(prevMonth).padStart(2, "0")}-01`;
  const prevEnd = start;

  const prevTotal = await db.select<[{ total: number }]>(
    `SELECT COALESCE(SUM(amount), 0) as total
     FROM expenses WHERE date >= $1 AND date < $2`,
    [prevStart, prevEnd]
  );

  const vsLastMonth = prevTotal[0].total > 0
    ? Math.round(((grandTotal - prevTotal[0].total) / prevTotal[0].total) * 10000) / 100
    : grandTotal > 0 ? 100 : 0;

  return {
    total: grandTotal,
    count: summary[0].count,
    categories: categoriesWithPercent,
    dailyTotals,
    vsLastMonth,
  };
}
```

- [ ] **Step 5: Call initDatabase on app startup**

Modify `src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initDatabase } from "./db";

// Initialize DB before rendering
initDatabase().then(() => {
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
```

- [ ] **Step 6: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "feat: add database layer with types, CRUD, and seed data"
```

---

### Task 3: Layout & Navigation

**Files:**
- Create: `src/components/Sidebar.tsx`
- Create: `src/components/AppLayout.tsx`
- Create: `src/stores/appStore.ts`
- Modify: `src/App.tsx`
- Modify: `src/main.tsx`

**Interfaces:**
- Consumes: React Router, Ant Design icons
- Produces: `<AppLayout />` — wraps all pages with sidebar + content area
- Produces: Zustand store with `currentMonth` state

- [ ] **Step 1: Write Zustand store**

Write `src/stores/appStore.ts`:

```ts
import { create } from "zustand";

interface AppState {
  currentYear: number;
  currentMonth: number;
  setCurrentMonth: (year: number, month: number) => void;
  refreshKey: number;       // bumped after CRUD to trigger re-fetch
  triggerRefresh: () => void;
}

export const useAppStore = create<AppState>((set) => {
  const now = new Date();
  return {
    currentYear: now.getFullYear(),
    currentMonth: now.getMonth() + 1,
    setCurrentMonth: (year, month) =>
      set({ currentYear: year, currentMonth: month }),
    refreshKey: 0,
    triggerRefresh: () =>
      set((state) => ({ refreshKey: state.refreshKey + 1 })),
  };
});
```

- [ ] **Step 2: Write sidebar component**

Write `src/components/Sidebar.tsx`:

```tsx
import { useNavigate, useLocation } from "react-router-dom";
import { Menu } from "antd";
import {
  HomeOutlined,
  UnorderedListOutlined,
  PieChartOutlined,
  SettingOutlined,
} from "@ant-design/icons";

const menuItems = [
  { key: "/", icon: <HomeOutlined />, label: "首页" },
  { key: "/bills", icon: <UnorderedListOutlined />, label: "账单" },
  { key: "/statistics", icon: <PieChartOutlined />, label: "统计" },
  { key: "/settings", icon: <SettingOutlined />, label: "设置" },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Menu
      mode="inline"
      selectedKeys={[location.pathname]}
      items={menuItems}
      onClick={({ key }) => navigate(key)}
      style={{ height: "100%", borderInlineEnd: "none" }}
    />
  );
}
```

- [ ] **Step 3: Write app layout component**

Write `src/components/AppLayout.tsx`:

```tsx
import { Layout } from "antd";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

const { Sider, Content } = Layout;

export default function AppLayout() {
  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        width={180}
        theme="light"
        style={{
          borderRight: "1px solid #f0f0f0",
          paddingTop: 8,
        }}
      >
        <div
          style={{
            textAlign: "center",
            padding: "16px 0",
            fontSize: 18,
            fontWeight: "bold",
            color: "#1677ff",
          }}
        >
          记账app
        </div>
        <Sidebar />
      </Sider>
      <Layout>
        <Content style={{ padding: 24, overflow: "auto" }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
```

- [ ] **Step 4: Write App.tsx with routing**

Write `src/App.tsx`:

```tsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import AppLayout from "./components/AppLayout";
import Home from "./pages/Home";
import BillList from "./pages/BillList";
import Statistics from "./pages/Statistics";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/bills" element={<BillList />} />
            <Route path="/statistics" element={<Statistics />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}
```

- [ ] **Step 5: Write placeholder page components**

Create placeholder files so routing doesn't break:

Write `src/pages/Home.tsx` — simple placeholder:

```tsx
export default function Home() {
  return <div>首页</div>;
}
```

Same for `BillList.tsx`, `Statistics.tsx`, `Settings.tsx` with their page titles.

- [ ] **Step 6: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "feat: add layout, sidebar navigation, and routing"
```

---

### Task 4: Add Expense Modal & Category Picker

**Files:**
- Create: `src/components/CategoryPicker.tsx`
- Create: `src/components/AddExpenseModal.tsx`
- Create: `src/lib/format.ts`
- Modify: `src/App.tsx` (add `AntdRegistry` if needed)

**Interfaces:**
- Consumes: `getAllCategories()` from Task 2, `addExpense()` from Task 2
- Produces: `<AddExpenseModal />` — modal form for creating/editing expenses
- Produces: `<CategoryPicker />` — cascading two-level category selector

- [ ] **Step 1: Write format utilities**

Write `src/lib/format.ts`:

```ts
/** Format amount as CNY string, e.g. 12.5 → "¥12.50" */
export function formatMoney(amount: number): string {
  return `¥${amount.toFixed(2)}`;
}

/** Format date string to display format, e.g. "2026-07-24" → "7月24日" */
export function formatDate(dateStr: string): string {
  const [, month, day] = dateStr.split("-");
  return `${parseInt(month)}月${parseInt(day)}日`;
}

/** Format ISO datetime to readable time, e.g. "2026-07-24T14:30:00" → "14:30" */
export function formatTime(isoStr: string): string {
  const date = new Date(isoStr);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Get current date as YYYY-MM-DD */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Get month range string */
export function getMonthRange(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  return { start, end };
}
```

- [ ] **Step 2: Write category picker component**

Write `src/components/CategoryPicker.tsx`:

```tsx
import { useState, useEffect } from "react";
import { Select, Space, Tag } from "antd";
import { getAllCategories } from "@/db/categories";
import type { CategoryWithChildren } from "@/types";

interface Props {
  value?: number;
  onChange?: (categoryId: number) => void;
}

export default function CategoryPicker({ value, onChange }: Props) {
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [selectedParent, setSelectedParent] = useState<number | null>(null);

  useEffect(() => {
    getAllCategories().then(setCategories);
  }, []);

  // Initialize selected parent from value
  useEffect(() => {
    if (value && categories.length > 0) {
      for (const parent of categories) {
        if (parent.children.some((c) => c.id === value)) {
          setSelectedParent(parent.id);
          return;
        }
      }
    }
  }, [value, categories]);

  const selectedChildren = categories.find((c) => c.id === selectedParent)?.children || [];

  return (
    <Space>
      <Select
        placeholder="选择大类"
        style={{ width: 140 }}
        value={selectedParent}
        onChange={(id) => {
          setSelectedParent(id);
          // Auto-select first child if available
          const parent = categories.find((c) => c.id === id);
          if (parent && parent.children.length > 0) {
            onChange?.(parent.children[0].id);
          }
        }}
        options={categories.map((c) => ({
          label: `${c.icon} ${c.name}`,
          value: c.id,
        }))}
      />
      {selectedParent && (
        <Select
          placeholder="选择小类"
          style={{ width: 160 }}
          value={value && selectedChildren.some((c) => c.id === value) ? value : undefined}
          onChange={onChange}
          options={selectedChildren.map((c) => ({
            label: c.name,
            value: c.id,
          }))}
        />
      )}
    </Space>
  );
}
```

- [ ] **Step 3: Write add expense modal**

Write `src/components/AddExpenseModal.tsx`:

```tsx
import { useState } from "react";
import { Modal, Form, InputNumber, DatePicker, Input } from "antd";
import dayjs from "dayjs";
import CategoryPicker from "./CategoryPicker";
import { addExpense, updateExpense } from "@/db/expenses";
import { useAppStore } from "@/stores/appStore";

interface Props {
  open: boolean;
  onClose: () => void;
  editData?: { id: number; amount: number; category_id: number; note: string; date: string };
}

export default function AddExpenseModal({ open, onClose, editData }: Props) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const isEdit = !!editData;

  const handleOk = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      const data = {
        amount: values.amount,
        category_id: values.category_id,
        note: values.note || "",
        date: values.date.format("YYYY-MM-DD"),
      };

      if (isEdit) {
        await updateExpense(editData!.id, data);
      } else {
        await addExpense(data);
      }

      triggerRefresh();
      form.resetFields();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title={isEdit ? "编辑账单" : "记一笔"}
      open={open}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText="保存"
      cancelText="取消"
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={
          isEdit
            ? {
                amount: editData!.amount,
                category_id: editData!.category_id,
                note: editData!.note,
                date: dayjs(editData!.date),
              }
            : { date: dayjs() }
        }
      >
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
            style={{ width: "100%" }}
            placeholder="0.00"
            precision={2}
            autoFocus
          />
        </Form.Item>

        <Form.Item
          name="category_id"
          label="分类"
          rules={[{ required: true, message: "请选择分类" }]}
        >
          <CategoryPicker />
        </Form.Item>

        <Form.Item name="date" label="日期" rules={[{ required: true, message: "请选择日期" }]}>
          <DatePicker style={{ width: "100%" }} />
        </Form.Item>

        <Form.Item name="note" label="备注">
          <Input.TextArea rows={2} placeholder="可选备注" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
```

- [ ] **Step 4: Install dayjs if not already a dependency**

```bash
cd "d:\记账app"
pnpm add dayjs
```

- [ ] **Step 5: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "feat: add expense modal with category picker"
```

---

### Task 5: Home Page (Dashboard)

**Files:**
- Create: `src/components/ExpenseCharts.tsx`
- Create: `src/lib/constants.ts`
- Write: `src/pages/Home.tsx`

**Interfaces:**
- Consumes: `getMonthlyStats()` from Task 2, `useAppStore` from Task 3
- Consumes: `<AddExpenseModal />` from Task 4

- [ ] **Step 1: Write constants**

Write `src/lib/constants.ts`:

```ts
export const MONTH_NAMES = [
  "1月", "2月", "3月", "4月", "5月", "6月",
  "7月", "8月", "9月", "10月", "11月", "12月",
];

export const CHART_COLORS = [
  "#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0", "#9966FF",
  "#FF9F40", "#FF6384", "#C9CBCF", "#7BC67E", "#E76F9E",
];
```

- [ ] **Step 2: Write charts component**

Write `src/components/ExpenseCharts.tsx`:

```tsx
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar, Legend,
} from "recharts";
import { CHART_COLORS } from "@/lib/constants";
import type { CategoryStats, DailyStats } from "@/types";

interface PieChartProps {
  data: CategoryStats[];
}

export function CategoryPieChart({ data }: PieChartProps) {
  const chartData = data.map((d) => ({
    name: `${d.category_icon} ${d.category_name}`,
    value: d.total,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          outerRadius={90}
          innerRadius={50}
          dataKey="value"
          label={({ name, percent }) =>
            `${name} ${(percent * 100).toFixed(0)}%`
          }
        >
          {chartData.map((_, idx) => (
            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value: number) => [`¥${value.toFixed(2)}`, "金额"]} />
      </PieChart>
    </ResponsiveContainer>
  );
}

interface TrendChartProps {
  data: DailyStats[];
}

export function TrendLineChart({ data }: TrendChartProps) {
  const chartData = data.map((d) => ({
    date: d.date.slice(5), // MM-DD
    total: d.total,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" fontSize={12} />
        <YAxis fontSize={12} tickFormatter={(v: number) => `¥${v}`} />
        <Tooltip formatter={(value: number) => [`¥${value.toFixed(2)}`, "支出"]} />
        <Line
          type="monotone"
          dataKey="total"
          stroke="#1677ff"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

interface RankingChartProps {
  data: CategoryStats[];
}

export function CategoryBarChart({ data }: RankingChartProps) {
  const chartData = data.map((d) => ({
    name: d.category_name,
    支出: d.total,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" tickFormatter={(v: number) => `¥${v}`} />
        <YAxis type="category" dataKey="name" width={80} />
        <Tooltip formatter={(value: number) => [`¥${value.toFixed(2)}`, "支出"]} />
        <Bar dataKey="支出" fill="#1677ff" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
```

- [ ] **Step 3: Write Home page**

Write `src/pages/Home.tsx`:

```tsx
import { useState, useEffect, useCallback } from "react";
import { Card, Row, Col, Statistic, Button, Select, Spin, Flex } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getMonthlyStats } from "@/db/expenses";
import { formatMoney } from "@/lib/format";
import { CategoryPieChart, TrendLineChart } from "@/components/ExpenseCharts";
import AddExpenseModal from "@/components/AddExpenseModal";
import type { MonthlyStats } from "@/types";

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: `${i + 1}月`,
}));

export default function Home() {
  const { currentYear, currentMonth, setCurrentMonth, refreshKey } = useAppStore();
  const [stats, setStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMonthlyStats(currentYear, currentMonth);
      setStats(data);
    } finally {
      setLoading(false);
    }
  }, [currentYear, currentMonth]);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshKey]);

  return (
    <div>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Select
          value={currentMonth}
          onChange={(m) => setCurrentMonth(currentYear, m)}
          options={MONTHS}
          style={{ width: 80 }}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          记一笔
        </Button>
      </Flex>

      <Spin spinning={loading}>
        {stats && (
          <>
            <Row gutter={[16, 16]}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="本月支出"
                    value={stats.total}
                    precision={2}
                    prefix="¥"
                    valueStyle={{ color: stats.vsLastMonth > 0 ? "#ff4d4f" : "#52c41a" }}
                  />
                  <div style={{ fontSize: 12, color: "#999", marginTop: 4 }}>
                    较上月 {stats.vsLastMonth > 0 ? "↑" : "↓"} {Math.abs(stats.vsLastMonth)}%
                  </div>
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic title="笔数" value={stats.count} suffix="笔" />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="日均支出"
                    value={stats.dailyTotals.length > 0 ? stats.total / stats.dailyTotals.length : 0}
                    precision={1}
                    prefix="¥"
                  />
                </Card>
              </Col>
            </Row>

            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
              <Col span={12}>
                <Card title="分类占比">
                  {stats.categories.length > 0 ? (
                    <CategoryPieChart data={stats.categories} />
                  ) : (
                    <div style={{ textAlign: "center", color: "#999", padding: 40 }}>
                      本月暂无支出记录
                    </div>
                  )}
                </Card>
              </Col>
              <Col span={12}>
                <Card title="每日趋势">
                  {stats.dailyTotals.length > 0 ? (
                    <TrendLineChart data={stats.dailyTotals} />
                  ) : (
                    <div style={{ textAlign: "center", color: "#999", padding: 40 }}>
                      本月暂无支出记录
                    </div>
                  )}
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Spin>

      <AddExpenseModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "feat: implement home page dashboard with charts and stats"
```

---

### Task 6: Bill List Page

**Files:**
- Write: `src/pages/BillList.tsx`

**Interfaces:**
- Consumes: `getExpensesByDateRange()`, `deleteExpense()` from Task 2
- Consumes: `getAllCategories()` from Task 2
- Consumes: `<AddExpenseModal />` from Task 4

- [ ] **Step 1: Write BillList page**

Write `src/pages/BillList.tsx`:

```tsx
import { useState, useEffect, useCallback } from "react";
import { List, Select, DatePicker, Button, Popconfirm, Empty, Flex, Tag, message } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useAppStore } from "@/stores/appStore";
import { getExpensesByDateRange, deleteExpense } from "@/db/expenses";
import { getAllCategories } from "@/db/categories";
import { formatMoney, formatDate, formatTime } from "@/lib/format";
import AddExpenseModal from "@/components/AddExpenseModal";
import type { ExpenseWithCategory, CategoryWithChildren } from "@/types";

export default function BillList() {
  const { currentYear, currentMonth, refreshKey, triggerRefresh } = useAppStore();
  const [expenses, setExpenses] = useState<ExpenseWithCategory[]>([]);
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>();
  const [editModal, setEditModal] = useState<{
    open: boolean;
    data: ExpenseWithCategory | null;
  }>({ open: false, data: null });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const start = `${currentYear}-${String(currentMonth).padStart(2, "0")}-01`;
      const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
      const nextYear = currentMonth === 12 ? currentYear + 1 : currentYear;
      const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;

      const [expenseData, categoryData] = await Promise.all([
        getExpensesByDateRange({ start, end }, categoryFilter),
        getAllCategories(),
      ]);
      setExpenses(expenseData);
      setCategories(categoryData);
    } finally {
      setLoading(false);
    }
  }, [currentYear, currentMonth, categoryFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const handleDelete = async (id: number) => {
    await deleteExpense(id);
    message.success("已删除");
    triggerRefresh();
  };

  // Group expenses by date
  const grouped: Record<string, ExpenseWithCategory[]> = {};
  for (const exp of expenses) {
    if (!grouped[exp.date]) grouped[exp.date] = [];
    grouped[exp.date].push(exp);
  }

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const filterOptions = categories.map((cat) => ({
    label: `${cat.icon} ${cat.name}`,
    value: cat.id,
  }));

  return (
    <div>
      <Flex gap={12} style={{ marginBottom: 16 }} wrap>
        <Select
          placeholder="全部分类"
          allowClear
          style={{ width: 160 }}
          value={categoryFilter}
          onChange={(v) => setCategoryFilter(v)}
          options={filterOptions}
        />
        {categoryFilter !== undefined && (
          <Button onClick={() => setCategoryFilter(undefined)}>清除筛选</Button>
        )}
      </Flex>

      {sortedDates.length === 0 ? (
        <Empty description="暂无账单记录" />
      ) : (
        <div>
          {sortedDates.map((date) => (
            <div key={date} style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: "#666", marginBottom: 8 }}>
                {formatDate(date)}
              </div>
              <List
                dataSource={grouped[date]}
                loading={loading}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button
                        type="text"
                        size="small"
                        onClick={() =>
                          setEditModal({ open: true, data: item })
                        }
                      >
                        编辑
                      </Button>,
                      <Popconfirm
                        title="确定删除这条记录？"
                        onConfirm={() => handleDelete(item.id)}
                      >
                        <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                      </Popconfirm>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <span style={{ fontSize: 24 }}>{item.category_icon}</span>
                      }
                      title={
                        <span>
                          {item.parent_category_name} / {item.category_name}
                        </span>
                      }
                      description={
                        item.note || <span style={{ color: "#ccc" }}>无备注</span>
                      }
                    />
                    <div
                      style={{
                        fontSize: 16,
                        fontWeight: 600,
                        color: "#333",
                      }}
                    >
                      {formatMoney(item.amount)}
                    </div>
                  </List.Item>
                )}
              />
            </div>
          ))}
        </div>
      )}

      <AddExpenseModal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, data: null })}
        editData={
          editModal.data
            ? {
                id: editModal.data.id,
                amount: editModal.data.amount,
                category_id: editModal.data.category_id,
                note: editModal.data.note,
                date: editModal.data.date,
              }
            : undefined
        }
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "feat: implement bill list page with filter and edit/delete"
```

---

### Task 7: Statistics Page

**Files:**
- Write: `src/pages/Statistics.tsx`

**Interfaces:**
- Consumes: `getMonthlyStats()` from Task 2, `useAppStore` from Task 3
- Consumes: `<CategoryBarChart />` from Task 5

- [ ] **Step 1: Write Statistics page**

Write `src/pages/Statistics.tsx`:

```tsx
import { useState, useEffect, useCallback } from "react";
import { Card, Row, Col, Segmented, Spin, Statistic, Empty, Flex } from "antd";
import { useAppStore } from "@/stores/appStore";
import { getMonthlyStats } from "@/db/expenses";
import { formatMoney } from "@/lib/format";
import {
  CategoryBarChart,
  TrendLineChart,
} from "@/components/ExpenseCharts";
import type { MonthlyStats } from "@/types";

const SEGMENTS = [
  { label: "月度", value: "month" },
  { label: "年度", value: "year" },
];

export default function Statistics() {
  const { currentYear, currentMonth } = useAppStore();
  const [mode, setMode] = useState<"month" | "year">("month");
  const [stats, setStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === "month") {
        const data = await getMonthlyStats(currentYear, currentMonth);
        setStats(data);
      } else {
        // Annual: aggregate by summing monthly stats
        let total = 0;
        let count = 0;
        let vsLastYear = 0;
        const allCategories: Record<string, { name: string; icon: string; total: number }> = {};
        const allDaily: Record<string, { date: string; total: number; count: number }> = {};
        let prevYearTotal = 0;

        for (let m = 1; m <= 12; m++) {
          const monthData = await getMonthlyStats(currentYear, m);
          total += monthData.total;
          count += monthData.count;

          for (const cat of monthData.categories) {
            if (!allCategories[cat.category_id]) {
              allCategories[cat.category_id] = {
                name: cat.category_name,
                icon: cat.category_icon,
                total: 0,
              };
            }
            allCategories[cat.category_id].total += cat.total;
          }

          for (const day of monthData.dailyTotals) {
            if (!allDaily[day.date]) {
              allDaily[day.date] = { date: day.date, total: 0, count: 0 };
            }
            allDaily[day.date].total += day.total;
            allDaily[day.date].count += day.count;
          }

          // Previous year total
          const prevMonthData = await getMonthlyStats(currentYear - 1, m);
          prevYearTotal += prevMonthData.total;
        }

        vsLastYear = prevYearTotal > 0
          ? Math.round(((total - prevYearTotal) / prevYearTotal) * 10000) / 100
          : total > 0 ? 100 : 0;

        const categoriesArray = Object.values(allCategories)
          .map((c) => ({
            category_id: 0,
            category_name: c.name,
            category_icon: c.icon,
            total: c.total,
            count: 0,
            percentage: total > 0 ? Math.round((c.total / total) * 10000) / 100 : 0,
          }))
          .sort((a, b) => b.total - a.total);

        const dailyArray = Object.values(allDaily).sort((a, b) =>
          a.date.localeCompare(b.date)
        );

        setStats({
          total,
          count,
          categories: categoriesArray,
          dailyTotals: dailyArray,
          vsLastMonth: vsLastYear,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [mode, currentYear, currentMonth]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const title = mode === "month" ? `${currentYear}年${currentMonth}月` : `${currentYear}年`;

  return (
    <div>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>{title}支出统计</h2>
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as "month" | "year")}
          options={SEGMENTS}
        />
      </Flex>

      <Spin spinning={loading}>
        {stats && (
          <>
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title={mode === "month" ? "月总支出" : "年总支出"}
                    value={stats.total}
                    precision={2}
                    prefix="¥"
                    valueStyle={{
                      color: stats.vsLastMonth > 0 ? "#ff4d4f" : "#52c41a",
                    }}
                  />
                  <div style={{ fontSize: 12, color: "#999", marginTop: 4 }}>
                    较上{mode === "month" ? "月" : "年"}{" "}
                    {stats.vsLastMonth > 0 ? "↑" : "↓"}{" "}
                    {Math.abs(stats.vsLastMonth)}%
                  </div>
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic title="总笔数" value={stats.count} suffix="笔" />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="日均支出"
                    value={
                      stats.dailyTotals.length > 0
                        ? stats.total / stats.dailyTotals.length
                        : 0
                    }
                    precision={1}
                    prefix="¥"
                  />
                </Card>
              </Col>
            </Row>

            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Card title="分类排行">
                  {stats.categories.length > 0 ? (
                    <CategoryBarChart data={stats.categories} />
                  ) : (
                    <Empty description="暂无数据" />
                  )}
                </Card>
              </Col>
              <Col span={12}>
                <Card title="支出趋势">
                  {stats.dailyTotals.length > 0 ? (
                    <TrendLineChart data={stats.dailyTotals} />
                  ) : (
                    <Empty description="暂无数据" />
                  )}
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Spin>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "feat: implement statistics page with monthly/annual toggle"
```

---

### Task 8: Settings Page

**Files:**
- Write: `src/pages/Settings.tsx`

**Interfaces:**
- Consumes: `getAllCategories()`, `addCategory()`, `updateCategory()`, `deleteCategory()` from Task 2
- Consumes: database export functionality

- [ ] **Step 1: Write Settings page**

Write `src/pages/Settings.tsx`:

```tsx
import { useState, useEffect, useCallback } from "react";
import {
  Card, Table, Modal, Form, Input, Button, Popconfirm,
  Select, message, Tabs, Space, Flex,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { getAllCategories, addCategory, updateCategory, deleteCategory } from "@/db/categories";
import { getDb } from "@/db/index";
import { useAppStore } from "@/stores/appStore";
import type { CategoryWithChildren, Category } from "@/types";

// Helper to get all expense data as CSV
async function exportToCSV() {
  const db = await getDb();
  const data = await db.select(
    `SELECT e.date, e.amount, c.name as category, p.name as parent_category,
            e.note, e.created_at
     FROM expenses e
     JOIN categories c ON e.category_id = c.id
     LEFT JOIN categories p ON c.parent_id = p.id
     ORDER BY e.date DESC`
  );

  const headers = ["日期", "金额", "大类", "小类", "备注", "创建时间"];
  const rows = data.map((r: Record<string, unknown>) =>
    [
      r.date,
      r.amount,
      r.parent_category,
      r.category,
      r.note,
      r.created_at,
    ].join(",")
  );

  const csv = [headers.join(","), ...rows].join("\n");

  // Create download via Blob
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `记账导出_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  message.success("导出成功");
}

export default function Settings() {
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editCategory, setEditCategory] = useState<Category | null>(null);
  const [form] = Form.useForm();
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);

  const loadCategories = useCallback(async () => {
    const data = await getAllCategories();
    setCategories(data);
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSaveCategory = async () => {
    const values = await form.validateFields();
    if (editCategory) {
      await updateCategory(editCategory.id, values);
      message.success("已更新");
    } else {
      await addCategory(values);
      message.success("已添加");
    }
    form.resetFields();
    setEditCategory(null);
    setModalOpen(false);
    loadCategories();
    triggerRefresh();
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    await deleteCategory(id);
    message.success(`已删除「${name}」及其子分类`);
    loadCategories();
  };

  const openEditModal = (cat: Category) => {
    setEditCategory(cat);
    form.setFieldsValue(cat);
    setModalOpen(true);
  };

  // Build table data
  const parentColumns = [
    { title: "图标", dataIndex: "icon", key: "icon", width: 60 },
    { title: "名称", dataIndex: "name", key: "name" },
    {
      title: "子分类数",
      key: "childrenCount",
      render: (_: unknown, record: CategoryWithChildren) => record.children.length,
      width: 100,
    },
    {
      title: "操作",
      key: "action",
      render: (_: unknown, record: CategoryWithChildren) => (
        <Space>
          <Button type="link" size="small" onClick={() => openEditModal(record)}>
            编辑
          </Button>
          <Popconfirm
            title={`确定删除「${record.name}」及其所有子分类？`}
            onConfirm={() => handleDeleteCategory(record.id, record.name)}
          >
            <Button type="link" size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const allCats = categories.flatMap((p) => [p, ...p.children]);
  const childColumns = [
    { title: "所属大类", dataIndex: "parent_name", key: "parent_name", render: (_: unknown, r: Category) => {
      const parent = categories.find((p) => p.id === r.parent_id);
      return parent?.name || "-";
    }},
    { title: "名称", dataIndex: "name", key: "name" },
    {
      title: "操作",
      key: "action",
      render: (_: unknown, record: Category) => (
        <Space>
          <Button type="link" size="small" onClick={() => openEditModal(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDeleteCategory(record.id, record.name)}>
            <Button type="link" size="small" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const tabItems = [
    {
      key: "parents",
      label: "一级分类",
      children: (
        <Table
          dataSource={categories}
          columns={parentColumns}
          rowKey="id"
          pagination={false}
          size="small"
        />
      ),
    },
    {
      key: "children",
      label: "二级分类",
      children: (
        <Table
          dataSource={categories.flatMap((p) => p.children)}
          columns={childColumns}
          rowKey="id"
          pagination={false}
          size="small"
        />
      ),
    },
  ];

  return (
    <div>
      <Card
        title="分类管理"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditCategory(null);
              form.resetFields();
              setModalOpen(true);
            }}
          >
            添加分类
          </Button>
        }
        style={{ marginBottom: 16 }}
      >
        <Tabs items={tabItems} />
      </Card>

      <Card title="数据导出" style={{ marginBottom: 16 }}>
        <Button onClick={exportToCSV}>导出为 CSV</Button>
        <div style={{ fontSize: 12, color: "#999", marginTop: 8 }}>
          导出当前所有账单数据为 CSV 文件，可用 Excel 打开
        </div>
      </Card>

      <Card title="关于">
        <p>记账app v1.0.0</p>
        <p style={{ color: "#999" }}>
          基于 Tauri + React 构建的跨平台个人记账应用
        </p>
      </Card>

      <Modal
        title={editCategory ? "编辑分类" : "添加分类"}
        open={modalOpen}
        onOk={handleSaveCategory}
        onCancel={() => {
          form.resetFields();
          setEditCategory(null);
          setModalOpen(false);
        }}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="分类名称"
            rules={[{ required: true, message: "请输入名称" }]}
          >
            <Input placeholder="请输入分类名称" />
          </Form.Item>

          <Form.Item name="parent_id" label="上级分类（留空为一级分类）">
            <Select
              allowClear
              placeholder="选择上级分类（留空为一级分类）"
              options={categories.map((c) => ({
                label: `${c.icon} ${c.name}`,
                value: c.id,
              }))}
            />
          </Form.Item>

          <Form.Item name="icon" label="图标">
            <Input placeholder="请输入 emoji 图标（如 🍜）" maxLength={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "feat: implement settings page with category management and export"
```

---

### Task 9: Data Validation & Edge Cases

**Files:**
- Modify: `src/db/expenses.ts` (add validation checks)
- Modify: `src/db/categories.ts` (add dependency checks)
- Modify: `src/pages/Home.tsx` (add empty states)
- Modify: `src/pages/BillList.tsx` (add confirmation for batch operations)
- Modify: `src/pages/Statistics.tsx` (handle no-data gracefully)

**Interfaces:**
- Consumes: all existing functions

**Purpose:** This task adds no new features but hardens every screen and operation against realistic failure modes.

- [ ] **Step 1: Add delete guard — prevent deleting a category that has expense records**

In `src/db/categories.ts`, update `deleteCategory()`:

```ts
export async function deleteCategory(id: number): Promise<void> {
  const db = await getDb();

  // Check if any expense references this category or its children
  const children = await db.select<{ id: number }[]>(
    "SELECT id FROM categories WHERE parent_id = $1",
    [id]
  );

  const childIds = children.map(c => c.id);
  const checkIds = [id, ...childIds];
  
  // Build placeholders ($1, $2, ...)
  const placeholders = checkIds.map((_, i) => `$${i + 1}`).join(",");

  const usage = await db.select<{ count: number }[]>(
    `SELECT COUNT(*) as count FROM expenses WHERE category_id IN (${placeholders})`,
    checkIds
  );

  if (usage[0].count > 0) {
    throw new Error(`该分类下有 ${usage[0].count} 条账单记录，无法删除。请先删除相关账单。`);
  }

  // Delete children first, then parent
  await db.execute("DELETE FROM categories WHERE parent_id = $1", [id]);
  await db.execute("DELETE FROM categories WHERE id = $1", [id]);
}
```

- [ ] **Step 2: Add expense amount validation**

In `src/pages/Home.tsx`, the `AddExpenseModal` already validates `min: 0.01`. 
Ensure all CRUD flows handle database errors gracefully:

In `src/db/expenses.ts`, add validation wrapper:

```ts
export async function addExpense(input: AddExpenseInput): Promise<number> {
  const db = await getDb();

  // Validate category exists
  const cat = await db.select<{ id: number }[]>(
    "SELECT id FROM categories WHERE id = $1",
    [input.category_id]
  );
  if (cat.length === 0) {
    throw new Error("所选分类不存在");
  }

  const now = new Date().toISOString();
  const result = await db.execute(
    "INSERT INTO expenses (amount, category_id, note, date, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [input.amount, input.category_id, input.note || "", input.date, now, now]
  );
  return result.lastInsertId!;
}
```

- [ ] **Step 3: Add global error boundary**

Create `src/components/ErrorBoundary.tsx`:

```tsx
import { Component, type ReactNode } from "react";
import { Result, Button } from "antd";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Result
          status="error"
          title="应用出现错误"
          subTitle={this.state.error?.message}
          extra={
            <Button type="primary" onClick={() => window.location.reload()}>
              重新加载
            </Button>
          }
        />
      );
    }
    return this.props.children;
  }
}
```

Wrap in `src/main.tsx`:

```tsx
// Inside the render tree
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

- [ ] **Step 4: Commit**

```bash
cd "d:\记账app"
git add .
git commit -m "fix: add data validation, delete guards, and error boundary"
```

---

### Task 10: Final Polish & Build Verification

**Files:**
- Modify: `src/App.tsx` (add any missing styles)
- Modify: `src-tauri/tauri.conf.json` (final config)
- Verify: all pages compile and render

- [ ] **Step 1: Add global CSS**

Create `src/App.css`:

```css
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, "Noto Sans SC", sans-serif;
}

/* Make sidebar take full height */
#root {
  height: 100vh;
}

/* Ant Design overrides for compact layout */
.ant-layout-sider {
  position: sticky !important;
  top: 0;
  height: 100vh;
}
```

Import in `src/main.tsx`:

```tsx
import "./App.css";
```

- [ ] **Step 2: Verify build**

```bash
cd "d:\记账app"
pnpm tauri build
```

Expected: Build completes without errors, produces installers in `src-tauri/target/release/bundle/`.

- [ ] **Step 3: Verify app functionality checklist**

Check each item manually:
- [ ] App launches and shows the home page
- [ ] Click "记一笔" opens the modal
- [ ] Can pick category (two-level cascading)
- [ ] Enter amount, add note, pick date, save
- [ ] Bill list page shows the new record
- [ ] Can edit and delete records
- [ ] Home page shows updated stats and charts
- [ ] Statistics page shows monthly data
- [ ] Statistics page shows annual data
- [ ] Settings page shows category management
- [ ] Can add/edit/delete categories
- [ ] Category delete is blocked if expenses exist
- [ ] Export CSV downloads a valid file

- [ ] **Step 4: Final commit**

```bash
cd "d:\记账app"
git add .
git commit -m "chore: final polish and build verification"
```

---

## Self-Review Checklist

- [ ] **Task 1**: Scaffolds the project ✅
- [ ] **Task 2**: All DB types, CRUD, seed data ✅
- [ ] **Task 3**: Layout and routing ✅
- [ ] **Task 4**: Add expense modal and category picker ✅
- [ ] **Task 5**: Dashboard with charts ✅
- [ ] **Task 6**: Bill list with edit/delete ✅
- [ ] **Task 7**: Statistics with annual/monthly toggle ✅
- [ ] **Task 8**: Settings with category CRUD and export ✅
- [ ] **Task 9**: Validation, delete guards, error boundary ✅
- [ ] **Task 10**: Build verification ✅
- [ ] **Placeholder scan**: All code blocks contain real implementation — no TODOs, no TBDs ✅
- [ ] **Type consistency**: All interfaces use the same type names from `src/types/index.ts` ✅
- [ ] **Spec coverage**: Every requirement from claude.md has a corresponding task ✅
