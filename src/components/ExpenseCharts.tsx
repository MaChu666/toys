import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar,
} from "recharts";
import { CHART_COLORS } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import type { CategoryStats, DailyStats } from "@/types";

interface CategoryPieChartProps {
  data: CategoryStats[];
}

interface TrendLineChartProps {
  data: DailyStats[];
}

interface DualTrendLineChartProps {
  expenseData: DailyStats[];
  incomeData: DailyStats[];
}

interface CategoryBarChartProps {
  data: CategoryStats[];
}

export function CategoryPieChart({ data }: CategoryPieChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          dataKey="total"
          nameKey="category_name"
          cx="50%"
          cy="50%"
          innerRadius={50}
          outerRadius={90}
          label={({ name, percent }: { name?: string; percent?: number }) =>
            `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`
          }
        >
          {data.map((_, index) => (
            <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value: unknown) => formatMoney(Number(value))} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function TrendLineChart({ data }: TrendLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="date"
          tickFormatter={(val: string) => val.slice(5)}
        />
        <YAxis />
        <Tooltip
          formatter={(value: unknown) => [formatMoney(Number(value)), "金额"]}
          labelFormatter={(label) => String(label).slice(5)}
        />
        <Line
          type="monotone"
          dataKey="total"
          stroke="#1677ff"
          strokeWidth={2}
          dot={{ r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DualTrendLineChart({ expenseData, incomeData }: DualTrendLineChartProps) {
  // Merge expense and income data into a single array by date
  const dateMap = new Map<string, { date: string; expense: number; income: number }>();

  for (const d of expenseData) {
    dateMap.set(d.date, { date: d.date, expense: d.total, income: 0 });
  }
  for (const d of incomeData) {
    const existing = dateMap.get(d.date);
    if (existing) {
      existing.income = d.total;
    } else {
      dateMap.set(d.date, { date: d.date, expense: 0, income: d.total });
    }
  }

  const mergedData = Array.from(dateMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={mergedData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="date"
          tickFormatter={(val: string) => val.slice(5)}
        />
        <YAxis />
        <Tooltip
          formatter={(value: unknown, name: string) => [
            formatMoney(Number(value)),
            name === "expense" ? "支出" : "收入",
          ]}
          labelFormatter={(label) => String(label).slice(5)}
        />
        <Line
          type="monotone"
          dataKey="expense"
          name="expense"
          stroke="#ff4d4f"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
        <Line
          type="monotone"
          dataKey="income"
          name="income"
          stroke="#52c41a"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CategoryBarChart({ data }: CategoryBarChartProps) {
  const sortedData = [...data].sort((a, b) => b.total - a.total);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={sortedData} layout="vertical" margin={{ left: 10, right: 10 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" />
        <YAxis type="category" dataKey="category_name" width={80} />
        <Tooltip
          formatter={(value: unknown) => formatMoney(Number(value))}
          labelStyle={{ fontWeight: "bold" }}
        />
        <Bar dataKey="total" fill="#1677ff" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
