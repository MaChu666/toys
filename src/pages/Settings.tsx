import { useEffect, useState, useCallback } from "react";
import {
  Card, Table, Button, Modal, Form, Input, Select, Tabs,
  Popconfirm, message, Space,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getAllCategories, addCategory, updateCategory, deleteCategory } from "@/db/categories";
import { getDb } from "@/db";
import type { CategoryWithChildren, Category, AddCategoryInput } from "@/types";

interface ChildWithParentName extends Category {
  parentName: string;
}

interface CsvRow {
  date: string;
  amount: number;
  parent_name: string;
  child_name: string;
  note: string;
  created_at: string;
}

export default function Settings() {
  const triggerRefresh = useAppStore((s) => s.triggerRefresh);
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [tabKey, setTabKey] = useState("parent");
  const [form] = Form.useForm();
  const [exportLoading, setExportLoading] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const data = await getAllCategories();
      setCategories(data);
    } catch (err) {
      console.error("Failed to load categories:", err);
      message.error("加载分类失败");
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Flatten all child categories with their parent name for the 二级分类 tab
  const allChildren: ChildWithParentName[] = categories.flatMap((parent) =>
    parent.children.map((child) => ({ ...child, parentName: parent.name }))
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
      await deleteCategory(id);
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
        await updateCategory(editingCategory.id, input);
        message.success("修改成功");
      } else {
        await addCategory(input);
        message.success("添加成功");
      }
      setModalOpen(false);
      fetchCategories();
      triggerRefresh();
    } catch (err) {
      // Form validation errors are handled by antd internally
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
      const rows = await db.select<CsvRow[]>(
        `SELECT e.date, e.amount,
                CASE WHEN p.name IS NOT NULL THEN p.name ELSE c.name END as parent_name,
                CASE WHEN p.name IS NOT NULL THEN c.name ELSE '' END as child_name,
                e.note, e.created_at
         FROM expenses e
         JOIN categories c ON e.category_id = c.id
         LEFT JOIN categories p ON c.parent_id = p.id
         ORDER BY e.date DESC, e.id DESC`
      );

      const headers = ["日期", "金额", "大类", "小类", "备注", "创建时间"];
      const csvRows = rows.map((row) =>
        [row.date, row.amount, row.parent_name, row.child_name, row.note, row.created_at]
          .map((cell) => {
            const str = String(cell);
            // Escape quotes and wrap in quotes if contains comma, quote, or newline
            if (str.includes(",") || str.includes('"') || str.includes("\n")) {
              return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
          })
          .join(",")
      );

      const bom = "﻿";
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
          dataSource={categories}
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
        title="分类管理"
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
        <p>一个简单易用的个人记账应用，支持分类管理、数据统计与导出功能。</p>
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
              options={categories.map((cat) => ({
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
