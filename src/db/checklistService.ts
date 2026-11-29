import { SQLiteDatabase } from "expo-sqlite";
import {
  ChecklistTemplate,
  templateAmount,
} from "../constants/checklistTemplates";
import {
  Checklist,
  ChecklistItemWithStock,
  ChecklistWithProgress,
  DB_Checklist,
  DB_ChecklistProduct,
  Placement,
  ShoppingShortage,
} from "./dbTypes";
import { normalizeName } from "./productService";

/**
 * Stan pozycji checklisty: suma ważnych (termin >= dziś) zapasów produktu
 * z lokalizacji checklisty. Wymaga aliasów `c` (checklists) i `ci` (checklist_items).
 * `ci.placement` to rezerwa dla wierszy sprzed migracji v3.
 */
const CURRENT_STOCK_SQL = `COALESCE((
  SELECT SUM(r.ammount) FROM resources r
  WHERE r.id_product = ci.id_product
    AND r.placement = COALESCE(c.placement, ci.placement)
    AND r.expiration >= date('now', 'localtime')
), 0)`;

const DEFAULT_PLACEMENT: Placement = "WAREHOUSE";

const dbChecklistToChecklist = (c: DB_Checklist): Checklist => ({
  id: c.id,
  name: c.name,
  description: c.description ?? undefined,
  placement: c.placement ?? DEFAULT_PLACEMENT,
});

// --- OPERACJE NA CHECKLISTACH ---

/**
 * Checklisty z postępem: liczba pozycji i liczba pozycji, dla których stan
 * osiąga wymaganą ilość. Używane przez Pulpit i Checklisty.
 */
export const fetchChecklistsWithProgress = async (
  db: SQLiteDatabase,
): Promise<ChecklistWithProgress[]> => {
  const rows = await db.getAllAsync<
    DB_Checklist & { total_items: number; fulfilled_items: number }
  >(
    `SELECT c.id, c.name, c.description, c.placement,
      (SELECT COUNT(*) FROM checklist_items ci WHERE ci.id_checklist = c.id) AS total_items,
      (SELECT COUNT(*) FROM checklist_items ci
       WHERE ci.id_checklist = c.id AND ${CURRENT_STOCK_SQL} >= ci.ammount
      ) AS fulfilled_items
    FROM checklists c
    ORDER BY c.name ASC`,
  );
  return rows.map((r) => ({
    ...dbChecklistToChecklist(r),
    total_items: r.total_items,
    fulfilled_items: r.fulfilled_items,
  }));
};

/** Pojedyncza checklista (bez pozycji). */
export const fetchChecklist = async (
  db: SQLiteDatabase,
  id: number,
): Promise<Checklist | null> => {
  const row = await db.getFirstAsync<DB_Checklist>(
    `SELECT id, name, description, placement FROM checklists WHERE id = ?`,
    [id],
  );
  return row ? dbChecklistToChecklist(row) : null;
};

/** Pozycje checklisty z produktem i aktualnym stanem. */
export const fetchChecklistItemsWithStock = async (
  db: SQLiteDatabase,
  id_checklist: number,
): Promise<ChecklistItemWithStock[]> => {
  const rows = await db.getAllAsync<
    DB_ChecklistProduct & {
      product_name: string;
      size: number | null;
      unit: string | null;
      current_stock: number;
    }
  >(
    `SELECT ci.id, ci.id_checklist, ci.id_product, ci.placement, ci.ammount,
      p.name AS product_name, p.size, p.unit,
      ${CURRENT_STOCK_SQL} AS current_stock
    FROM checklist_items ci
    JOIN checklists c ON c.id = ci.id_checklist
    JOIN products p ON p.id = ci.id_product
    WHERE ci.id_checklist = ?
    ORDER BY p.name ASC`,
    [id_checklist],
  );
  return rows.map((r) => ({
    id: r.id,
    id_checklist: r.id_checklist,
    id_product: r.id_product,
    placement: r.placement,
    ammount: r.ammount,
    current_stock: r.current_stock,
    product: {
      id: r.id_product,
      name: r.product_name,
      size: r.size ?? undefined,
      unit: r.unit ?? undefined,
    },
  }));
};

/**
 * Braki ze wszystkich checklist (lista zakupów). Checklisty z tą samą
 * lokalizacją liczą ten sam stan, więc brak produktu w lokalizacji to
 * największy brak spośród nich (nie suma).
 */
