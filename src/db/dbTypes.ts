// Typy użytkowe
export type Product = {
  id: number;
  name: string;
  size?: number;
  unit?: string;
};

export type ProductWithUsage = Product & { resource_count: number };

export const placementMap = {
  WAREHOUSE: "Zapasy",
  MEDKIT: "Apteczka",
  BACKPACK: "Plecak Ewakuacyjny",
} as const;

export type Placement = keyof typeof placementMap;

export const placement = Object.entries(placementMap).map(([id, name]) => ({
  id,
  name,
}));

/**
 * Umowna data ważności zapasu bez terminu (latarka, dokumenty) – kolumna
 * `expiration` jest `NOT NULL`. Sortuje się na końcu, nie trafia do statystyk
 * ważności ani powiadomień.
 */
export const NO_EXPIRATION = "9999-12-31";

export type Resource = {
  id: number;
  product: Product;
  placement: Placement;
  ammount: number;
  expiration: string;
  /** Ile dni przed terminem ważności przypomnieć (brak = bez przypomnienia). */
  exp_remind_days?: number;
  /** Planowana data zużycia `YYYY-MM-DD`. */
  use_by?: string;
  /** Przypomnienie o planowanym zużyciu `YYYY-MM-DDTHH:mm`. */
  remind?: string;
  remind_text?: string;
  comment?: string;
};

/** Zapas z ustawioną datą zużycia (Pulpit). */
export type PlannedResource = Resource & { use_by: string };

export type ChecklistProduct = {
  id: number;
  id_checklist: number;
  id_product: number;
  placement: Placement;
  ammount: number;
};

export type Checklist = {
  id: number;
  name: string;
  description?: string;
  /** Lokalizacja, z której liczony jest stan pozycji (np. Plecak). */
  placement: Placement;
};

export type InventoryStats = {
  expired: number;
  expiringSoon: number;
  byPlacement: Record<Placement, number>;
};

export type ChecklistWithProgress = Checklist & {
  total_items: number;
  fulfilled_items: number;
};

/** Pozycja checklisty z produktem i aktualnym stanem (ważne zapasy z lokalizacji listy). */
export type ChecklistItemWithStock = ChecklistProduct & {
  product: Product;
  current_stock: number;
};

/** Brak z checklist: produkt, którego ważnych zapasów w lokalizacji jest za mało. */
export type ShoppingShortage = {
  product: Product;
  placement: Placement;
  /** Brakująca ilość – największy brak spośród checklist z tą lokalizacją. */
  missing: number;
  /** Nazwy checklist, na których brakuje produktu. */
  checklists: string[];
};

/** Zużyty zapas do odkupienia (tabela `shopping_items`). */
export type ShoppingItem = {
  id: number;
  product: Product;
  placement: Placement;
  ammount: number;
};

// Typy bazy danych
export type DB_Product = {
  id: number;
  name: string;
  size: number | null;
  unit: string | null;
};

export type DB_Resource = {
  id: number;
  id_product: number;
  placement: Placement;
  ammount: number;
  expiration: string;
  exp_remind_days: number | null;
  use_by: string | null;
  remind: string | null;
  remind_text: string | null;
  comment: string | null;
};

export type DB_ChecklistProduct = {
  id: number;
  id_checklist: number;
  id_product: number;
  placement: Placement;
  ammount: number;
};

export type DB_Checklist = {
  id: number;
  name: string;
  description: string | null;
  placement: Placement | null;
};

export type DB_ShoppingItem = {
  id: number;
  id_product: number;
  placement: Placement;
  ammount: number;
  created_at: string;
};
