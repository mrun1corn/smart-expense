const DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const DIGIT_REGEX = /[০-৯]/g;

export const normalizeDigits = (value: string): string => {
  return value.replace(DIGIT_REGEX, (match) => DIGIT_MAP[match] ?? match);
};

export const stripNonNumeric = (value: string): string => {
  const normalized = normalizeDigits(value);
  return normalized.replace(/[^0-9.\-]/g, '');
};

export const removeSeparators = (value: string): string => {
  return normalizeDigits(value).replace(/[,_\s]/g, '');
};
