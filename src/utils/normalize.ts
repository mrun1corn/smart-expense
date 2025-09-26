import { addDays, format, subDays } from 'date-fns';

import { normalizeDigits } from './bnDigits';

export const todayIso = (): string => format(new Date(), 'yyyy-MM-dd');

export const relativeToIso = (term: string): string => {
  const normalized = term.trim();
  const lower = normalized.toLowerCase();
  const base = new Date();

  if (lower.includes('গতকাল')) {
    return format(subDays(base, 1), 'yyyy-MM-dd');
  }

  if (lower === 'কাল' || lower.includes('কাল ')) {
    return format(subDays(base, 1), 'yyyy-MM-dd');
  }

  if (lower.includes('আগামীকাল')) {
    return format(addDays(base, 1), 'yyyy-MM-dd');
  }

  return todayIso();
};

export const toMinor = (amountStr: string): number => {
  const normalized = normalizeDigits(amountStr).replace(/[,\s]/g, '');
  const match = normalized.match(/(-?\d+(?:\.\d+)?)/);
  if (!match) {
    return 0;
  }

  const major = Number.parseFloat(match[1]);
  if (Number.isNaN(major)) {
    return 0;
  }

  return Math.round(major * 100);
};

export const minorToMajor = (value: number): number => {
  return value / 100;
};

export const cleanCategoryToken = (token: string): string => {
  return token
    .replace(/[0-9০-৯]/g, '')
    .replace(/[.,/\\\-]/g, '')
    .trim();
};
