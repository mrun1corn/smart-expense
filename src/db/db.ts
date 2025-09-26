import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
export function getDb() {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync('expense.db');
  return dbPromise;
}

export async function initDb() {
  const db = await getDb();
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);

    CREATE TABLE IF NOT EXISTS transactions(
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      amount_minor INTEGER NOT NULL,
      currency TEXT NOT NULL,
      category TEXT NOT NULL,
      note TEXT,
      date_iso TEXT NOT NULL,
      nlp_confidence REAL,
      nlp_source TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date_iso);
    CREATE INDEX IF NOT EXISTS idx_tx_cat  ON transactions(category);
  `);
}
