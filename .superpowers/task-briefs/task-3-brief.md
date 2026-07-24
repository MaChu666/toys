# Task 3: Layout & Navigation

## Context

The database layer (Task 2) is complete with all types, CRUD functions, and seed data. Now we need the app layout: sidebar navigation, routing, and page placeholders.

**Working directory:** `d:/记账app/`

## Existing Interfaces

From Task 2 (`src/db/`):
- `initDatabase()` — already called in `main.tsx`
- Functions from `categories.ts` and `expenses.ts` — not needed for this task

From Task 1:
- React Router 6 is installed
- antd 5.x is installed
- `@/` path alias resolves to `src/`

## Implementation

### Step 1: Create Zustand store

Write `src/stores/appStore.ts`:

```ts
import { create } from "zustand";

interface AppState {
  currentYear: number;
  currentMonth: number;
  setCurrentMonth: (year: number, month: number) => void;
  refreshKey: number;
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

### Step 2: Create Sidebar component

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

### Step 3: Create AppLayout component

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
        style={{ borderRight: "1px solid #f0f0f0", paddingTop: 8 }}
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

### Step 4: Write App.tsx with routing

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

### Step 5: Create placeholder pages

Write each page as a simple placeholder:

**`src/pages/Home.tsx`:**
```tsx
export default function Home() {
  return <div>首页 - 仪表盘</div>;
}
```

**`src/pages/BillList.tsx`:**
```tsx
export default function BillList() {
  return <div>账单列表</div>;
}
```

**`src/pages/Statistics.tsx`:**
```tsx
export default function Statistics() {
  return <div>统计报表</div>;
}
```

**`src/pages/Settings.tsx`:**
```tsx
export default function Settings() {
  return <div>设置</div>;
}
```

### Step 6: Update main.tsx

The current `src/main.tsx` should already call `initDatabase()` before rendering. Make sure it also imports `./App.css` and looks like:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initDatabase } from "./db";
import "./App.css";

initDatabase().then(() => {
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
```

### Step 7: Verify build

```bash
cd d:/记账app
npm run build
```

Expected: zero TypeScript errors.

### Step 8: Commit

```bash
git add .
git commit -m "feat: add layout, sidebar navigation, and routing"
```

## Verification

- `npm run build` passes with no errors
- App should compile into a working layout (sidebar + content area)
- 4 routes work: /, /bills, /statistics, /settings
- Sidebar highlights the active route

## Report

Write to: `d:/记账app/.superpowers/task-briefs/task-3-report.md`
Format: Status, Commits, Test results, Concerns
