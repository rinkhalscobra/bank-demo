import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { PGlite } from '@electric-sql/pglite';

const modules = new Map();
function moduleUrl(file) {
  file = path.resolve(file);
  if (modules.has(file)) return modules.get(file);
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
    .replace(/from (['"])(\.\/[^'"]+)\1/g, (_, quote, dependency) => `from ${quote}${moduleUrl(path.resolve(path.dirname(file), `${dependency}.ts`))}${quote}`);
  const url = `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`;
  modules.set(file, url);
  return url;
}
const { formatTaxCurrency, getTaxCurrency, normalizeTaxCurrency } = await import(moduleUrl('src/lib/taxCurrency.ts'));
const { loadTaxSummary } = await import(moduleUrl('src/lib/taxSummary.ts'));
const id = index => `00000000-0000-0000-0000-${String(index).padStart(12, '0')}`;
const customer = id(3);
assert.equal(getTaxCurrency([]), 'EUR');
assert.equal(getTaxCurrency([{ currency: 'invalid' }]), 'EUR');
assert.equal(normalizeTaxCurrency(null), 'EUR');
assert.equal(getTaxCurrency([{ currency: 'USD' }]), 'USD', 'Keep an existing saved dollar denomination');

for (const currency of ['EUR', 'GBP', 'JPY', 'KWD', 'CHF', 'PLN', 'INR', 'AUD', 'CAD', 'ZZZ']) {
  assert.equal(formatTaxCurrency(500.123, currency, 'en-US'), new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(500.123));
}
assert.equal(formatTaxCurrency(500, 'jpy', 'en-US'), '¥500');
assert.match(formatTaxCurrency(1.234, 'KWD', 'en-US'), /1\.234/);
assert.equal(getTaxCurrency([{ currency: 'USD', updated_at: '2026-01-01' }, { currency: ' eur ', updated_at: '2026-12-01' }]), 'EUR');
assert.equal(getTaxCurrency([{ currency: 'GBP', updated_at: '2026-12-01' }, { currency: 'invalid', updated_at: '2026-12-02' }]), 'GBP');

function fixture(cards, legacy = [], error = null, legacyError = null) {
  const calls = [];
  return { calls, client: { from(table) {
    calls.push(table);
    return { select() { return { async eq(key, value) {
      assert.deepEqual([key, value], ['user_id', customer]);
      return table === 'tax_summary_cards' ? { data: cards, error } : { data: legacy, error: legacyError };
    } }; } };
  } } };
}
let saved = fixture([{ user_id: customer, status: 'paid', amount: 500, currency: 'EUR', notes: 'Saved instructions' }]);
let client = await loadTaxSummary(saved.client, customer);
assert.equal(client.currency, 'EUR');
assert.equal(client.summary.totals.paid, 500);
assert.equal(client.notes[0].notes, 'Saved instructions');
assert.deepEqual(saved.calls, ['tax_summary_cards']);
saved = fixture([], [{ user_id: customer, status: 'pending', amount_owed: 100, amount_paid: 20, currency: 'GBP' }]);
client = await loadTaxSummary(saved.client, customer);
assert.equal(client.currency, 'GBP');
assert.equal(client.summary.totals.pending, 80, 'An empty cards table must not hide existing legacy taxes');
client = await loadTaxSummary(fixture(null, [{ user_id: customer, status: 'paid', amount_owed: 500, amount_paid: 500, currency: 'CHF' }], { code: 'PGRST205' }).client, customer);
assert.equal(client.currency, 'CHF');
assert.equal(client.summary.totals.paid, 500);
await assert.rejects(loadTaxSummary(fixture(null, [], { code: '42501' }).client, customer), /saved tax summary/);
await assert.rejects(loadTaxSummary(fixture([], [], null, { code: '42501' }).client, customer), /saved taxes/);
client = await loadTaxSummary(fixture([{ user_id: id(4), status: 'paid', amount: 999, currency: 'JPY' }]).client, customer);
assert.equal(client.summary.totals.paid, 0, 'Another customer must never supply the displayed amount or currency');

// First CRM save after a legacy fallback must preserve the other status amounts.
const crm = ts.createSourceFile('CrmAdmin.tsx', fs.readFileSync('src/pages/admin/CrmAdmin.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const functions = crm.statements.filter(node => ts.isFunctionDeclaration(node) && ['getNumericTaxAmount', 'normalizeTaxSummaryCardRow', 'buildTaxSummaryCardUpsertRows'].includes(node.name?.text)).map(node => node.getText(crm)).join('\n');
const helpers = ts.transpileModule(`import { TAX_STATUS_OPTIONS, normalizeTaxStatus, summarizeTaxAmounts } from '${moduleUrl('src/lib/taxStatus.ts')}';\n${functions}\nexport { buildTaxSummaryCardUpsertRows };`, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { buildTaxSummaryCardUpsertRows } = await import(`data:text/javascript;base64,${Buffer.from(helpers).toString('base64')}`);
const seeded = buildTaxSummaryCardUpsertRows([
  { status: 'pending', amount_owed: 200, amount_paid: 40 },
  { status: 'paid', amount_owed: 500, amount_paid: 500 },
], customer, 'on_hold', 25, 'GBP');
assert.deepEqual(seeded.map(row => [row.status, row.amount, row.currency]), [['pending', 160, 'GBP'], ['on_hold', 25, 'GBP'], ['paid', 500, 'GBP']]);

// Verify the actual migration and save RPC against PostgreSQL, including RLS.
const db = await PGlite.create();
await db.exec(`
  CREATE ROLE authenticated;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  CREATE TABLE public.profiles(id uuid PRIMARY KEY, crm_role text, is_admin boolean DEFAULT false, assigned_manager_id uuid, assigned_agent_id uuid);
  CREATE TABLE public.tax_summary_cards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES profiles(id), status text, amount numeric DEFAULT 0, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now(), UNIQUE(user_id,status));
  CREATE TABLE public.taxes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES profiles(id), status text, amount_owed numeric DEFAULT 0, amount_paid numeric DEFAULT 0);
  GRANT USAGE ON SCHEMA public, auth TO authenticated;
  INSERT INTO profiles(id,crm_role,assigned_agent_id) VALUES
    ('${id(1)}','admin',null), ('${id(2)}','agent',null), ('${customer}','customer','${id(2)}'), ('${id(4)}','customer',null);
`);
const hierarchy = fs.readFileSync('supabase/migrations/20260616170000_add_crm_hierarchy_system.sql', 'utf8');
await db.exec(hierarchy.slice(hierarchy.indexOf('CREATE OR REPLACE FUNCTION public.get_crm_role'), hierarchy.indexOf('GRANT EXECUTE ON FUNCTION public.get_crm_role')));
const migration = fs.readFileSync('supabase/migrations/20261202150000_sync_customer_tax_currency.sql', 'utf8');
await db.exec(migration);
await db.exec('SET ROLE authenticated');
const asUser = actor => db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [actor]);
await asUser(id(2));
await db.query('SELECT * FROM set_tax_summary_card($1,$2,$3,$4,$5)', [customer, 'paid', 500, ' eur ', 'Keep this note']);
await db.query('SELECT * FROM set_tax_summary_card($1,$2,$3,$4)', [customer, 'pending', 25, 'GBP']);
let rows = (await db.query('SELECT status,amount,currency,notes FROM tax_summary_cards ORDER BY status')).rows;
assert.equal(rows.length, 3);
assert.ok(rows.every(row => row.currency === 'GBP'));
assert.equal(Number(rows.find(row => row.status === 'paid').amount), 500);
assert.equal(rows.find(row => row.status === 'paid').notes, 'Keep this note');
assert.equal(Number(rows.find(row => row.status === 'pending').amount), 25);
await assert.rejects(db.query('SELECT * FROM set_tax_summary_card($1,$2,$3,$4)', [id(4), 'paid', 100, 'CHF']), /not authorized/);
await assert.rejects(db.query('SELECT * FROM set_tax_summary_card($1,$2,$3,$4)', [customer, 'paid', 'NaN', 'USD']), /finite/);
await assert.rejects(db.query('SELECT * FROM set_tax_summary_card($1,$2,$3,$4)', [customer, 'paid', 100, 'EURO']), /three-letter/);
await asUser(id(1));
await db.query('SELECT * FROM set_tax_summary_card($1,$2,$3,$4)', [id(4), 'paid', 900, 'JPY']);
await asUser(customer);
rows = (await db.query('SELECT * FROM tax_summary_cards')).rows;
assert.equal(rows.length, 3);
assert.ok(rows.every(row => row.user_id === customer && row.currency === 'GBP'));
client = await loadTaxSummary(fixture(rows).client, customer);
assert.equal(client.currency, 'GBP');
assert.equal(client.summary.totals.paid, 500);
assert.equal(client.summary.totals.pending, 25);
await assert.rejects(db.query('SELECT * FROM set_tax_summary_card($1,$2,$3,$4)', [customer, 'paid', 999, 'USD']), /not authorized/);
await db.exec('RESET ROLE');
await db.exec(migration);
assert.equal((await db.query(`SELECT currency FROM tax_summary_cards WHERE user_id='${customer}' LIMIT 1`)).rows[0].currency, 'GBP');
// New signup and omitted-currency defaults are EUR; stored accounts stay intact.
await db.exec(`
  ALTER TABLE profiles ADD COLUMN full_name text, ADD COLUMN email text;
  CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb DEFAULT '{}');
  CREATE TABLE fiat_balances(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES profiles(id), currency text DEFAULT 'USD', balance numeric DEFAULT 0, display_order integer DEFAULT 0);
  CREATE TABLE cards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), currency text DEFAULT 'USD');
  CREATE TABLE crypto_deposits(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), fiat_currency text DEFAULT 'USD');
  INSERT INTO fiat_balances(user_id,currency,balance,display_order) VALUES ('${customer}','USD',123,7);
`);
const euroMigration = fs.readFileSync('supabase/migrations/20261203130000_default_new_accounts_to_eur.sql', 'utf8');
await db.exec(euroMigration);
await db.exec('CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user()');
await db.query('INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES ($1,$2,$3)', [id(5), 'euro@example.test', {full_name:'Euro Customer'}]);
rows = (await db.query('SELECT currency,balance,display_order FROM fiat_balances WHERE user_id=$1 ORDER BY display_order', [id(5)])).rows;
assert.deepEqual(rows.map(row=>[row.currency,Number(row.balance),row.display_order]), [['EUR',0,0],['USD',0,1],['CAD',0,2]]);
assert.equal((await db.query('SELECT full_name FROM profiles WHERE id=$1',[id(5)])).rows[0].full_name,'Euro Customer');
await db.query('INSERT INTO tax_summary_cards(user_id,status) VALUES ($1,$2)', [id(5),'pending']);
await db.query('INSERT INTO taxes(user_id,status) VALUES ($1,$2)', [id(5),'pending']);
for (const table of ['tax_summary_cards','taxes']) assert.equal((await db.query(`SELECT currency FROM ${table} WHERE user_id=$1`,[id(5)])).rows[0].currency,'EUR');
assert.equal((await db.query('INSERT INTO fiat_balances(user_id) VALUES ($1) RETURNING currency',[id(5)])).rows[0].currency,'EUR');
assert.equal((await db.query('INSERT INTO cards DEFAULT VALUES RETURNING currency')).rows[0].currency,'EUR');
assert.equal((await db.query('INSERT INTO crypto_deposits DEFAULT VALUES RETURNING fiat_currency')).rows[0].fiat_currency,'EUR');
await db.exec(euroMigration);
const existing = (await db.query('SELECT currency,balance,display_order FROM fiat_balances WHERE user_id=$1',[customer])).rows[0];
assert.deepEqual([existing.currency,Number(existing.balance),existing.display_order],['USD',123,7]);
assert.equal((await db.query('SELECT currency FROM tax_summary_cards WHERE user_id=$1 LIMIT 1',[customer])).rows[0].currency,'GBP');
await db.close();
console.log('Tax currency checks passed: arbitrary ISO codes, decimal precision, legacy fallback, access errors, atomic CRM saves, preserved amounts/notes, and customer isolation.');
