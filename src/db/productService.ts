import { SQLiteDatabase } from "expo-sqlite";
import { DB_Product, Product } from "./dbTypes";
import { dbProdToProd } from "./dbUtils";

export const fetchProducts = async (
  db: SQLiteDatabase,
  onFetch: (p: Product[]) => void,
) => {
  const result = await db.getAllAsync<DB_Product>(
    `SELECT * FROM products ORDER BY name ASC`,
  );
  if (result && result.length > 0) {
    onFetch(result.map((p) => dbProdToProd(p)));
  } else {
    onFetch([]);
  }
};

export const fetchProductsByName = async (
  db: SQLiteDatabase,
  search: string,
  onFetch: (p: Product[]) => void,
) => {
  const trimmed = search.trim();

  if (trimmed.length === 0) {
    const result = await db.getAllAsync<DB_Product>(
      `SELECT * FROM products ORDER BY name ASC`,
    );

    if (result && result.length > 0) {
      onFetch(result.map((p) => dbProdToProd(p)));
    } else {
      onFetch([]);
    }
  } else {
    const result = await db.getAllAsync<DB_Product>(
      `SELECT * FROM products 
       WHERE LOWER(name) LIKE LOWER(?) 
       ORDER BY name ASC`,
      [`%${trimmed}%`],
    );

    if (result && result.length > 0) {
      onFetch(result.map((p) => dbProdToProd(p)));
    } else {
      onFetch([]);
    }
  }
};

// DODANE: Dodawanie produktu
export const addProduct = async (
  db: SQLiteDatabase,
  product: Omit<Product, "id">,
): Promise<boolean> => {
  const trimmed = product.name.trim();

  const checkResult = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count 
     FROM products 
     WHERE LOWER(name) = LOWER(?)`,
    [trimmed],
  );

  if ((checkResult?.count ?? 0) > 0) {
    return false;
  } else {
    const result = await db.runAsync(
      `INSERT INTO products (name, size, unit) VALUES (?, ?, ?)`,
      [product.name, product.size ?? null, product.unit ?? null],
    );
    return typeof result.lastInsertRowId === "number";
  }
};

// DODANE: Edycja produktu
export const updateProduct = async (
  db: SQLiteDatabase,
  product: Product,
): Promise<boolean> => {
  const trimmed = product.name.trim();

  const checkResult = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count 
     FROM products 
     WHERE LOWER(name) = LOWER(?)`,
    [trimmed],
  );

  if ((checkResult?.count ?? 0) > 0) {
    return false;
  } else {
    const result = await db.runAsync(
      `UPDATE products SET name = ?, size = ?, unit = ? WHERE id = ?`,
      [product.name, product.size ?? null, product.unit ?? null, product.id],
    );
    return result.changes > 0;
  }
};

// DODANE: Usuwanie produktu
export const deleteProduct = async (
  db: SQLiteDatabase,
  id: number,
): Promise<boolean> => {
  // 1. Sprawdź czy produkt jest w zapasach
  const resourceCheck = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM resources WHERE id_product = ?`,
    [id],
  );

  // 2. Sprawdź czy produkt jest na jakiejkolwiek checkliście
  const checklistCheck = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM checklist_items WHERE id_product = ?`,
    [id],
  );

  const isUsed =
    (resourceCheck?.count ?? 0) > 0 || (checklistCheck?.count ?? 0) > 0;

  if (isUsed) {
    return false;
  } else {
    const result = await db.runAsync(`DELETE FROM products WHERE id = ?`, [id]);
    return result.changes > 0;
  }
};
