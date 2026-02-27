import { DB_Product, DB_Resource, Product, Resource } from "./dbTypes";

export const dbProdToProd = (dbProduct: DB_Product): Product => ({
  ...dbProduct,
  size: dbProduct.size ?? undefined,
  unit: dbProduct.unit ?? undefined,
});

export const dbResToRes = (dbResource: DB_Resource & DB_Product): Resource => ({
  ...dbResource,
  product: dbProdToProd(dbResource),
  remind: dbResource.remind ?? undefined,
  comment: dbResource.comment ?? undefined,
});
