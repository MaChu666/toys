import { useEffect, useState, useCallback } from "react";
import {
  Row, Col, Card, Statistic, Select, Button, Spin, Empty, Space,
} from "antd";
import { PlusOutlined, ArrowUpOutlined, ArrowDownOutlined } from "@ant-design/icons";
import { useAppStore } from "@/stores/appStore";
import { getMonthlyStats } from "@/db/expenses";
import { formatMoney } from "@/lib/format";
import { MONTH_NAMES } from "@/lib/constants";
import { CategoryPieChart, TrendLineChart } from "@/components/ExpenseCharts";
import TransactionModal from "@/components/TransactionModal";
import type { MonthlyStats } from "@/types";

function getDaysElapsed(year: number, month: number): number {
  const now = new Date();
  if (year === now.getFullYear() && month === now.getMonth() + 1) {
    return now.getDate();
  }
  return new Date(year, month, 0).getDate();
}

export default function Home() {
  const { currentYear, currentMonth, setCurrentMonth, refreshKey } = useAppStore();
  const [stats, setStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const data = await getMonthlyStats(currentYear, currentMonth);
        if (!cancelled) setStats(data);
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
  const dailyAvg = stats && stats.count > 0 ? stats.total / daysElapsed : 0;

  const vsLastMonth = stats?.vsLastMonth ?? 0;
  const vsColor = vsLastMonth > 0 ? "#ff4d4f" : "#52c41a";
  const vsIcon = vsLastMonth > 0 ? <ArrowUpOutlined /> : vsLastMonth < 0 ? <ArrowDownOutlined /> : null;

  const noData = stats && stats.count === 0;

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
        ) : stats ? (
          <>
            {/* Stat cards */}
            <Row gutter={16}>
              <Col span={8}>
                <Card>
                  <Statistic
                    title="本月支出"
                    value={stats.total}
                    formatter={() => formatMoney(stats.total)}
                    valueStyle={{ color: vsColor, fontSize: 28 }}
                    suffix={
                      vsIcon ? (
                        <span style={{ fontSize: 14, color: vsColor, marginLeft: 8 }}>
                          {vsIcon} {Math.abs(vsLastMonth)}%
                        </span>
                      ) : undefined
                    }
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card>
                  <Statistic title="笔数" value={stats.count} suffix="笔" />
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
                <Card title="分类占比">
                  {stats.categories.length > 0 ? (
                    <CategoryPieChart data={stats.categories} />
                  ) : (
                    <Empty description="暂无分类数据" />
                  )}
                </Card>
              </Col>
              <Col span={12}>
                <Card title="每日趋势">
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

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultType="expense"
      />
    </Space>
  );
}
