import { databasePool } from "../db/pool.js";
import { AppError } from "../utils/errors.js";

export type Category = {
  id: number;
  name: string;
};

export async function listCategories(): Promise<Category[]> {
  const result = await databasePool.query<Category>("SELECT id, name FROM categories ORDER BY name ASC");
  return result.rows;
}

export async function getCategoryById(categoryId: number): Promise<Category> {
  const result = await databasePool.query<Category>("SELECT id, name FROM categories WHERE id = $1", [categoryId]);
  const category = result.rows[0];
  if (!category) throw new AppError(404, "NOT_FOUND", "Category not found");
  return category;
}

export async function createCategory(input: { name: string }): Promise<Category> {
  const name = input.name.trim();
  const existing = await databasePool.query("SELECT id FROM categories WHERE name = $1", [name]);
  if ((existing.rowCount ?? 0) > 0) {
    throw new AppError(409, "CONFLICT", "Category already exists");
  }

  const result = await databasePool.query<Category>(
    "INSERT INTO categories (name) VALUES ($1) RETURNING id, name",
    [name]
  );
  return result.rows[0];
}

export async function updateCategory(categoryId: number, input: { name?: string }): Promise<Category> {
  const current = await getCategoryById(categoryId);

  if (input.name) {
    const name = input.name.trim();
    const existing = await databasePool.query("SELECT id FROM categories WHERE name = $1 AND id <> $2", [
      name,
      categoryId
    ]);
    if ((existing.rowCount ?? 0) > 0) {
      throw new AppError(409, "CONFLICT", "Category already exists");
    }
  }

  const result = await databasePool.query<Category>(
    "UPDATE categories SET name = COALESCE($1, name) WHERE id = $2 RETURNING id, name",
    [input.name?.trim() ?? null, current.id]
  );
  return result.rows[0];
}

export async function deleteCategory(categoryId: number): Promise<{ deletedCategoryId: number }> {
  try {
    const result = await databasePool.query("DELETE FROM categories WHERE id = $1 RETURNING id", [categoryId]);
    if ((result.rowCount ?? 0) === 0) throw new AppError(404, "NOT_FOUND", "Category not found");
    return { deletedCategoryId: categoryId };
  } catch (error: any) {
    if (error?.code === "23503") {
      throw new AppError(409, "CONFLICT", "Category is in use");
    }
    throw error;
  }
}
