import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { PGlite } from '@electric-sql/pglite';

const source = fs.readFileSync('src/lib/kycDocuments.ts', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { getKycDocumentPath, isKycImage, loadKycDocuments } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const id = index => `00000000-0000-0000-0000-${String(index).padStart(12, '0')}`;
const origin = 'https://kyc-test.supabase.co';
const customer = id(5);
const front = `${customer}/id-front-1.jpg`;
for (const value of [front, `kyc-documents/${front}`, `${origin}/storage/v1/object/sign/kyc-documents/${front}?token=expired`, `${origin}/storage/v1/object/public/kyc-documents/${front}`]) {
  assert.equal(getKycDocumentPath(value, customer, origin), front);
}
for (const value of [`${id(6)}/id.jpg`, `${customer}/../id.jpg`, `${customer}/folder/../id.jpg`, `${customer}suffix/id.jpg`, `${customer}\\id.jpg`, `https://other.invalid/storage/v1/object/sign/kyc-documents/${front}`, `javascript:alert(1)`, null]) {
  assert.equal(getKycDocumentPath(value, customer, origin), null);
}
assert.equal(isKycImage(front), true);
assert.equal(isKycImage(`${customer}/id.pdf`), false);

function clientFixture(rows, { files = [], selectError = null, listError = null, signError = null, missing = [] } = {}) {
  const signedPaths = [];
  let filter;
  return {
    signedPaths,
    client: {
      from(table) {
        assert.equal(table, 'kyc_submissions');
        const query = {
          select() { return query; },
          eq(key, value) { filter = [key, value]; return query; },
          order() { return query; },
          limit() { assert.deepEqual(filter, ['user_id', customer]); return Promise.resolve({ data: rows, error: selectError }); },
        };
        return query;
      },
      storage: { from(bucket) {
        assert.equal(bucket, 'kyc-documents');
        return {
          async list(prefix) { assert.equal(prefix, customer); return { data: files, error: listError }; },
          async createSignedUrls(paths, ttl) {
            assert.equal(ttl, 300);
            signedPaths.push(...paths);
            return { data: paths.map(path => ({ path, signedUrl: missing.includes(path) ? null : `${origin}/signed/${path}`, error: missing.includes(path) ? 'missing' : null })), error: signError };
          },
        };
      } },
    },
  };
}
const fixture = clientFixture([
  { id: 'submission', user_id: customer, id_front_url: front, selfie_url: `${customer}/selfie-1.jpg`, id_back_url: `${id(6)}/id.jpg` },
  { id: 'wrong-customer', user_id: id(6), id_front_url: `${id(6)}/id.jpg` },
], { missing: [`${customer}/selfie-1.jpg`] });
const loaded = await loadKycDocuments(fixture.client, customer, origin);
assert.equal(loaded.submissions.length, 1);
assert.deepEqual(fixture.signedPaths, [front, `${customer}/selfie-1.jpg`]);
assert.ok(loaded.submissions[0].documents[0].url);
assert.ok(loaded.submissions[0].documents[1].error, 'Cross-customer reference must be rejected');
assert.ok(loaded.submissions[0].documents[2].error, 'Missing file must show an error without hiding other files');
const fallback = clientFixture([], { files: [{ id: 'stored-file', name: 'id-front-1.jpg' }] });
assert.equal((await loadKycDocuments(fallback.client, customer, origin)).submissions[0].id, 'stored-uploads');
assert.deepEqual(fallback.signedPaths, [front]);
assert.ok((await loadKycDocuments(clientFixture([], { listError: 'denied' }).client, customer, origin)).storageError);
await assert.rejects(loadKycDocuments(clientFixture([], { selectError: 'denied' }).client, customer, origin), /access/);

// Test actual CRM hierarchy functions and storage/submission RLS in PostgreSQL.
const db = await PGlite.create();
await db.exec(`
  CREATE ROLE authenticated;
  CREATE SCHEMA auth;
  CREATE SCHEMA storage;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$ SELECT string_to_array(name, '/') $$;
  CREATE TABLE public.profiles (id uuid PRIMARY KEY, crm_role text, is_admin boolean DEFAULT false, assigned_manager_id uuid, assigned_agent_id uuid, kyc_status text DEFAULT 'pending');
  CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean);
  CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text);
  ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
  GRANT USAGE ON SCHEMA public, storage, auth TO authenticated;
  GRANT SELECT ON public.profiles, storage.objects TO authenticated;
  GRANT INSERT ON storage.objects TO authenticated;
`);
const hierarchy = fs.readFileSync('supabase/migrations/20260616170000_add_crm_hierarchy_system.sql', 'utf8');
await db.exec(hierarchy.slice(hierarchy.indexOf('CREATE OR REPLACE FUNCTION public.get_crm_role'), hierarchy.indexOf('GRANT EXECUTE ON FUNCTION public.get_crm_role')));
await db.exec(fs.readFileSync('supabase/migrations/20260306162346_add_kyc_system.sql', 'utf8'));
await db.exec(`
  GRANT SELECT ON public.kyc_submissions TO authenticated;
  INSERT INTO profiles(id,crm_role,assigned_manager_id,assigned_agent_id) VALUES
    ('${id(1)}','admin',null,null), ('${id(2)}','superior_manager',null,null),
    ('${id(3)}','agent','${id(2)}',null), ('${id(4)}','agent',null,null),
    ('${customer}','customer',null,'${id(3)}'), ('${id(6)}','customer',null,'${id(4)}');
  INSERT INTO kyc_submissions(user_id,date_of_birth,id_front_url) VALUES
    ('${customer}','1990-01-01','${front}'), ('${id(6)}','1990-01-01','${id(6)}/id-front-1.jpg');
  INSERT INTO storage.objects(bucket_id,name) VALUES
    ('kyc-documents','${front}'), ('kyc-documents','${id(6)}/id-front-1.jpg'),
    ('kyc-documents','invalid-folder/id.jpg'), ('other-bucket','${front}');
`);
const migration = fs.readFileSync('supabase/migrations/20261202140000_allow_scoped_kyc_document_review.sql', 'utf8');
await db.exec(migration);
await db.exec(migration);
assert.equal((await db.query("SELECT public FROM storage.buckets WHERE id='kyc-documents'")).rows[0].public, false);
await db.exec('SET ROLE authenticated');
for (const [actor, expected] of [[id(1), [customer, id(6)]], [id(2), [customer]], [id(3), [customer]], [id(4), [id(6)]], [customer, [customer]], [id(6), [id(6)]], ['', []]]) {
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [actor]);
  const submissions = await db.query('SELECT user_id FROM public.kyc_submissions ORDER BY user_id');
  assert.deepEqual(submissions.rows.map(row => row.user_id), expected, `Submission scope for ${actor}`);
  const files = await db.query('SELECT name FROM storage.objects ORDER BY name');
  assert.deepEqual(files.rows.map(row => row.name.split('/')[0]), expected, `Document scope for ${actor}`);
}
await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [id(3)]);
await assert.rejects(db.exec(`INSERT INTO storage.objects(bucket_id,name) VALUES ('kyc-documents','${customer}/staff-upload.jpg')`), /row-level security/);
await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [customer]);
await db.exec(`INSERT INTO storage.objects(bucket_id,name) VALUES ('kyc-documents','${customer}/customer-upload.jpg')`);
await db.close();
assert.match(fs.readFileSync('src/pages/admin/CrmAdmin.tsx', 'utf8'), /<KycDocumentsPanel key=\{selectedProfile.id\} userId=\{selectedProfile.id\}/);
console.log('KYC checks passed: private links, legacy URLs, owner validation, missing files, stored-upload fallback, admin/manager/agent/customer scope, and unchanged upload permissions.');
