import { getDb } from ".";
import type { Category, CategoryWithChildren, AddCategoryInput } from "@/types";

/**
 * Get all categories as a tree structure (parents with children nested).
 */
export async function getAllCategories(): Promise<CategoryWithChildren[]> {
  const db = await getDb();
  const rows = await db.select<Category[]>(
    "SELECT * FROM categories ORDER BY sort_order, id"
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
 * Get all categories as a flat list.
 */
export async function getCategoriesFlat(): Promise<Category[]> {
  const db = await getDb();
  return db.select<Category[]>(
    "SELECT * FROM categories ORDER BY sort_order, id"
  );
}

/**
 * Get a single category by ID.
 */
export async function getCategoryById(
  id: number
): Promise<Category | null> {
  const db = await getDb();
  const rows = await db.select<Category[]>(
    "SELECT * FROM categories WHERE id = $1",
    [id]
  );
  return rows[0] ?? null;
}

/**
 * Add a new category. Returns the new category's ID.
 */
export async function addCategory(input: AddCategoryInput): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    "INSERT INTO categories (name, parent_id, icon, sort_order) VALUES ($1, $2, $3, $4)",
    [input.name, input.parent_id ?? null, input.icon ?? "📦", input.sort_order ?? 0]
  );
  return result.lastInsertId!;
}

/**
 * Update an existing category. Only the provided fields are updated.
 */
export async function updateCategory(
  id: number,
  input: Partial<AddCategoryInput>
): Promise<void> {
  const db = await getDb();

  const entries = Object.entries(input).filter(
    ([_, v]) => v !== undefined
  ) as [string, string | number | null][];

  if (entries.length === 0) return;

  const setClauses = entries.map(
    ([key], i) => `${key} = $${i + 1}`
  );
  const values = entries.map(([_, v]) => v);

  values.push(id);
  await db.execute(
    `UPDATE categories SET ${setClauses.join(", ")} WHERE id = $${entries.length + 1}`,
    values
  );
}

/**
 * Delete a category and its children.
 * Throws an error if any expenses reference this category or its children.
 */
export async function deleteCategory(id: number): Promise<void> {
  const db = await getDb();

  // Get all child categories
  const children = await db.select<Category[]>(
    "SELECT * FROM categories WHERE parent_id = $1",
    [id]
  );
  const childIds = children.map((c) => c.id);

  // Collect all category IDs that would be affected
  const allIds = [id, ...childIds];

  // Check for existing expense references
  const placeholders = allIds.map((_, i) => `$${i + 1}`).join(", ");
  const expenseCheck = await db.select<{ count: number }[]>(
    `SELECT COUNT(*) as count FROM expenses WHERE category_id IN (${placeholders})`,
    allIds
  );

  if (expenseCheck[0].count > 0) {
    throw new Error(
      `Cannot delete category: ${expenseCheck[0].count} expense record(s) still reference this category or its children`
    );
  }

  // Delete children first, then the parent
  for (const childId of childIds) {
    await db.execute("DELETE FROM categories WHERE id = $1", [childId]);
  }
  await db.execute("DELETE FROM categories WHERE id = $1", [id]);
}
