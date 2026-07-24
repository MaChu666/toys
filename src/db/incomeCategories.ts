import { getDb } from ".";
import type { Category, CategoryWithChildren, AddCategoryInput } from "@/types";

const TABLE = "income_categories";

/**
 * Get all income categories as a tree structure (parents with children nested).
 */
export async function getAllIncomeCategories(): Promise<CategoryWithChildren[]> {
  const db = await getDb();
  const rows = await db.select<Category[]>(
    `SELECT * FROM ${TABLE} ORDER BY sort_order, id`
  );

  const parents = new Map<number, CategoryWithChildren>();
  const children: Category[] = [];

  for (const row of rows) {
    if (row.parent_id === null) {
      parents.set(row.id, { ...row, children: [] });
    } else {
      children.push(row);
    }
  }

  for (const child of children) {
    const parent = parents.get(child.parent_id!);
    if (parent) {
      parent.children.push(child);
    }
  }

  return Array.from(parents.values());
}

/**
 * Get all income categories as a flat list.
 */
export async function getIncomeCategoriesFlat(): Promise<Category[]> {
  const db = await getDb();
  return db.select<Category[]>(
    `SELECT * FROM ${TABLE} ORDER BY sort_order, id`
  );
}

/**
 * Get a single income category by ID.
 */
export async function getIncomeCategoryById(
  id: number
): Promise<Category | null> {
  const db = await getDb();
  const rows = await db.select<Category[]>(
    `SELECT * FROM ${TABLE} WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

/**
 * Add a new income category. Returns the new category's ID.
 */
export async function addIncomeCategory(input: AddCategoryInput): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO ${TABLE} (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)`,
    [input.name, input.parent_id ?? null, input.icon ?? "💰", input.sort_order ?? 0]
  );
  return result.lastInsertId!;
}

/**
 * Update an existing income category.
 */
export async function updateIncomeCategory(
  id: number,
  input: Partial<AddCategoryInput>
): Promise<void> {
  const db = await getDb();
  const entries = Object.entries(input).filter(
    ([_, v]) => v !== undefined
  ) as [string, string | number | null][];
  if (entries.length === 0) return;

  const setClauses = entries.map(([key], i) => `${key} = $${i + 1}`);
  const values = entries.map(([_, v]) => v);

  values.push(id);
  await db.execute(
    `UPDATE ${TABLE} SET ${setClauses.join(", ")} WHERE id = $${entries.length + 1}`,
    values
  );
}

/**
 * Delete an income category and its children.
 * Throws if any incomes reference this category or its children.
 */
export async function deleteIncomeCategory(id: number): Promise<void> {
  const db = await getDb();

  const children = await db.select<Category[]>(
    `SELECT * FROM ${TABLE} WHERE parent_id = $1`,
    [id]
  );
  const childIds = children.map((c) => c.id);
  const allIds = [id, ...childIds];

  const placeholders = allIds.map((_, i) => `$${i + 1}`).join(", ");
  const expenseCheck = await db.select<{ count: number }[]>(
    `SELECT COUNT(*) as count FROM incomes WHERE category_id IN (${placeholders})`,
    allIds
  );

  if (expenseCheck[0].count > 0) {
    throw new Error(
      `Cannot delete category: ${expenseCheck[0].count} income record(s) still reference this category or its children`
    );
  }

  for (const childId of childIds) {
    await db.execute(`DELETE FROM ${TABLE} WHERE id = $1`, [childId]);
  }
  await db.execute(`DELETE FROM ${TABLE} WHERE id = $1`, [id]);
}
