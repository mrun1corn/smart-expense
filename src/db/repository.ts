import { getDb, initDb } from './db';

export type TxnInput = {
  id?: string;
  type: 'expense' | 'borrow' | 'lend';
  amount_minor: number;
  currency?: 'BDT';
  category: string;
  note?: string | null;
  date_iso: string;
  nlp_confidence?: number | null;
  nlp_source?: string | null;
};

export type MonthlySlice = {
  category: string;
  total_minor: number;
};

export type TxnRecord = {
  id: string;
  type: 'expense' | 'borrow' | 'lend';
  amount_minor: number;
  currency: 'BDT';
  category: string;
  note: string | null;
  date_iso: string;
  nlp_confidence: number | null;
  nlp_source: string | null;
  created_at: string;
};

export type TxnUpdate = {
  type: 'expense' | 'borrow' | 'lend';
  amount_minor: number;
  category: string;
  note?: string | null;
  date_iso: string;
  nlp_confidence?: number | null;
  nlp_source?: string | null;
};

const rid = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const nowIso = () => new Date().toISOString();
export const todayIsoLocal = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

export async function addTxn(input: TxnInput) {
  await initDb();
  const db = await getDb();
  const id = input.id ?? rid();
  await db.runAsync(
    `INSERT INTO transactions
      (id,type,amount_minor,currency,category,note,date_iso,nlp_confidence,nlp_source,created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [
      id,
      input.type,
      input.amount_minor,
      input.currency ?? 'BDT',
      input.category,
      input.note ?? null,
      input.date_iso,
      input.nlp_confidence ?? null,
      input.nlp_source ?? null,
      nowIso(),
    ],
  );
  return id;
}

export async function getById(id: string): Promise<TxnRecord | null> {
  await initDb();
  const db = await getDb();
  const row = await db.getFirstAsync<TxnRecord>(
    `SELECT * FROM transactions
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return row ?? null;
}

export async function updateTxn(id: string, patch: TxnUpdate) {
  await initDb();
  const db = await getDb();
  await db.runAsync(
    `UPDATE transactions
     SET type = ?,
         amount_minor = ?,
         category = ?,
         note = ?,
         date_iso = ?,
         nlp_confidence = ?,
         nlp_source = ?
     WHERE id = ?`,
    [
      patch.type,
      patch.amount_minor,
      patch.category,
      patch.note ?? null,
      patch.date_iso,
      patch.nlp_confidence ?? null,
      patch.nlp_source ?? null,
      id,
    ],
  );
}

export async function listRecent(limit = 5): Promise<TxnRecord[]> {
  await initDb();
  const db = await getDb();
  return db.getAllAsync<TxnRecord>(
    `SELECT * FROM transactions
     ORDER BY date_iso DESC, created_at DESC
     LIMIT ?`,
    [limit],
  );
}

export async function sumOnDate(dateIso: string) {
  await initDb();
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount_minor), 0) AS total
     FROM transactions
     WHERE date_iso = ?`,
    [dateIso],
  );
  return Number(row?.total ?? 0);
}

export async function deleteById(id: string) {
  await initDb();
  const db = await getDb();
  await db.runAsync(`DELETE FROM transactions WHERE id = ?`, [id]);
}

export async function getMonthlyBreakdown(isoMonth: string): Promise<MonthlySlice[]> {
  await initDb();
  const db = await getDb();
  const start = new Date(`${isoMonth}-01`);
  if (Number.isNaN(start.getTime())) {
    return [];
  }
  const year = start.getFullYear();
  const month = start.getMonth();
  const end = new Date(year, month + 1, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const startIso = `${year}-${pad(month + 1)}-01`;
  const endIso = `${year}-${pad(month + 1)}-${pad(end.getDate())}`;

  return db.getAllAsync<MonthlySlice>(
    `SELECT category, COALESCE(SUM(amount_minor), 0) AS total_minor
     FROM transactions
     WHERE date_iso BETWEEN ? AND ?
     GROUP BY category
     ORDER BY total_minor DESC`,
    [startIso, endIso],
  );
}
