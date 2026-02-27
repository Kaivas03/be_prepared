import { DB_Product, Product, Resource } from "./dbTypes";

export const dbProdToProd = (dbProduct: DB_Product): Product => ({
  ...dbProduct,
  size: dbProduct.size ?? undefined,
  unit: dbProduct.unit ?? undefined,
});

export const dbResToRes = (dbResource: any): Resource => ({
  id: dbResource.resource_id, // Tu musi być ID z tabeli resources!
  placement: dbResource.placement,
  ammount: dbResource.ammount,
  expiration: dbResource.expiration,
  remind: dbResource.remind,
  remind_text: dbResource.remind_text,
  comment: dbResource.comment,
  product: {
    id: dbResource.product_id, // ID słownikowe
    name: dbResource.name,
    size: dbResource.size,
    unit: dbResource.unit,
  },
});
