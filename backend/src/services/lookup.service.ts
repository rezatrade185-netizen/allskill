import { pool } from "../database/pool";

export interface LookupRow {
  id: string;
  name: string;
  slug: string;
}

export async function listPlatforms(): Promise<LookupRow[]> {
  const result = await pool.query<LookupRow>(
    "SELECT id, name, slug FROM platforms WHERE is_active = TRUE ORDER BY name"
  );
  return result.rows;
}

export async function listCategories(): Promise<LookupRow[]> {
  const result = await pool.query<LookupRow>(
    "SELECT id, name, slug FROM categories WHERE is_active = TRUE ORDER BY name"
  );
  return result.rows;
}

export async function platformExists(id: string): Promise<boolean> {
  const result = await pool.query("SELECT 1 FROM platforms WHERE id = $1 AND is_active = TRUE", [
    id,
  ]);
  return (result.rowCount ?? 0) > 0;
}

export async function categoryExists(id: string): Promise<boolean> {
  const result = await pool.query(
    "SELECT 1 FROM categories WHERE id = $1 AND is_active = TRUE",
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}
