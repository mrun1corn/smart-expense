import { create } from 'zustand';
import * as repo from '../db/repository';
import { todayIsoLocal } from '../db/repository';
import type { TxnRecord } from '../db/repository';

type State = {
  recent: TxnRecord[];
  todayTotalMinor: number;
  lastInsertedId: string | null;
  lastDeletedTxn: TxnRecord | null;
  loading: boolean;
  error?: string;
};

type Actions = {
  loadDashboard: () => Promise<void>;
  addFromManual: (p: {
    type: 'expense' | 'borrow' | 'lend';
    amount: number;
    category: string;
    date_iso?: string;
    note?: string | null;
  }) => Promise<string>;
  addFromParsed: (p: {
    type: 'expense' | 'borrow' | 'lend';
    amount_minor: number;
    category: string;
    date_iso: string;
    note?: string | null;
    nlp_confidence?: number | null;
    nlp_source?: string | null;
  }) => Promise<string>;
  updateFromManual: (p: {
    id: string;
    type: 'expense' | 'borrow' | 'lend';
    amount: number;
    category: string;
    date_iso: string;
    note?: string | null;
  }) => Promise<void>;
  deleteAndRefresh: (id: string) => Promise<void>;
  restoreLastDeleted: () => Promise<void>;
  clearLastDeleted: () => void;
  undoLast: () => Promise<void>;
};

export const useTxStore = create<State & Actions>((set, get) => ({
  recent: [],
  todayTotalMinor: 0,
  lastInsertedId: null,
  lastDeletedTxn: null,
  loading: false,

  loadDashboard: async () => {
    set({ loading: true });
    const iso = todayIsoLocal();
    const [total, recent] = await Promise.all([
      repo.sumOnDate(iso),
      repo.listRecent(5),
    ]);
    set({ todayTotalMinor: total, recent, loading: false });
  },

  addFromManual: async ({ type, amount, category, date_iso, note }) => {
    const id = await repo.addTxn({
      type,
      amount_minor: Math.round(Number(amount) * 100),
      currency: 'BDT',
      category,
      date_iso: date_iso ?? todayIsoLocal(),
      note: note ?? null,
      nlp_confidence: null,
      nlp_source: null,
    });
    set({ lastInsertedId: id });
    await get().loadDashboard();
    return id;
  },

  addFromParsed: async ({ type, amount_minor, category, date_iso, note, nlp_confidence, nlp_source }) => {
    const id = await repo.addTxn({
      type,
      amount_minor,
      currency: 'BDT',
      category,
      date_iso,
      note: note ?? null,
      nlp_confidence: nlp_confidence ?? null,
      nlp_source: nlp_source ?? null,
    });
    set({ lastInsertedId: id });
    await get().loadDashboard();
    return id;
  },

  updateFromManual: async ({ id, type, amount, category, date_iso, note }) => {
    await repo.updateTxn(id, {
      type,
      amount_minor: Math.round(Number(amount) * 100),
      category,
      date_iso,
      note: note ?? null,
      nlp_confidence: null,
      nlp_source: null,
    });
    await get().loadDashboard();
  },

  deleteAndRefresh: async (id: string) => {
    const existing = await repo.getById(id);
    if (!existing) {
      return;
    }
    await repo.deleteById(id);
    set({ lastDeletedTxn: existing });
    await get().loadDashboard();
  },

  restoreLastDeleted: async () => {
    const txn = get().lastDeletedTxn;
    if (!txn) {
      return;
    }
    await repo.addTxn({
      id: txn.id,
      type: txn.type,
      amount_minor: txn.amount_minor,
      currency: txn.currency,
      category: txn.category,
      note: txn.note,
      date_iso: txn.date_iso,
      nlp_confidence: txn.nlp_confidence,
      nlp_source: txn.nlp_source,
    });
    set({ lastDeletedTxn: null });
    await get().loadDashboard();
  },

  clearLastDeleted: () => {
    set({ lastDeletedTxn: null });
  },

  undoLast: async () => {
    const id = get().lastInsertedId;
    if (!id) return;
    await repo.deleteById(id);
    set({ lastInsertedId: null });
    await get().loadDashboard();
  },
}));
