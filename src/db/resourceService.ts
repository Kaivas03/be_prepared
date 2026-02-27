import { SQLiteDatabase } from "expo-sqlite";
import {
  cancelResourceNotifications,
  scheduleResourceNotifications,
} from "../services/notificationService";
import { DB_Product, DB_Resource, Placement, Resource } from "./dbTypes";
import { dbResToRes } from "./dbUtils";

export const fetchResources = async (
  db: SQLiteDatabase,
  onFetch: (r: Resource[]) => void,
  placement: Placement,
) => {
  const result = await db.getAllAsync<DB_Resource & DB_Product>(
    `SELECT r.id AS resource_id, 
        r.id_product, 
        r.placement, 
        r.ammount, 
        r.expiration, 
        r.remind, 
        r.remind_text, 
        r.comment,
        p.id AS product_id, 
        p.name, 
        p.size, 
        p.unit  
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
  r: Omit<Resource, "id">,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO resources (id_product, placement, ammount, expiration, remind, remind_text, comment) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      r.product.id,
      r.placement,
      r.ammount,
      r.expiration,
      r.remind ?? null,
      r.remind_text ?? null,
      r.comment ?? null,
    ],
  );
  const newId = result.lastInsertRowId;

  // Planowanie powiadomień po udanym zapisie
  try {
    await scheduleResourceNotifications(newId, r);
  } catch (e) {
    console.error("Nie udało się zaplanować powiadomienia:", e);
  }

  return newId;
};

// DODANE: Edycja zasobu
export const updateResource = async (
  db: SQLiteDatabase,
  r: Resource,
): Promise<boolean> => {
  const res = await db.runAsync(
    `UPDATE resources 
     SET id_product = ?, placement = ?, ammount = ?, expiration = ?, remind = ?, remind_text = ?, comment = ? 
     WHERE id = ?`,
    [
      r.product.id,
      r.placement,
      r.ammount,
      r.expiration,
      r.remind ?? null,
      r.remind_text ?? null,
      r.comment ?? null,
      r.id,
    ],
  );

  if (res.changes > 0) {
    try {
      await cancelResourceNotifications(r.id);
      await scheduleResourceNotifications(r.id, r);
    } catch (e) {
      console.error("Błąd powiadomień:", e);
    }
    return true;
  }

  return false;
};

// DODANE: Usuwanie zasobu
export const deleteResource = async (
  db: SQLiteDatabase,
  id: number,
): Promise<boolean> => {
  // Najpierw usuwamy powiadomienia zaplanowane w systemie telefonu
  try {
    await cancelResourceNotifications(id);
  } catch (e) {
    console.error("Błąd podczas usuwania powiadomień:", e);
  }

  const result = await db.runAsync(`DELETE FROM resources WHERE id = ?`, [id]);
  return result.changes > 0;
};
