import { SQLiteDatabase } from "expo-sqlite";

export async function initializeDatabase(db: SQLiteDatabase) {
  // Włączamy wsparcie dla kluczy obcych (relacji między tabelami)
  await db.execAsync(`PRAGMA foreign_keys = ON;`);
  await db.execAsync(`PRAGMA journal_mode = WAL;`);

  // 1. Słownik produktów
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL
    );
  `);

  // 2. Fizyczne zapasy (połączone z produktami)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      expiry_date TEXT,
      custom_reminder_date TEXT,
      custom_reminder_text TEXT,
      notification_id TEXT, -- ID systemowego powiadomienia, by móc je usunąć
      FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
    );
  `);

  // 3. Checklisty
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS checklists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );
  `);

  // 4. Elementy na checklistach
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS checklist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checklist_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      target_quantity INTEGER NOT NULL,
      FOREIGN KEY (checklist_id) REFERENCES checklists (id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
    );
  `);

  // Seedowanie danych (tylko do testów)
  const firstProduct = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM products",
  );
  if (firstProduct && firstProduct.count === 0) {
    // Dodajemy słownik
    await db.execAsync(`
      INSERT INTO products (name, category) VALUES 
      ('Fasola w puszce', 'Żywność'),
      ('Woda 5L', 'Woda'),
      ('Paracetamol', 'Leki'),
      ('Powerbank', 'Sprzęt');
    `);

    // Dodajemy fizyczne zapasy z powiązaniem do ID produktów
    await db.execAsync(`
      INSERT INTO inventory (product_id, quantity, expiry_date, custom_reminder_date, custom_reminder_text) VALUES 
      (1, 10, '2028-05-12', NULL, NULL),
      (2, 4, '2025-08-01', NULL, NULL),
      (4, 1, NULL, '2024-06-01', 'Naładuj baterię do pełna');
    `);
    console.log("Struktura bazy przebudowana i zasilana danymi!");
  }
}

// Typy
export interface Product {
  id: number;
  name: string;
  category: string;
}
export interface InventoryItem {
  id: number;
  product_id: number;
  quantity: number;
  expiry_date: string | null;
  custom_reminder_date: string | null;
  custom_reminder_text: string | null;
  // Pola wyciągane JOINem z tabeli products:
  name?: string;
  category?: string;
}
