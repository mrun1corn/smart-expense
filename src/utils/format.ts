export const formatCurrency = (value: number, currency: string = 'BDT'): string => {
  if (Number.isNaN(value)) {
    return '—';
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch (error) {
    // Fallback when Intl lacks the provided currency.
    return `${currency} ${value.toFixed(2)}`;
  }
};

export const formatDate = (isoDate: string): string => {
  const candidate = new Date(isoDate);
  if (Number.isNaN(candidate.getTime())) {
    return isoDate;
  }

  return candidate.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};
