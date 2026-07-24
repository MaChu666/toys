# 记账app

一个基于 **Tauri 2 + React + TypeScript + SQLite** 的跨平台个人记账桌面应用，支持 Windows 和 macOS。

## 功能

- 💰 **记录花销** — 支持人民币（¥），精确到分
- 📂 **二级分类** — 10 个一级大类 + 30+ 个二级小类，支持自定义
- 📊 **数据看板** — 月度支出总览、分类占比饼图、每日趋势折线图
- 📋 **账单流水** — 按日分组、分类筛选、编辑/删除
- 📈 **统计报表** — 月度/年度切换、分类排行、支出趋势
- ⚙️ **分类管理** — 自定义增删改分类
- 📤 **数据导出** — 导出为 CSV（Excel 可直接打开）

## 技术栈

| 层 | 技术 |
|-----|------|
| 桌面框架 | Tauri 2.x |
| 前端 | React 18 + TypeScript |
| UI 组件 | Ant Design 5.x |
| 图表 | Recharts |
| 状态管理 | Zustand |
| 路由 | React Router 6 |
| 数据库 | SQLite（@tauri-apps/plugin-sql） |
| 构建 | Vite |

## 快速开始

```bash
# 安装依赖
npm install

# 🚀 启动桌面应用（推荐）
npm run tauri:dev
```

> ⚠️ **不要使用 `npm run dev`** — 这个命令只会启动前端 Vite 服务，但记账app 依赖 Tauri 后端提供的 SQLite 数据库，在浏览器中无法正常运行。请使用 `npm run tauri:dev` 启动桌面应用。

### 关于中文路径

如果项目路径**包含中文字符**（如本项目在 `d:\记账app`），Windows 上的 Rust MinGW 工具链可能无法编译。解决方法：

**方法一：移动项目到纯英文路径（推荐）**
```bash
cd d:/
mv d:/记账app d:/jizhang-app
cd d:/jizhang-app
npm run tauri:dev
```

**方法二：切换到 MSVC Rust 工具链**
```bash
rustup default stable-msvc
npm run tauri:dev
```

## 项目结构

```
src/
├── components/        # 通用组件（布局、弹窗、图表等）
├── pages/             # 页面（首页、账单、统计、设置）
├── stores/            # Zustand 状态管理
├── db/                # SQLite 数据库操作
├── lib/               # 工具函数和常量
└── types/             # TypeScript 类型定义
```
