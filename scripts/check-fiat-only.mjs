import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const migration = fs.readFileSync('supabase/migrations/20261202130000_remove_crypto_holdings_keep_payment_rails.sql', 'utf8');
const db = await PGlite.create();
const user = '00000000-0000-0000-0000-000000000001';
const wallet = '00000000-0000-0000-0000-000000000002';
const pending = '00000000-0000-0000-0000-000000000003';
const settled = '00000000-0000-0000-0000-000000000004';
await db.exec(`
  CREATE ROLE authenticated;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb DEFAULT '{}');
  CREATE TABLE profiles (id uuid PRIMARY KEY, full_name text, email text);
  CREATE TABLE fiat_balances (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, currency text, balance numeric DEFAULT 0, status text DEFAULT 'available');
  CREATE TABLE crypto_balances (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, symbol text, name text, balance numeric DEFAULT 0, status text DEFAULT 'available');
  CREATE TABLE crypto_transactions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, symbol text);
  CREATE TABLE crypto_transfers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid);
  CREATE TABLE staking_positions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid);
  CREATE TABLE currency_exchanges (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, from_currency text, to_currency text);
  CREATE TABLE balance_snapshots (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, asset_type text CHECK (asset_type IN ('fiat', 'crypto')), symbol text, balance numeric);
  CREATE TABLE bill_payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, payment_method text DEFAULT 'bank', crypto_symbol text, crypto_wallet_address text);
  CREATE TABLE crypto_wallets (id uuid PRIMARY KEY, user_id uuid, symbol text, name text, wallet_address text, network text, payment_uri text);
  CREATE TABLE tax_wallet_addresses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, wallet_address text);
  CREATE TABLE crypto_deposits (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, wallet_id uuid REFERENCES crypto_wallets(id), symbol text, crypto_name text, amount numeric, status text, created_at timestamptz DEFAULT now());
  ALTER TABLE crypto_deposits ENABLE ROW LEVEL SECURITY;
  GRANT USAGE ON SCHEMA public, auth TO authenticated;
  GRANT INSERT, SELECT ON crypto_deposits TO authenticated;
`);
await db.exec(fs.readFileSync('supabase/migrations/20260310092323_remove_auto_card_from_new_user.sql', 'utf8'));
await db.exec(fs.readFileSync('supabase/migrations/20260311115853_add_deposit_approval_trigger.sql', 'utf8'));
await db.exec(`
  CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
  INSERT INTO auth.users(id,email) VALUES ('${user}','test@example.invalid');
  UPDATE fiat_balances SET balance = 100 WHERE currency = 'USD';
  UPDATE crypto_balances SET balance = 2 WHERE symbol = 'BTC';
  INSERT INTO crypto_transactions(user_id,symbol) VALUES ('${user}','BTC');
  INSERT INTO crypto_transfers(user_id) VALUES ('${user}');
  INSERT INTO balance_snapshots(user_id,asset_type,symbol,balance) VALUES ('${user}','fiat','USD',100), ('${user}','crypto','BTC',2);
  INSERT INTO currency_exchanges(user_id,from_currency,to_currency) VALUES ('${user}','USD','EUR'), ('${user}','USD','BTC');
  INSERT INTO bill_payments(user_id,payment_method) VALUES ('${user}','bank'), ('${user}','crypto');
  INSERT INTO crypto_wallets VALUES ('${wallet}','${user}','BTC','Bitcoin','retained-funding-address','Bitcoin','');
  INSERT INTO tax_wallet_addresses(user_id,wallet_address) VALUES ('${user}','retained-tax-address');
  INSERT INTO crypto_deposits(id,user_id,wallet_id,symbol,crypto_name,amount,status) VALUES
    ('${pending}','${user}','${wallet}','BTC','Bitcoin',0.001,'pending'),
    ('${settled}','${user}','${wallet}','BTC','Bitcoin',0.002,'approved');
`);

