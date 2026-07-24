# Task 8: Settings Page

## Context

Now implement the Settings page with category management (CRUD) and CSV export.

**Working directory:** `d:/记账app/`

## Existing Interfaces

From Task 2:
- `getAllCategories(): Promise<CategoryWithChildren[]>`
- `addCategory(input: AddCategoryInput): Promise<number>`
- `updateCategory(id, input): Promise<void>`
- `deleteCategory(id): Promise<void>` — throws if expenses reference it
- `getDb()` — raw DB access for export

From Task 3:
- `useAppStore` with `triggerRefresh()`

## Implementation

Write `src/pages/Settings.tsx`:

### Category Management Card
- Title: "分类管理", extra button: "添加分类" (primary, PlusOutlined)
- Two tabs using `<Tabs>`:
  - **一级分类** tab: Table with columns: 图标, 名称, 子分类数, 操作(编辑/删除)
  - **二级分类** tab: Table with columns: 所属大类, 名称, 操作(编辑/删除)
- Tables have `pagination={false}`, `size="small"`

### Add/Edit Category Modal
- Modal with Form:
  - 分类名称 (Input, required)
  - 上级分类 (Select, optional — if empty, creates first-level category; options are existing parent categories)
  - 图标 (Input, emoji, optional)
- Title: "添加分类" or "编辑分类"

### Delete Category
- Popconfirm with descriptive message
- If category has expenses, `deleteCategory()` will throw — catch and show `message.error()`

### CSV Export Card
- Card title: "数据导出"
- Button "导出为 CSV" 
- On click: query all expenses with JOIN to categories, build CSV string, create Blob download
- CSV headers: 日期, 金额, 大类, 小类, 备注, 创建时间
- Add BOM (\uFEFF) for Chinese character support in Excel
- Use `URL.createObjectURL` + `<a>.click()` for download

### About Card
- App name + version (v1.0.0)
- Brief description

### Verify build

```bash
npm run build
```

### Commit

```bash
git add .
git commit -m "feat: implement settings page with category management and export"
```

## Report

Write to: `d:/记账app/.superpowers/task-briefs/task-8-report.md`
