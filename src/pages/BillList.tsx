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
  const [categoryFilter, setCategoryFilter] = useState<{ id: number; type: 'expense' | 'income' } | undefined>(undefined);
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
          getExpensesByDateRange(range, categoryFilter?.type === 'expense' ? categoryFilter.id : undefined),
          getIncomesByDateRange(range, categoryFilter?.type === 'income' ? categoryFilter.id : undefined),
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
  const filterCategoryOptions: { label: string; options: { value: string; label: string }[] }[] = [];
  if (filterType !== "income") {
    filterCategoryOptions.push({
      label: "支出",
      options: expenseCategories.map((cat) => ({
        value: `expense:${cat.id}`,
        label: `${cat.icon} ${cat.name}`,
      })),
    });
  }
  if (filterType !== "expense") {
    filterCategoryOptions.push({
      label: "收入",
      options: incomeCategories.map((cat) => ({
        value: `income:${cat.id}`,
        label: `${cat.icon} ${cat.name}`,
      })),
    });
  }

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
          value={categoryFilter ? `${categoryFilter.type}:${categoryFilter.id}` : undefined}
          onChange={(val) => {
            if (!val) {
              setCategoryFilter(undefined);
            } else {
              const [type, idStr] = val.split(':');
              setCategoryFilter({ id: Number(idStr), type: type as 'expense' | 'income' });
            }
          }}
          options={filterCategoryOptions}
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
