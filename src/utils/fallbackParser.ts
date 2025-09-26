import { normalizeDigits } from './bnDigits';
import { cleanCategoryToken, relativeToIso, todayIso, toMinor } from './normalize';

export type ParsedTxnType = 'expense' | 'borrow' | 'lend';

export type Parsed = {
  type: ParsedTxnType;
  amount_minor: number;
  currency: 'BDT';
  category: string;
  date_iso: string;
  note?: string | null;
  confidence: number;
  alternates?: {
    category?: string[];
    amount_minor?: number[];
  };
};

const EXPENSE_KEYWORDS = ['খরচ', 'কাটল', 'খরচে', 'খরচ হল', 'খরচ হলো', 'খরচ করেছি'];
const LEND_KEYWORDS = ['ধার দিলাম', 'ঋণ দিলাম'];
const BORROW_KEYWORDS = ['ধার নিলাম', 'ঋণ নিলাম'];
const MONEY_KEYWORDS = ['টাকা', '৳'];
const TIME_TOKENS = ['সকাল', 'দুপুর', 'বিকাল', 'রাতে', 'রাত', 'সন্ধ্যা'];
const STOP_CATEGORY = new Set(['টাকা', 'দিলাম', 'নিলাম', 'খরচ', 'খরচে', 'করলাম', 'করেছি']);

const detectType = (text: string): { type: ParsedTxnType; intentFound: boolean } => {
  const lower = text.toLowerCase();

  if (BORROW_KEYWORDS.some((keyword) => lower.includes(keyword))) {
    return { type: 'borrow', intentFound: true };
  }
  if (LEND_KEYWORDS.some((keyword) => lower.includes(keyword))) {
    return { type: 'lend', intentFound: true };
  }
  if (EXPENSE_KEYWORDS.some((keyword) => lower.includes(keyword))) {
    return { type: 'expense', intentFound: true };
  }

  return { type: 'expense', intentFound: false };
};

const cleanToken = (token: string): string => {
  return cleanCategoryToken(token).replace(/["'“”]/g, '');
};

const extractNoteCandidate = (tokens: string[]): string | undefined => {
  for (const raw of tokens) {
    const cleaned = raw.replace(/[,.!?]/g, '');
    if (cleaned.endsWith('কে')) {
      return cleaned.length > 2 ? cleaned.slice(0, -2) : cleaned;
    }
  }
  return undefined;
};

const extractTimeNote = (tokens: string[]): string | undefined => {
  const matches = tokens
    .map((token) => token.replace(/[,.!?]/g, ''))
    .filter((token) => TIME_TOKENS.includes(token));
  if (matches.length > 0) {
    return matches.join(', ');
  }
  return undefined;
};

export const fallbackParser = {
  parse: (input: string): Parsed => {
    const original = input.trim();
    const baseDate = todayIso();

    if (!original) {
      return {
        type: 'expense',
        amount_minor: 0,
        currency: 'BDT',
        category: 'খাবার',
        date_iso: baseDate,
        note: null,
        confidence: 0.5,
      };
    }

    const digitsNormalized = normalizeDigits(original);
    const lower = digitsNormalized.toLowerCase();
    const tokens = digitsNormalized.split(/\s+/).filter(Boolean);
    const { type, intentFound } = detectType(lower);

    type NumberCandidate = { token: string; index: number; minor: number };

    const numberCandidates: NumberCandidate[] = tokens
      .map((token, index) => ({
        token,
        index,
        minor: toMinor(token),
      }))
      .filter((candidate) => candidate.minor > 0);

    let primaryAmount: NumberCandidate | undefined;
    const alternates: number[] = [];

    if (numberCandidates.length > 0) {
      const moneyIndices = tokens.reduce<number[]>((acc, token, idx) => {
        if (MONEY_KEYWORDS.some((kw) => token.includes(kw))) {
          acc.push(idx);
        }
        return acc;
      }, []);

      primaryAmount = numberCandidates.find((candidate) =>
        moneyIndices.some((moneyIndex) => Math.abs(moneyIndex - candidate.index) <= 2),
      );

      if (!primaryAmount) {
        primaryAmount = numberCandidates[0];
      }

      alternates.push(
        ...numberCandidates
          .filter((candidate) => candidate !== primaryAmount)
          .map((candidate) => candidate.minor),
      );
    }

    let dateIso = baseDate;
    let category = '';
    let categoryFromContext = false;

    if (tokens.some((token) => token === 'গতকাল')) {
      dateIso = relativeToIso('গতকাল');
    } else if (tokens.some((token) => token === 'কাল')) {
      dateIso = relativeToIso('কাল');
    } else if (tokens.some((token) => token === 'আজ')) {
      dateIso = relativeToIso('আজ');
    }

    if (primaryAmount) {
      const aroundIndices = [primaryAmount.index - 1, primaryAmount.index + 1, primaryAmount.index + 2];
      for (const idx of aroundIndices) {
        if (idx < 0 || idx >= tokens.length) {
          continue;
        }
        const candidate = cleanToken(tokens[idx]);
        if (!candidate || candidate.endsWith('কে') || STOP_CATEGORY.has(candidate)) {
          continue;
        }
        category = candidate;
        categoryFromContext = true;
        break;
      }
    }

    if (!category) {
      category = type === 'expense' ? 'খাবার' : 'ধার';
    }

    let note: string | null = null;
    const noteCandidate = extractNoteCandidate(tokens);
    if (noteCandidate) {
      note = noteCandidate;
    }

    const timeNote = extractTimeNote(tokens);
    if (timeNote) {
      note = note ? `${note}, ${timeNote}` : timeNote;
    }

    if (note) {
      note = note.trim();
    }
    if (note === '') {
      note = null;
    }

    const amountFound = Boolean(primaryAmount);
    const categoryFound = categoryFromContext;

    let confidence = 0.5;
    const trueCount = [amountFound, categoryFound, intentFound].filter(Boolean).length;
    if (amountFound && categoryFound && intentFound) {
      confidence = 0.9;
    } else if (trueCount >= 2) {
      confidence = 0.7;
    }

    const alternatePayload: Parsed['alternates'] | undefined = (() => {
      const hints: Parsed['alternates'] = {};
      if (!categoryFromContext && category) {
        hints.category = [category];
      }
      if (alternates.length > 0) {
        hints.amount_minor = alternates;
      }
      return Object.keys(hints).length > 0 ? hints : undefined;
    })();

    return {
      type,
      amount_minor: primaryAmount?.minor ?? 0,
      currency: 'BDT',
      category,
      date_iso: dateIso,
      note,
      confidence,
      alternates: alternatePayload,
    };
  },
};

export default fallbackParser;
