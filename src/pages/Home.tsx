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
