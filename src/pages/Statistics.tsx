import { useEffect, useState } from "react";
import {
  Row, Col, Card, Statistic, Segmented, Spin, Empty, Space,
} from "antd";
import { ArrowUpOutlined, ArrowDownOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getMonthlyStats } from "@/db/expenses";
import { formatMoney } from "@/lib/format";
import { CategoryBarChart, TrendLineChart } from "@/components/ExpenseCharts";
import type { MonthlyStats, CategoryStats, DailyStats } from "@/types";

type ViewMode = "monthly" | "annual";

/**
 * Return the number of days in the specified period.
 * For monthly: days in the month (or days elapsed if current month).
 * For annual: days in the year (or days elapsed if current year).
 */
function getDaysInPeriod(year: number, month: number, mode: ViewMode): number {
  if (mode === "monthly") {
    const now = new Date();
    if (year === now.getFullYear() && month === now.getMonth() + 1) {
      return now.getDate();
    }
    return new Date(year, month, 0).getDate();
  }
  // Annual
  const now = new Date();
  if (year === now.getFullYear()) {
    const startOfYear = new Date(year, 0, 1);
    const diff = now.getTime() - startOfYear.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  }
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  return isLeap ? 366 : 365;
}

/**
 * Aggregate stats across all 12 months of the given year.
 * Returns a MonthlyStats-compatible object (vsLastMonth doubles as vsLastYear).
 */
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

  // Sort daily totals chronologically
  allDailyTotals.sort((a, b) => a.date.localeCompare(b.date));

  // Recalculate percentages from aggregated totals
  const categories: CategoryStats[] = Array.from(categoryMap.values());
  for (const cat of categories) {
    cat.percentage = total > 0 ? Math.round((cat.total / total) * 10000) / 100 : 0;
  }
  categories.sort((a, b) => b.total - a.total);

  // Calculate vs previous year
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

  return {
    total,
    count,
    categories,
    dailyTotals: allDailyTotals,
    vsLastMonth: vsLastYear,
  };
}

export default function Statistics() {
  const { currentYear, currentMonth } = useAppStore();
  const [mode, setMode] = useState<ViewMode>("monthly");
  const [stats, setStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const data =
          mode === "monthly"
            ? await getMonthlyStats(currentYear, currentMonth)
            : await getAnnualStats(currentYear);
        if (!cancelled) setStats(data);
      } catch (err) {
        console.error("Failed to load statistics:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [currentYear, currentMonth, mode]);

  const daysElapsed = getDaysInPeriod(currentYear, currentMonth, mode);
  const dailyAvg = stats && stats.count > 0 ? stats.total / daysElapsed : 0;

  const vsLastPeriod = stats?.vsLastMonth ?? 0;
  const vsColor = vsLastPeriod > 0 ? "#ff4d4f" : "#52c41a";
  const vsIcon =
    vsLastPeriod > 0 ? (
      <ArrowUpOutlined />
    ) : vsLastPeriod < 0 ? (
      <ArrowDownOutlined />
    ) : null;

  const noData = stats && stats.count === 0;

  const title =
    mode === "monthly"
      ? `${currentYear}年${currentMonth}月支出统计`
      : `${currentYear}年支出统计`;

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
        ) : stats ? (
          <>
            {/* Stat cards */}
            <Row gutter={16}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title={mode === "monthly" ? "本月支出" : "本年支出"}
                    value={stats.total}
                    formatter={() => formatMoney(stats.total)}
                    valueStyle={{ color: vsColor, fontSize: 28 }}
                    suffix={
                      vsIcon ? (
                        <span
                          style={{
                            fontSize: 14,
                            color: vsColor,
                            marginLeft: 8,
                          }}
                        >
                          {vsIcon} {Math.abs(vsLastPeriod)}%
                        </span>
                      ) : undefined
                    }
                  />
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
                    value={dailyAvg}
                    formatter={() => formatMoney(dailyAvg)}
                  />
                </Card>
              </Col>
            </Row>

            {/* Charts */}
            <Row gutter={16}>
              <Col span={12}>
                <Card title="分类排行">
                  {stats.categories.length > 0 ? (
                    <CategoryBarChart data={stats.categories} />
                  ) : (
                    <Empty description="暂无分类数据" />
                  )}
                </Card>
              </Col>
              <Col span={12}>
                <Card title="支出趋势">
                  {stats.dailyTotals.length > 0 ? (
                    <TrendLineChart data={stats.dailyTotals} />
                  ) : (
                    <Empty description="暂无每日数据" />
                  )}
                </Card>
              </Col>
            </Row>
          </>
        ) : null}
      </Spin>
    </Space>
  );
}
