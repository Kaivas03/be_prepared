import { SQLiteDatabase } from "expo-sqlite";
import { DB_Product, Product, ProductWithUsage } from "./dbTypes";
import { dbProdToProd } from "./dbUtils";

export const normalizeName = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLocaleLowerCase("pl");

/**
 * Filtr po fragmencie nazwy i sortowanie w JS – SQLite `LOWER()` / `LIKE`
 * ignorują wielkość liter tylko dla ASCII („łyżka” nie znalazłoby „Łyżka”),
 * a `ORDER BY` stawia polskie litery za „Z”. Słownik jest mały.
 */
export const matchesSearch = <T extends { name: string }>(
  rows: T[],
  search: string,
) => {
  const q = normalizeName(search);
  const filtered = q
    ? rows.filter((r) => normalizeName(r.name).includes(q))
    : rows;
  return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "pl"));
};

export const fetchProductsByName = async (
  db: SQLiteDatabase,
  search: string,
  onFetch: (p: Product[]) => void,
) => {
  const rows = await db.getAllAsync<DB_Product>(`SELECT * FROM products`);
  onFetch(matchesSearch(rows, search).map(dbProdToProd));
};

/** Produkt z liczbą zapasów, w których występuje (lista słownika). */
export const fetchProductsWithUsage = async (
  db: SQLiteDatabase,
  search: string,
): Promise<ProductWithUsage[]> => {
  const rows = await db.getAllAsync<DB_Product & { resource_count: number }>(
    `SELECT p.*, (SELECT COUNT(*) FROM resources r WHERE r.id_product = p.id) AS resource_count
     FROM products p
`,
  );
  return matchesSearch(rows, search).map((r) => ({
    ...dbProdToProd(r),
    resource_count: r.resource_count,
  }));
};

export type ProductUsage = { resources: number; checklists: number };

/** W ilu zapasach i na ilu checklistach występuje produkt. */
export const getProductUsage = async (
  db: SQLiteDatabase,
  id: number,
): Promise<ProductUsage> => {
  const row = await db.getFirstAsync<ProductUsage>(
    `SELECT
       (SELECT COUNT(*) FROM resources WHERE id_product = ?) AS resources,
       (SELECT COUNT(DISTINCT id_checklist) FROM checklist_items WHERE id_product = ?) AS checklists`,
    [id, id],
  );
  return { resources: row?.resources ?? 0, checklists: row?.checklists ?? 0 };
};

export type ProductSaveError = "empty" | "duplicate";

export type ProductSaveResult =
  | { ok: true; id: number }
  | { ok: false; error: ProductSaveError };

// Porównanie w JS – SQLite LOWER() nie obsługuje polskich znaków (Ł, Ś, Ż...)
const nameTaken = async (
  db: SQLiteDatabase,
  name: string,
  excludeId?: number,
): Promise<boolean> => {
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT name FROM products WHERE id != ?`,
    [excludeId ?? -1],
  );
  const target = normalizeName(name);
  return rows.some((r) => normalizeName(r.name) === target);
};

export const addProduct = async (
  db: SQLiteDatabase,
  product: Omit<Product, "id">,
): Promise<ProductSaveResult> => {
  const name = product.name.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "empty" };
  if (await nameTaken(db, name)) return { ok: false, error: "duplicate" };

  const result = await db.runAsync(
    `INSERT INTO products (name, size, unit) VALUES (?, ?, ?)`,
    [name, product.size ?? null, product.unit?.trim() || null],
  );
  return { ok: true, id: result.lastInsertRowId };
};

export const updateProduct = async (
  db: SQLiteDatabase,
  product: Product,
): Promise<ProductSaveResult> => {
  const name = product.name.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "empty" };
  if (await nameTaken(db, name, product.id))
    return { ok: false, error: "duplicate" };

  await db.runAsync(
    `UPDATE products SET name = ?, size = ?, unit = ? WHERE id = ?`,
    [name, product.size ?? null, product.unit?.trim() || null, product.id],
  );
  return { ok: true, id: product.id };
};

/**
 * Usuwa produkt, o ile nie jest używany w zapasach ani na checklistach.
 * Pozycje listy zakupów z tym produktem znikają razem z nim.
 */
export const deleteProduct = async (
  db: SQLiteDatabase,
  id: number,
): Promise<boolean> => {
  const usage = await getProductUsage(db, id);
  if (usage.resources > 0 || usage.checklists > 0) return false;

  let changes = 0;
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM shopping_items WHERE id_product = ?`, [id]);
    const result = await db.runAsync(`DELETE FROM products WHERE id = ?`, [id]);
    changes = result.changes;
  });
  return changes > 0;
};