export const fetchChecklistShortages = async (
  db: SQLiteDatabase,
): Promise<ShoppingShortage[]> => {
  const rows = await db.getAllAsync<{
    id_product: number;
    placement: Placement;
    checklist_name: string;
    missing: number;
    product_name: string;
    size: number | null;
    unit: string | null;
  }>(
    `SELECT * FROM (
      SELECT ci.id_product,
        COALESCE(c.placement, ci.placement) AS placement,
        c.name AS checklist_name,
        ci.ammount - ${CURRENT_STOCK_SQL} AS missing,
        p.name AS product_name, p.size, p.unit
      FROM checklist_items ci
      JOIN checklists c ON c.id = ci.id_checklist
      JOIN products p ON p.id = ci.id_product
    ) WHERE missing > 0`,
  );

  const byKey = new Map<string, ShoppingShortage>();
  for (const r of rows) {
    const key = `${r.id_product}:${r.placement}`;
    const found = byKey.get(key);
    if (found) {
      found.missing = Math.max(found.missing, r.missing);
      if (!found.checklists.includes(r.checklist_name)) {
        found.checklists.push(r.checklist_name);
      }
    } else {
      byKey.set(key, {
        product: {
          id: r.id_product,
          name: r.product_name,
          size: r.size ?? undefined,
          unit: r.unit ?? undefined,
        },
        placement: r.placement,
        missing: r.missing,
        checklists: [r.checklist_name],
      });
    }
  }
  return [...byKey.values()].sort((a, b) =>
    a.product.name.localeCompare(b.product.name, "pl"),
  );
};

/** Tworzy nową pustą checklistę. */
export const addChecklist = async (
  db: SQLiteDatabase,
  c: Omit<Checklist, "id">,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO checklists (name, description, placement) VALUES (?, ?, ?)`,
    [c.name, c.description ?? null, c.placement],
  );
  return result.lastInsertRowId;
};

/**
 * Edytuje checklistę. Pozycje dostają lokalizację listy, żeby kolumna
 * `checklist_items.placement` była z nią spójna.
 */
export const updateChecklist = async (
  db: SQLiteDatabase,
  c: Checklist,
): Promise<void> => {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE checklists SET name = ?, description = ?, placement = ? WHERE id = ?`,
      [c.name, c.description ?? null, c.placement, c.id],
    );
    await db.runAsync(
      `UPDATE checklist_items SET placement = ? WHERE id_checklist = ?`,
      [c.placement, c.id],
    );
  });
};

/** Usuwa checklistę oraz wszystkie jej pozycje. */
export const deleteChecklist = async (
  db: SQLiteDatabase,
  id: number,
): Promise<void> => {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM checklist_items WHERE id_checklist = ?`, [
      id,
    ]);
    await db.runAsync(`DELETE FROM checklists WHERE id = ?`, [id]);
  });
};

/** Tworzy kopię „{nazwa} (Kopia)” z tymi samymi pozycjami. Zwraca id kopii. */
export const duplicateChecklist = async (
  db: SQLiteDatabase,
  id: number,
): Promise<number> => {
  let newId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO checklists (name, description, placement)
       SELECT name || ' (Kopia)', description, placement FROM checklists WHERE id = ?`,
      [id],
    );
    newId = res.lastInsertRowId;
    await db.runAsync(
      `INSERT INTO checklist_items (id_checklist, id_product, placement, ammount)
       SELECT ?, id_product, placement, ammount FROM checklist_items WHERE id_checklist = ?`,
      [newId, id],
    );
  });
  return newId;
};

/**
 * Tworzy checklistę z szablonu z ilościami dla `people` osób. Produkty
 * dopasowuje po nazwie do słownika, brakujące dodaje. Zwraca id checklisty.
 */
export const createChecklistFromTemplate = async (
  db: SQLiteDatabase,
  template: ChecklistTemplate,
  people: number,
): Promise<number> => {
  let checklistId = 0;
  await db.withTransactionAsync(async () => {
    // Porównanie nazw w JS – SQLite LOWER() nie obsługuje polskich liter
    const products = await db.getAllAsync<{ id: number; name: string }>(
      `SELECT id, name FROM products`,
    );
    const idByName = new Map(
      products.map((p) => [normalizeName(p.name), p.id]),
    );

    const res = await db.runAsync(
      `INSERT INTO checklists (name, description, placement) VALUES (?, ?, ?)`,
      [template.name, template.description, template.placement],
    );
    checklistId = res.lastInsertRowId;

    for (const item of template.items) {
      const key = normalizeName(item.name);
      let productId = idByName.get(key);
      if (productId === undefined) {
        const p = await db.runAsync(
          `INSERT INTO products (name, size, unit) VALUES (?, ?, ?)`,
          [item.name, item.size ?? null, item.unit ?? null],
        );
        productId = p.lastInsertRowId;
        idByName.set(key, productId);
      }
      await db.runAsync(
        `INSERT INTO checklist_items (id_checklist, id_product, placement, ammount)
         VALUES (?, ?, ?, ?)`,
        [
          checklistId,
          productId,
          template.placement,
          templateAmount(item, people),
        ],
      );
    }
  });
  return checklistId;
};

// --- OPERACJE NA ELEMENTACH CHECKLISTY (checklist_items) ---

/** Dodaje produkt do checklisty. */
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

/** Edytuje pozycję checklisty (docelowa ilość, lokalizacja). */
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

/** Usuwa pozycję z checklisty. */
export const removeItemFromChecklist = async (
  db: SQLiteDatabase,
  id: number, // id rekordu z checklist_items
): Promise<void> => {
  await db.runAsync(`DELETE FROM checklist_items WHERE id = ?`, [id]);
};
