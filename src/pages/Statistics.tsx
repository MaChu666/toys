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
