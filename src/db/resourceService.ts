import { SQLiteDatabase } from "expo-sqlite";
import { syncScheduledNotifications } from "../services/notificationService";
import {
  InventoryStats,
  Placement,
  placementMap,
  PlannedResource,
  Resource,
} from "./dbTypes";
import { DB_ResourceRow, dbResToRes } from "./dbUtils";

const RESOURCE_COLUMNS = `r.id AS resource_id,
        r.id_product,
        r.placement,
        r.ammount,
        r.expiration,
        r.exp_remind_days,
        r.use_by,
        r.remind,
        r.remind_text,
        r.comment,
        p.id AS product_id,
        p.name,
        p.size,
        p.unit`;

export const fetchResources = async (
  db: SQLiteDatabase,
  onFetch: (r: Resource[]) => void,
  placement: Placement,
) => {
  const result = await db.getAllAsync<DB_ResourceRow>(
    `SELECT ${RESOURCE_COLUMNS}
    FROM resources r
    JOIN products p ON r.id_product = p.id
    WHERE r.placement = ?
    ORDER BY r.expiration ASC, p.name ASC`,
    [placement],
  );
  if (result && result.length > 0) {
    onFetch(result.map((p) => dbResToRes(p)));
  } else {
    onFetch([]);
  }
};

/** Wszystkie zapasy (planowanie powiadomień i podsumowań). */
export const fetchAllResources = async (
  db: SQLiteDatabase,
): Promise<Resource[]> => {
  const result = await db.getAllAsync<DB_ResourceRow>(
    `SELECT ${RESOURCE_COLUMNS}
    FROM resources r
    JOIN products p ON r.id_product = p.id`,
  );
  return result.map((r) => dbResToRes(r));
};

// Synchronizacje wykonujemy po kolei; prośby zgłoszone, zanim oczekująca
// synchronizacja wystartuje, dołączają do niej (i tak odczyta aktualne dane;
// prośba z `force` wymusza pełne przeplanowanie całej oczekującej).
let syncChain: Promise<void> = Promise.resolve();
let queued: { force: boolean } | null = null;

/**
 * Przeplanowuje powiadomienia (`exp_`, `rem_`, `digest_`) wg aktualnych
 * zapasów. Wywoływać po każdej zmianie zapasów, przy starcie aplikacji i po
 * zmianie częstotliwości podsumowań. `force` – wszystko od nowa (patrz
 * `syncScheduledNotifications`). Nie rzuca wyjątków.
 */
export const refreshNotifications = (
  db: SQLiteDatabase,
  force = false,
): Promise<void> => {
  if (queued) {
    queued.force ||= force;
    return syncChain;
  }
  const job = { force };
  queued = job;
  syncChain = syncChain.then(async () => {
    queued = null;
    try {
      await syncScheduledNotifications(await fetchAllResources(db), job.force);
    } catch (e) {
      console.error("Nie udało się zaplanować powiadomień:", e);
    }
  });
  return syncChain;
};

/**
 * Zapasy, których termin ważności mija w ciągu `days` dni (łącznie z
 * przeterminowanymi), od najkrótszego terminu.
 */
export const fetchExpiringResources = async (
  db: SQLiteDatabase,
  days: number,
  limit?: number,
): Promise<Resource[]> => {
  const result = await db.getAllAsync<DB_ResourceRow>(
    `SELECT ${RESOURCE_COLUMNS}
    FROM resources r
    JOIN products p ON r.id_product = p.id
    WHERE r.expiration <= date('now', 'localtime', '+' || ? || ' days')
    ORDER BY r.expiration ASC, p.name ASC
    ${limit ? "LIMIT ?" : ""}`,
    limit ? [days, limit] : [days],
  );
  return result.map((r) => dbResToRes(r));
};

/** Zapasy z ustawioną datą zużycia, od najbliższej (łącznie z minionymi). */
export const fetchPlannedResources = async (
  db: SQLiteDatabase,
  limit: number,
): Promise<PlannedResource[]> => {
  const result = await db.getAllAsync<DB_ResourceRow>(
    `SELECT ${RESOURCE_COLUMNS}
    FROM resources r
    JOIN products p ON r.id_product = p.id
    WHERE r.use_by IS NOT NULL
    ORDER BY r.use_by ASC, p.name ASC
    LIMIT ?`,
    [limit],
  );
  return result.map((r) => dbResToRes(r) as PlannedResource);
};

