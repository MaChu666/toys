import { useEffect, useState } from "react";
import {
  Select, Button, Spin, Empty, List, Popconfirm, message, Space, Typography,
} from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getExpensesByDateRange, deleteExpense } from "@/db/expenses";
import { getAllCategories } from "@/db/categories";
import { getMonthRange, formatMoney, formatDate } from "@/lib/format";
import TransactionModal from "@/components/TransactionModal";
import type { ExpenseWithCategory, CategoryWithChildren } from "@/types";

export default function BillList() {
  const { currentYear, currentMonth, refreshKey, triggerRefresh } = useAppStore();
  const [expenses, setExpenses] = useState<ExpenseWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<number | undefined>(undefined);
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState<{
    id: number;
    amount: number;
    category_id: number;
    note: string;
    date: string;
  } | undefined>(undefined);

  // Load categories for filter dropdown
  useEffect(() => {
    getAllCategories().then(setCategories);
  }, []);

  // Load expenses
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const range = getMonthRange(currentYear, currentMonth);
        const data = await getExpensesByDateRange(range, categoryFilter);
        if (!cancelled) setExpenses(data);
      } catch (err) {
        console.error("Failed to load expenses:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [currentYear, currentMonth, refreshKey, categoryFilter]);

  // Group expenses by date
  const grouped = expenses.reduce<Record<string, ExpenseWithCategory[]>>((acc, expense) => {
    if (!acc[expense.date]) acc[expense.date] = [];
    acc[expense.date].push(expense);
    return acc;
  }, {});

  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const handleEdit = (expense: ExpenseWithCategory) => {
    setEditData({
      id: expense.id,
      amount: expense.amount,
      category_id: expense.category_id,
      note: expense.note,
      date: expense.date,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteExpense(id);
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

  const noData = !loading && expenses.length === 0;

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      {/* Category filter */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Select
          allowClear
          placeholder="按分类筛选"
          style={{ width: 200 }}
          value={categoryFilter}
          onChange={(val) => setCategoryFilter(val ?? undefined)}
          options={categories.map((cat) => ({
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
                        onConfirm={() => handleDelete(item.id)}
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
                    <div style={{ fontWeight: "bold", fontSize: 16 }}>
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
        defaultType="expense"
      />
    </Space>
  );
}
