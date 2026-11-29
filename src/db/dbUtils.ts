import { DB_Product, DB_Resource, Product, Resource } from "./dbTypes";

export const dbProdToProd = (dbProduct: DB_Product): Product => ({
  ...dbProduct,
  size: dbProduct.size ?? undefined,
  unit: dbProduct.unit ?? undefined,
});

/**
 * Wiersz zapytania `resources JOIN products` (kolumny `RESOURCE_COLUMNS`
 * w `resourceService.ts`) – id zapasu i produktu mają aliasy, bo obie tabele
 * mają kolumnę `id`.
 */
export type DB_ResourceRow = Omit<DB_Resource, "id"> &
  Omit<DB_Product, "id"> & { resource_id: number; product_id: number };

export const dbResToRes = (row: DB_ResourceRow): Resource => ({
  id: row.resource_id,
  placement: row.placement,
  ammount: row.ammount,
  expiration: row.expiration,
  exp_remind_days: row.exp_remind_days ?? undefined,
  use_by: row.use_by ?? undefined,
  remind: row.remind ?? undefined,
  remind_text: row.remind_text ?? undefined,
  comment: row.comment ?? undefined,
  product: {
    id: row.product_id,
    name: row.name,
    size: row.size ?? undefined,
    unit: row.unit ?? undefined,
  },
});
