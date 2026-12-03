import { DEFAULT_ACCOUNT_CURRENCY } from './currencyDefaults';

export const DEFAULT_TAX_CURRENCY = DEFAULT_ACCOUNT_CURRENCY;

export function normalizeTaxCurrency(value: unknown) {
  const currency = String(value || DEFAULT_TAX_CURRENCY).trim().toUpperCase();
  return /^[A-Z]{3}$/.test(currency) ? currency : DEFAULT_TAX_CURRENCY;
}

/** Use the customer's most recently saved valid currency, independent of row order. */
export function getTaxCurrency(rows: unknown[]) {
  const saved = rows.flatMap((value, index) => {
    if (!value || typeof value !== 'object') return [];
    const row = value as Record<string, unknown>;
    const currency = String(row.currency || '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) return [];
    const timestamp = Date.parse(String(row.updated_at || row.created_at || ''));
    return [{ currency, timestamp: Number.isFinite(timestamp) ? timestamp : 0, index }];
  }).sort((a, b) => b.timestamp - a.timestamp || a.index - b.index);
  return saved[0]?.currency || DEFAULT_TAX_CURRENCY;
}

export function formatTaxCurrency(amount: number, currency: string, locale = 'en-US') {
  const normalizedCurrency = normalizeTaxCurrency(currency);

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: normalizedCurrency,
    }).format(amount);
  } catch {
    return `${normalizedCurrency} ${amount.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}
