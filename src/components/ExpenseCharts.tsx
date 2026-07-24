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
