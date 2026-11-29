import { SQLiteDatabase } from "expo-sqlite";
import { formatDateToSave } from "../constants/utils";
import {
  DB_Product,
  DB_ShoppingItem,
  Placement,
  ShoppingItem,
} from "./dbTypes";

/** Zużyte zapasy do odkupienia, alfabetycznie. */
export const fetchShoppingItems = async (
  db: SQLiteDatabase,
): Promise<ShoppingItem[]> => {
  const rows = await db.getAllAsync<
    DB_ShoppingItem & Omit<DB_Product, "id"> & { product_id: number }
  >(
    `SELECT s.id, s.id_product, s.placement, s.ammount, s.created_at,
      p.id AS product_id, p.name, p.size, p.unit
    FROM shopping_items s
    JOIN products p ON p.id = s.id_product`,
  );
  return rows
    .map((r) => ({
      id: r.id,
      placement: r.placement,
      ammount: r.ammount,
      product: {
        id: r.product_id,
        name: r.name,
        size: r.size ?? undefined,
        unit: r.unit ?? undefined,
      },
    }))
    .sort((a, b) => a.product.name.localeCompare(b.product.name, "pl"));
};

/**
 * Dodaje zużyty zapas do listy zakupów. Ten sam produkt w tej samej
 * lokalizacji zwiększa ilość istniejącej pozycji zamiast dublować ją.
 */
export const addShoppingItem = async (
  db: SQLiteDatabase,
  id_product: number,
  placement: Placement,
  ammount: number,
): Promise<void> => {
  const res = await db.runAsync(
    `UPDATE shopping_items SET ammount = ammount + ?
     WHERE id_product = ? AND placement = ?`,
    [ammount, id_product, placement],
  );
  if (res.changes > 0) return;
  await db.runAsync(
    `INSERT INTO shopping_items (id_product, placement, ammount, created_at)
     VALUES (?, ?, ?, ?)`,
    [id_product, placement, ammount, formatDateToSave(new Date(), true)],
  );
};

export const deleteShoppingItems = async (
  db: SQLiteDatabase,
  ids: number[],
): Promise<void> => {
  if (ids.length === 0) return;
  await db.runAsync(
    `DELETE FROM shopping_items WHERE id IN (${ids.map(() => "?").join(",")})`,
    ids,
  );
};
