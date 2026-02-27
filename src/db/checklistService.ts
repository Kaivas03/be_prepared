import { SQLiteDatabase } from "expo-sqlite";
import {
  Checklist,
  DB_Checklist,
  DB_ChecklistProduct,
  Placement,
} from "./dbTypes";

// --- OPERACJE NA CHECKLISTACH ---

/**
 * Pobiera wszystkie dostępne checklisty (bez produktów)
 */
export const fetchChecklists = async (
  db: SQLiteDatabase,
  onFetch: (c: DB_Checklist[]) => void,
) => {
  const result = await db.getAllAsync<DB_Checklist>(
    `SELECT * FROM checklists ORDER BY name ASC`,
  );
  onFetch(result || []);
};

/**
 * Pobiera konkretną checklistę wraz ze wszystkimi przypisanymi do niej produktami
 */
export const fetchChecklistDetails = async (
  db: SQLiteDatabase,
  id_checklist: number,
): Promise<Checklist | null> => {
  const checklist = await db.getFirstAsync<DB_Checklist>(
    `SELECT * FROM checklists WHERE id = ?`,
    [id_checklist],
  );

  if (!checklist) return null;

  const items = await db.getAllAsync<DB_ChecklistProduct & { name: string }>(
    `SELECT ci.*, p.name 
     FROM checklist_items ci
     JOIN products p ON ci.id_product = p.id
     WHERE ci.id_checklist = ?`,
    [id_checklist],
  );

  return {
    ...checklist,
    products: items.map((item) => ({
      id: item.id,
      id_checklist: item.id_checklist,
      id_product: item.id_product,
      placement: item.placement,
      ammount: item.ammount,
      name: item.name, // Dodatkowe pole pomocnicze do UI
    })),
  } as any;
};

/**
 * Tworzy nową pustą checklistę
 */
export const addChecklist = async (
  db: SQLiteDatabase,
  name: string,
): Promise<number> => {
  const result = await db.runAsync(`INSERT INTO checklists (name) VALUES (?)`, [
    name,
  ]);
  return result.lastInsertRowId;
};

/**
 * Edytuje nazwę checklisty
 */
export const updateChecklist = async (
  db: SQLiteDatabase,
  id: number,
  name: string,
): Promise<void> => {
  await db.runAsync(`UPDATE checklists SET name = ? WHERE id = ?`, [name, id]);
};

/**
 * Usuwa checklistę oraz wszystkie powiązane z nią produkty
 */
export const deleteChecklist = async (
  db: SQLiteDatabase,
  id: number,
): Promise<void> => {
  // 1. Najpierw usuwamy wszystkie produkty przypisane do tej listy
  await db.runAsync(`DELETE FROM checklist_items WHERE id_checklist = ?`, [id]);

  // 2. Potem usuwamy samą listę
  await db.runAsync(`DELETE FROM checklists WHERE id = ?`, [id]);
};

// --- OPERACJE NA ELEMENTACH CHECKLISTY (checklist_items) ---

/**
 * Dodaje produkt do konkretnej checklisty
 */
export const addItemToChecklist = async (
  db: SQLiteDatabase,
  id_checklist: number,
  id_product: number,
  placement: Placement,
  ammount: number,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO checklist_items (id_checklist, id_product, placement, ammount) 
     VALUES (?, ?, ?, ?)`,
    [id_checklist, id_product, placement, ammount],
  );
  return result.lastInsertRowId;
};

/**
 * Edytuje parametry produktu na liście (np. zmianę docelowej ilości lub miejsca)
 */
export const updateItemInChecklist = async (
  db: SQLiteDatabase,
  id: number, // id rekordu z checklist_items
  placement: Placement,
  ammount: number,
): Promise<void> => {
  await db.runAsync(
    `UPDATE checklist_items SET placement = ?, ammount = ? WHERE id = ?`,
    [placement, ammount, id],
  );
};

/**
 * Usuwa powiązanie produktu z checklistą
 */
export const removeItemFromChecklist = async (
  db: SQLiteDatabase,
  id: number, // id rekordu z checklist_items
): Promise<void> => {
  await db.runAsync(`DELETE FROM checklist_items WHERE id = ?`, [id]);
};
