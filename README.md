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
# 前端开发模式（浏览器预览）
npm run dev

# 完整桌面应用开发模式
npm run tauri:dev

# 生产构建
npm run tauri:build
```

### 注意事项

- 如果项目路径包含中文，完整 Tauri 构建（`npm run tauri:build`）可能因 MinGW 工具链限制失败
- 前端开发模式（`npm run dev`）不受路径影响
- 建议将项目放在纯英文路径下以进行完整构建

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