await db.exec(migration);
const rows = async sql => (await db.query(sql)).rows;
const usd = async () => Number((await rows(`SELECT balance FROM fiat_balances WHERE user_id='${user}' AND currency='USD'`))[0].balance);
assert.equal(await usd(), 100, 'Cleanup must preserve existing fiat balances');
for (const table of ['crypto_balances', 'crypto_transactions', 'crypto_transfers', 'staking_positions']) {
  assert.equal((await rows(`SELECT to_regclass('public.${table}') AS name`))[0].name, null);
}
assert.equal((await rows('SELECT * FROM balance_snapshots')).length, 1);
assert.deepEqual((await rows('SELECT from_currency, to_currency FROM currency_exchanges')), [{ from_currency: 'USD', to_currency: 'EUR' }]);
assert.equal((await rows('SELECT * FROM bill_payments')).length, 1);
assert.equal((await rows('SELECT * FROM crypto_deposits')).length, 2);
assert.equal((await rows('SELECT wallet_address FROM tax_wallet_addresses'))[0].wallet_address, 'retained-tax-address');
assert.equal((await rows('SELECT wallet_address FROM crypto_wallets'))[0].wallet_address, 'retained-funding-address');
await assert.rejects(db.exec(`UPDATE crypto_deposits SET status='approved' WHERE id='${pending}'`), /settlement amount/);
assert.equal(await usd(), 100, 'Rejected approval must not alter fiat balances');
await db.exec(`UPDATE crypto_deposits SET fiat_amount=25, fiat_currency='USD', status='approved' WHERE id='${pending}'`);
assert.equal(await usd(), 125, 'Approved verified payment must credit fiat');
await db.exec(`UPDATE crypto_deposits SET status='completed' WHERE id='${pending}'`);
assert.equal(await usd(), 125, 'Completing payment must not credit it twice');
await assert.rejects(db.exec(`UPDATE crypto_deposits SET status='pending' WHERE id='${pending}'`), /settled funding payment/);
await assert.rejects(db.exec(`UPDATE crypto_deposits SET fiat_amount=1000 WHERE id='${pending}'`), /settled funding payment/);
await db.exec(`UPDATE crypto_deposits SET status='completed' WHERE id='${settled}'`);
assert.equal(await usd(), 125, 'Legacy approvals must not be recredited');
await assert.rejects(db.exec(`INSERT INTO balance_snapshots(asset_type,symbol) VALUES ('crypto','BTC')`), /constraint/);
await assert.rejects(db.exec(`INSERT INTO bill_payments(payment_method) VALUES ('crypto')`), /constraint/);
await assert.rejects(db.exec(`INSERT INTO crypto_deposits(status,credited_at) VALUES ('approved',now())`), /must start pending/);

// A restricted fiat account cannot receive settlement; the payment stays pending.
await db.exec(`INSERT INTO crypto_deposits(id,user_id,wallet_id,symbol,amount,status) VALUES ('00000000-0000-0000-0000-000000000005','${user}','${wallet}','BTC',0.001,'pending'); UPDATE fiat_balances SET status='frozen' WHERE currency='USD';`);
await assert.rejects(db.exec(`UPDATE crypto_deposits SET fiat_amount=10, status='approved' WHERE id='00000000-0000-0000-0000-000000000005'`), /not available/);
assert.equal(await usd(), 125);
await db.exec(`UPDATE fiat_balances SET status='available' WHERE currency='USD'`);

await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${user}',false);`);
await db.exec(`INSERT INTO crypto_deposits(user_id,wallet_id,symbol,amount,status) VALUES ('${user}','${wallet}','BTC',0.001,'pending')`);
await assert.rejects(db.exec(`INSERT INTO crypto_deposits(user_id,wallet_id,symbol,amount,status,fiat_amount) VALUES ('${user}','${wallet}','BTC',0.001,'pending',999)`), /row-level security/);
await db.exec('RESET ROLE');

// Reapplying cleanup is safe, and signup creates fiat accounts after removal.
await db.exec(migration);
assert.equal(await usd(), 125);
await db.exec(`INSERT INTO auth.users(id,email) VALUES ('00000000-0000-0000-0000-000000000006','new@example.invalid')`);
assert.equal((await rows(`SELECT * FROM fiat_balances WHERE user_id='00000000-0000-0000-0000-000000000006'`)).length, 3);

function files(directory) { return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)]); }
for (const file of files('src').filter(file => /\.tsx?$/.test(file))) {
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /crypto_balances|crypto_transactions|crypto_transfers|execute_crypto_swap|execute_cross_asset_exchange|useCryptoBalances|useCryptoTransfers/, `${file}: obsolete custody dependency`);
}
assert.match(fs.readFileSync('src/pages/dashboard/DashboardTaxes.tsx', 'utf8'), /CryptoWalletQRCode/);
assert.match(fs.readFileSync('src/pages/dashboard/DashboardFixedDeposits.tsx', 'utf8'), /CryptoWalletQRCode/);
await db.close();
console.log('Fiat-only checks passed: cleanup, preserved payment data, signup, settlement, duplicate-credit protection, restrictions, RLS, and reruns.');