/** Liczba zapasów w każdej lokalizacji (kafelki Pulpitu, zakładki Zapasów). */
export const fetchPlacementCounts = async (
  db: SQLiteDatabase,
): Promise<Record<Placement, number>> => {
  const rows = await db.getAllAsync<{ placement: Placement; count: number }>(
    `SELECT placement, COUNT(*) AS count FROM resources GROUP BY placement`,
  );
  const byPlacement = Object.fromEntries(
    Object.keys(placementMap).map((k) => [k, 0]),
  ) as Record<Placement, number>;
  rows.forEach((r) => {
    if (r.placement in byPlacement) byPlacement[r.placement] = r.count;
  });
  return byPlacement;
};

/**
 * Statystyki do Pulpitu: liczba zapasów po terminie, z terminem w ciągu
 * `soonDays` dni oraz liczba zapasów w każdej lokalizacji.
 */
export const fetchInventoryStats = async (
  db: SQLiteDatabase,
  soonDays = 30,
): Promise<InventoryStats> => {
  const counts = await db.getFirstAsync<{
    expired: number | null;
    expiringSoon: number | null;
  }>(
    `SELECT
      SUM(CASE WHEN expiration < date('now', 'localtime') THEN 1 ELSE 0 END) AS expired,
      SUM(CASE WHEN expiration >= date('now', 'localtime')
                AND expiration <= date('now', 'localtime', '+' || ? || ' days')
          THEN 1 ELSE 0 END) AS expiringSoon
    FROM resources`,
    [soonDays],
  );

  const byPlacement = await fetchPlacementCounts(db);

  return {
    expired: counts?.expired ?? 0,
    expiringSoon: counts?.expiringSoon ?? 0,
    byPlacement,
  };
};

export const addResource = async (
  db: SQLiteDatabase,
  r: Omit<Resource, "id">,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO resources (id_product, placement, ammount, expiration, exp_remind_days, use_by, remind, remind_text, comment)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      r.product.id,
      r.placement,
      r.ammount,
      r.expiration,
      r.exp_remind_days ?? null,
      r.use_by ?? null,
      r.remind ?? null,
      r.remind_text ?? null,
      r.comment ?? null,
    ],
  );
  // Powiadomienia w tle – nie wstrzymują zamknięcia formularza
  refreshNotifications(db);

  return result.lastInsertRowId;
};

/** Edycja zapasu – powiadomienia planowane od nowa (daty mogły się zmienić). */
export const updateResource = async (
  db: SQLiteDatabase,
  r: Resource,
): Promise<boolean> => {
  const res = await db.runAsync(
    `UPDATE resources 
     SET id_product = ?, placement = ?, ammount = ?, expiration = ?, exp_remind_days = ?, use_by = ?, remind = ?, remind_text = ?, comment = ?
     WHERE id = ?`,
    [
      r.product.id,
      r.placement,
      r.ammount,
      r.expiration,
      r.exp_remind_days ?? null,
      r.use_by ?? null,
      r.remind ?? null,
      r.remind_text ?? null,
      r.comment ?? null,
      r.id,
    ],
  );

  if (res.changes > 0) refreshNotifications(db);
  return res.changes > 0;
};

/**
 * Zmiana samej ilości (szybka akcja „Zużyj 1” na karcie). Daty się nie
 * zmieniają, więc powiadomień nie trzeba planować od nowa.
 */
export const updateResourceAmount = async (
  db: SQLiteDatabase,
  id: number,
  ammount: number,
): Promise<boolean> => {
  const res = await db.runAsync(
    `UPDATE resources SET ammount = ? WHERE id = ?`,
    [ammount, id],
  );
  return res.changes > 0;
};

export const deleteResource = async (
  db: SQLiteDatabase,
  id: number,
): Promise<boolean> => {
  const result = await db.runAsync(`DELETE FROM resources WHERE id = ?`, [id]);
  // Synchronizacja anuluje powiadomienia usuniętego zapasu i odświeża podsumowania
  if (result.changes > 0) refreshNotifications(db);
  return result.changes > 0;
};
