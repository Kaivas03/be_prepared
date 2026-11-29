import { SQLiteDatabase } from "expo-sqlite";

export async function initializeDatabase(db: SQLiteDatabase) {
  // Włączamy wsparcie dla kluczy obcych (relacji między tabelami)
  await db.execAsync(`PRAGMA foreign_keys = ON;`);
  await db.execAsync(`PRAGMA journal_mode = WAL;`);

  const result = await db.getFirstAsync<{ user_version: number }>(
    `PRAGMA user_version;`,
  );
  let currentVersion = result?.user_version ?? 0;

  if (currentVersion < 1) {
    // 1. Słownik produktów
    await db.execAsync(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      size REAL,
      unit TEXT 
    );
  `);

    // 2. Fizyczne zapasy (połączone z produktami)
    await db.execAsync(`
    CREATE TABLE IF NOT EXISTS resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_product INTEGER NOT NULL,
      placement TEXT NOT NULL,
      ammount INTEGER NOT NULL,
      expiration TEXT NOT NULL,
      remind TEXT,
      comment TEXT,  
      FOREIGN KEY (id_product) REFERENCES products (id)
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
      id_checklist INTEGER NOT NULL,
      id_product INTEGER NOT NULL,
      placement TEXT NOT NULL,
      ammount INTEGER NOT NULL,
      FOREIGN KEY (id_checklist) REFERENCES checklists (id),
      FOREIGN KEY (id_product) REFERENCES products (id) 
    );
  `);

    await db.execAsync(`PRAGMA user_version = 1;`);
    currentVersion = 1;
  }

  if (currentVersion < 2) {
    await db.execAsync(`ALTER TABLE resources ADD COLUMN remind_text TEXT;`);
    await db.execAsync(`PRAGMA user_version = 2;`);
    currentVersion = 2;
  }

  if (currentVersion < 3) {
    // Checklisty: opis + własna lokalizacja (stan liczony z zapasów tej lokalizacji).
    // Istniejące listy dostają najczęstszą lokalizację swoich pozycji (albo WAREHOUSE).
    await db.withTransactionAsync(async () => {
      await db.execAsync(`ALTER TABLE checklists ADD COLUMN description TEXT;`);
      await db.execAsync(`ALTER TABLE checklists ADD COLUMN placement TEXT;`);
      await db.execAsync(`
        UPDATE checklists SET placement = COALESCE(
          (SELECT ci.placement FROM checklist_items ci
           WHERE ci.id_checklist = checklists.id
           GROUP BY ci.placement
           ORDER BY COUNT(*) DESC
           LIMIT 1),
          'WAREHOUSE'
        );
      `);
      await db.execAsync(`PRAGMA user_version = 3;`);
    });
    currentVersion = 3;
  }

  if (currentVersion < 4) {
    // Zapasy: wyprzedzenie przypomnienia o ważności (NULL = bez przypomnienia)
    // i planowana data zużycia. Istniejące zapasy zachowują dotychczasowe
    // zachowanie – przypomnienie dzień przed terminem. Istniejące `remind` /
    // `remind_text` oznaczają odtąd przypomnienie o planowanym zużyciu.
    await db.withTransactionAsync(async () => {
      await db.execAsync(
        `ALTER TABLE resources ADD COLUMN exp_remind_days INTEGER;`,
      );
      await db.execAsync(`UPDATE resources SET exp_remind_days = 1;`);
      await db.execAsync(`ALTER TABLE resources ADD COLUMN use_by TEXT;`);
      await db.execAsync(`PRAGMA user_version = 4;`);
    });
    currentVersion = 4;
  }

  if (currentVersion < 5) {
    // Lista zakupów: zużyte zapasy do odkupienia (braki z checklist są
    // wyliczane na bieżąco, nie zapisywane). Nowa tabela – zmiana addytywna.
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS shopping_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          id_product INTEGER NOT NULL,
          placement TEXT NOT NULL,
          ammount INTEGER NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (id_product) REFERENCES products (id)
        );
      `);
      await db.execAsync(`PRAGMA user_version = 5;`);
    });
    currentVersion = 5;
  }
}
