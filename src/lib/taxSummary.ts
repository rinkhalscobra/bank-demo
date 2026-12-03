import type { SupabaseClient } from '@supabase/supabase-js';
import { getTaxCurrency } from './taxCurrency';
import { getTaxNotes } from './taxNotes';
import { normalizeTaxStatus, summarizeTaxAmounts } from './taxStatus';

type Row = Record<string, unknown>;
type ReadError = { code?: string } | null;

function missingSchema(error: ReadError) {
  return Boolean(error && ['42P01', '42703', 'PGRST204', 'PGRST205'].includes(error.code || ''));
}

export function createTaxSummary(rows: Row[], source: 'summary' | 'legacy' = 'summary') {
  const taxRows = source === 'summary' ? rows.map(row => {
    const number = Number(row.amount ?? 0);
    const amount = Number.isFinite(number) ? Math.max(number, 0) : 0;
    const status = normalizeTaxStatus(row.status);
    return { status, amount_owed: amount, amount_paid: status === 'paid' ? amount : 0 };
  }) : rows;
  return { summary: summarizeTaxAmounts(taxRows), currency: getTaxCurrency(rows), notes: getTaxNotes(rows) };
}

export async function loadTaxSummary(client: SupabaseClient, userId: string) {
  const saved = await client.from('tax_summary_cards').select('*').eq('user_id', userId);
  if (saved.error && !missingSchema(saved.error)) throw new Error('Could not read the saved tax summary.');
  const cards = ((saved.data || []) as Row[]).filter(row => row.user_id === userId);
  if (!saved.error && cards.length) return createTaxSummary(cards);

  const legacy = await client.from('taxes').select('*').eq('user_id', userId);
  if (legacy.error && !missingSchema(legacy.error)) throw new Error('Could not read the saved taxes.');
  if (saved.error && legacy.error) throw new Error('Tax summary storage is not available.');
  const rows = ((legacy.data || []) as Row[]).filter(row => row.user_id === userId);
  return createTaxSummary(rows, 'legacy');
}
