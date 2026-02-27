import { SQLiteDatabase } from "expo-sqlite";
import { DB_Product, DB_Resource, Placement, Resource } from "./dbTypes";
import { dbResToRes } from "./dbUtils";

export const fetchResources = async (
  db: SQLiteDatabase,
  onFetch: (r: Resource[]) => void,
  placement: Placement,
) => {
  const result = await db.getAllAsync<DB_Resource & DB_Product>(
    `SELECT r.*, p.* 
    FROM resources r 
    JOIN products p ON r.id_product = p.id 
    WHERE r.placement = ?
    ORDER BY p.name ASC`,
    [placement],
  );
  if (result && result.length > 0) {
    onFetch(result.map((p) => dbResToRes(p)));
  } else {
    onFetch([]);
  }
};

// DODANE: Dodawanie zasobu
export const addResource = async (
  db: SQLiteDatabase,
  id_product: number,
  placement: Placement,
  ammount: number,
  expiration: string,
  remind?: string,
  comment?: string,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO resources (id_product, placement, ammount, expiration, remind, comment) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id_product,
      placement,
      ammount,
      expiration,
      remind ?? null,
      comment ?? null,
    ],
  );
  return result.lastInsertRowId;
};

// DODANE: Edycja zasobu
export const updateResource = async (
  db: SQLiteDatabase,
  id: number, // ID samego zasobu z tabeli resources
  id_product: number,
  placement: Placement,
  ammount: number,
  expiration: string,
  remind?: string,
  comment?: string,
): Promise<void> => {
  await db.runAsync(
    `UPDATE resources 
     SET id_product = ?, placement = ?, ammount = ?, expiration = ?, remind = ?, comment = ? 
     WHERE id = ?`,
    [
      id_product,
      placement,
      ammount,
      expiration,
      remind ?? null,
      comment ?? null,
      id,
    ],
  );
};

// DODANE: Usuwanie zasobu
export const deleteResource = async (
  db: SQLiteDatabase,
  id: number,
): Promise<void> => {
  await db.runAsync(`DELETE FROM resources WHERE id = ?`, [id]);
};
