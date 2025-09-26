import * as SQLite from 'expo-sqlite';

export const DB_NAME = 'expense-tracker.db';
export const SCHEMA_VERSION = 1;

type Migration = {
  version: number;
  statements: string[];
};

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);`,
      `CREATE TABLE IF NOT EXISTS transactions (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          amount_minor INTEGER NOT NULL,
          currency TEXT NOT NULL,
          category TEXT NOT NULL,
          note TEXT,
          date_iso TEXT NOT NULL,
          nlp_confidence REAL,
          nlp_source TEXT,
          created_at TEXT NOT NULL
        );`,
      `CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date_iso);`,
      `CREATE INDEX IF NOT EXISTS idx_tx_cat ON transactions(category);`,
    ],
  },
];

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return databasePromise;
};

const getCurrentVersion = async (db: SQLite.SQLiteDatabase): Promise<number> => {
  await db.execAsync('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)');
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', ['schema_version']);
  if (!row || !row.value) {
    return 0;
  }
  const current = Number(row.value);
  return Number.isNaN(current) ? 0 : current;
};

const setCurrentVersion = async (db: SQLite.SQLiteDatabase, version: number): Promise<void> => {
  await db.runAsync(
    'INSERT INTO meta(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['schema_version', String(version)],
  );
};

export const runMigrations = async (): Promise<void> => {
  const db = await getDatabase();
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const currentVersion = await getCurrentVersion(db);

  for (const migration of MIGRATIONS) {
    if (migration.version > currentVersion) {
      await db.withTransactionAsync(async () => {
        for (const statement of migration.statements) {
          await db.execAsync(statement);
        }
        await setCurrentVersion(db, migration.version);
      });
    }
  }
};

export const initDatabase = async (): Promise<void> => {
  await runMigrations();
};

export type TxnRow = {
  id: string;
  type: 'expense' | 'borrow' | 'lend';
  amount_minor: number;
  currency: string;
  category: string;
  note: string | null;
  date_iso: string;
  nlp_confidence: number | null;
  nlp_source: string | null;
  created_at: string;
};
