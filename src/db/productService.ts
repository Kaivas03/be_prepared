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

// DODANE: Dodawanie produktu
export const addProduct = async (
  db: SQLiteDatabase,
  product: Omit<Product, "id">,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO products (name, size, unit) VALUES (?, ?, ?)`,
    [product.name, product.size ?? null, product.unit ?? null],
  );
  return result.lastInsertRowId;
};

// DODANE: Edycja produktu
export const updateProduct = async (
  db: SQLiteDatabase,
  product: Product,
): Promise<void> => {
  await db.runAsync(
    `UPDATE products SET name = ?, size = ?, unit = ? WHERE id = ?`,
    [product.name, product.size ?? null, product.unit ?? null, product.id],
  );
};

// DODANE: Usuwanie produktu
export const deleteProduct = async (
  db: SQLiteDatabase,
  id: number,
): Promise<void> => {
  await db.runAsync(`DELETE FROM products WHERE id = ?`, [id]);
};
