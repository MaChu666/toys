import { getDb } from ".";
import type {
  IncomeWithCategory,
  AddIncomeInput,
  DateRange,
  MonthlyIncomeStats,
  CategoryStats,
  DailyStats,
} from "@/types";

export async function addIncome(input: AddIncomeInput): Promise<number> {
  const db = await getDb();

  const categoryCheck = await db.select<{ count: number }[]>(
    "SELECT COUNT(*) as count FROM income_categories WHERE id = $1",
    [input.category_id]
  );
  if (categoryCheck[0].count === 0) {
    throw new Error(`Income category with id ${input.category_id} does not exist`);
  }

  const result = await db.execute(
    "INSERT INTO incomes (amount, category_id, note, date) VALUES ($1, $2, $3, $4)",
    [input.amount, input.category_id, input.note ?? "", input.date]
  );
  return result.lastInsertId!;
}

export async function updateIncome(
  id: number,
  input: Partial<AddIncomeInput>
): Promise<void> {
  const db = await getDb();

  const entries = Object.entries(input).filter(
    ([_, v]) => v !== undefined
  ) as [string, string | number][];

  if (entries.length === 0) return;

  const setClauses = entries.map(([key], i) => `${key} = $${i + 1}`);
  const values = entries.map(([_, v]) => v);

  setClauses.push(`updated_at = datetime('now', 'localtime')`);

  values.push(id);
  await db.execute(
    `UPDATE incomes SET ${setClauses.join(", ")} WHERE id = $${entries.length + 1}`,
    values
  );
}

export async function deleteIncome(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM incomes WHERE id = $1", [id]);
}

export async function getIncomesByDateRange(
  range: DateRange,
  categoryId?: number
): Promise<IncomeWithCategory[]> {
  const db = await getDb();

  let query = `
    SELECT e.*,
           c.name AS category_name,
           c.icon AS category_icon,
           COALESCE(p.name, '') AS parent_category_name
    FROM incomes e
    JOIN income_categories c ON e.category_id = c.id
    LEFT JOIN income_categories p ON c.parent_id = p.id
    WHERE e.date >= $1 AND e.date <= $2
  `;
  const values: unknown[] = [range.start, range.end];

  if (categoryId !== undefined) {
    query += ` AND (e.category_id = $${values.length + 1} OR c.parent_id = $${values.length + 1})`;
    values.push(categoryId);
  }

  query += " ORDER BY e.date DESC, e.id DESC";

  return db.select<IncomeWithCategory[]>(query, values);
}

export async function getMonthlyIncomeStats(
  year: number,
  month: number
): Promise<MonthlyIncomeStats> {
  const db = await getDb();

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;

  let nextYear = year;
  let nextMonth = month + 1;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear++;
  }
  const endDate = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;

  const totals = await db.select<{ total: number; count: number }[]>(
    `SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
     FROM incomes
     WHERE date >= $1 AND date < $2`,
    [startDate, endDate]
  );
  const monthTotal = totals[0].total;
  const monthCount = totals[0].count;

  const rawCategories = await db.select<
    {
      category_id: number;
      category_name: string;
      category_icon: string;
      total: number;
      count: number;
    }[]
  >(
    `SELECT c.id AS category_id,
            c.name AS category_name,
            c.icon AS category_icon,
            SUM(e.amount) AS total,
            COUNT(*) AS count
     FROM incomes e
     JOIN income_categories c ON e.category_id = c.id
     WHERE e.date >= $1 AND e.date < $2
     GROUP BY c.id, c.name, c.icon
     ORDER BY total DESC`,
    [startDate, endDate]
  );

  const categories: CategoryStats[] = rawCategories.map((cat) => ({
    ...cat,
    percentage:
      monthTotal > 0 ? Math.round((cat.total / monthTotal) * 10000) / 100 : 0,
  }));

  const dailyTotals = await db.select<DailyStats[]>(
    `SELECT date,
            SUM(amount) AS total,
            COUNT(*) AS count
     FROM incomes
     WHERE date >= $1 AND date < $2
     GROUP BY date
     ORDER BY date`,
    [startDate, endDate]
  );

  // vsLastMonth
  let prevYear = year;
  let prevMonth = month - 1;
  if (prevMonth < 1) {
    prevMonth = 12;
    prevYear--;
  }
  const prevStartDate = `${prevYear}-${String(prevMonth).padStart(2, "0")}-01`;

  let prevEndYear = prevYear;
  let prevEndMonth = prevMonth + 1;
  if (prevEndMonth > 12) {
    prevEndMonth = 1;
    prevEndYear++;
  }
  const prevEndDate = `${prevEndYear}-${String(prevEndMonth).padStart(2, "0")}-01`;

  const prevTotals = await db.select<{ total: number }[]>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM incomes
     WHERE date >= $1 AND date < $2`,
    [prevStartDate, prevEndDate]
  );
  const prevTotal = prevTotals[0].total;

  let vsLastMonth: number;
  if (prevTotal > 0) {
    vsLastMonth = Math.round(((monthTotal - prevTotal) / prevTotal) * 10000) / 100;
  } else if (monthTotal > 0) {
    vsLastMonth = 100;
  } else {
    vsLastMonth = 0;
  }

  return {
    total: monthTotal,
    count: monthCount,
    categories,
    dailyTotals,
    vsLastMonth,
  };
}
