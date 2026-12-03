import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

function importTypeScript(source) {
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
}

for (const file of ['index.html', 'public/site.webmanifest', 'vercel.json', 'scripts/generate-social-preview.ps1']) {
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /betashares/i, `${file}: obsolete metadata`);
}

// Exercise brand changes against stale and missing head tags, including duplicates.
const tags = [];
const element = () => ({
  attrs: {},
  setAttribute(key, value) { this.attrs[key] = value; },
  set content(value) { this.attrs.content = value; },
});
const stale = element();
stale.attrs = { property: 'og:title', content: 'Old site title' };
tags.push(stale, { ...stale, attrs: { ...stale.attrs } });
globalThis.document = {
  title: 'Old site title',
  createElement: element,
  head: {
    appendChild(meta) { tags.push(meta); },
    querySelectorAll(selector) {
      const [, attribute, key] = selector.match(/^meta\[(\w+)="([^"]+)"\]$/);
      return tags.filter(meta => meta.attrs[attribute] === key);
    },
  },
};

const { updateSiteMetadata } = await importTypeScript(fs.readFileSync('src/lib/siteMetadata.ts', 'utf8'));
for (const name of ['Norton', 'Ocean Finance', 'North & South <Bank>', '']) {
  updateSiteMetadata(name);
  assert.equal(document.title, name || 'Norton');
  for (const meta of tags) {
    assert.ok(meta.attrs.content.toLowerCase().includes((name || 'Norton').toLowerCase()), `Missing brand in ${JSON.stringify(meta.attrs)}`);
    assert.doesNotMatch(meta.attrs.content, /betashares|Old site title/i);
  }
}
assert.equal(tags.length, 11, 'Updates should reuse existing tags');

// Check fallback behavior for cached/database legacy branding without loading React.
const brandingText = fs.readFileSync('src/contexts/BrandingContext.tsx', 'utf8');
const brandingSource = ts.createSourceFile('BrandingContext.tsx', brandingText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const wanted = new Set(['LEGACY_BRAND_WORD', 'LEGACY_BRAND_NAME', 'SITE_PALETTES', 'DEFAULT_BRANDING', 'cleanText', 'cleanOptionalText', 'cleanBrandText', 'cleanLogoSize', 'normalizePalette', 'cleanHttpUrl', 'normalizeBranding', 'applyBrandingToText']);
const declarations = [];
for (const statement of brandingSource.statements) {
  if (ts.isFunctionDeclaration(statement) && wanted.has(statement.name?.text)) declarations.push(statement.getText(brandingSource));
  if (ts.isVariableStatement(statement) && statement.declarationList.declarations.some(declaration => wanted.has(declaration.name.getText(brandingSource)))) {
    declarations.push(statement.getText(brandingSource));
  }
}
const branding = await importTypeScript(`${declarations.join('\n')}\nexport { cleanBrandText, normalizeBranding };`);
assert.doesNotMatch(JSON.stringify(branding.DEFAULT_BRANDING), /betashares/i);
assert.equal(branding.cleanBrandText(' BetaShares ', 'Banking'), 'Banking');
assert.equal(branding.cleanBrandText('Ocean Finance', 'Banking'), 'Ocean Finance');
for (const name of ['LLOYDS Bank', 'lloyds', 'Lloyd', 'Lloyds Bank plc', 'VTB Capital', 'vtb capital', 'VTB', 'BetaShares', 'Bankera', ' bankera ', 'Banking']) {
  assert.equal(branding.cleanBrandText(name, 'Norton'), 'Norton');
}
assert.equal(branding.applyBrandingToText('VTB Capital / VTB / BETASHARES / Norton'), 'Norton / Norton / Norton / Norton');
assert.equal(branding.applyBrandingToText('Why BetaShares', { brandKeyword: 'Bankera' }), 'Why Bankera');
assert.equal(branding.applyBrandingToText('Why BetaShares'), 'Why Norton');
for (const saved of [
  { brandName: 'LLOYDS Bank', brandKeyword: 'LLOYDS Bank', navbarLogoUrl: '/lloyds-bank.svg', institutionalDescription: 'Previous company details' },
  { brand_name: 'LLOYDS Bank', brand_keyword: 'LLOYDS Bank', navbar_logo_url: '/lloyds-bank.svg', institutional_description: 'Previous company details' },
  { brandName: 'Norton', brandKeyword: 'LLOYDS Bank', navbarLogoUrl: '/lloyds-bank.svg' },
  { brandName: 'Bankera', brandKeyword: 'Bankera', navbarLogoUrl: '/bankera.svg', institutionalDescription: 'Welcome to Bankera' },
  { brand_name: 'Bankera', brand_keyword: 'Bankera', navbar_logo_url: '/bankera.svg', institutional_description: 'Welcome to Bankera' },
  { brandName: 'VTB Capital', brandKeyword: 'VTB', navbarLogoUrl: '/vtb-capital.svg', institutionalDescription: 'Welcome to VTB Capital' },
  { brand_name: 'VTB Capital', brand_keyword: 'VTB', navbar_logo_url: '/vtb-capital.svg', institutional_description: 'Welcome to VTB Capital' },
]) {
  const normalized = branding.normalizeBranding(saved);
  assert.equal(normalized.brandName, 'Norton');
  assert.equal(normalized.brandKeyword, 'Norton');
  assert.equal(normalized.navbarLogoUrl, '/norton.svg');
  assert.equal(normalized.institutionalDescription, '');
  assert.doesNotMatch(JSON.stringify(normalized), /lloyd/i);
  updateSiteMetadata(normalized.brandName);
  assert.equal(document.title, 'Norton', 'Saved legacy branding must not restore the old tab title');
}
// Renaming must preserve the customer's explicitly configured logo.
for (const name of ['Norton', 'LLOYDS Bank', 'Bankera', 'VTB Capital']) {
  for (const logo of ['/custom-brand.svg', 'https://assets.example.test/custom-logo.png', 'data:image/svg+xml;base64,CUSTOM']) {
    assert.equal(branding.normalizeBranding({ brandName: name, navbarLogoUrl: logo }).navbarLogoUrl, logo);
    assert.equal(branding.normalizeBranding({ brand_name: name, navbar_logo_url: logo }).navbarLogoUrl, logo);
    assert.equal(branding.normalizeBranding({ brandName: name, footerLogoUrl: logo }).footerLogoUrl, logo);
  }
}
const manifest = JSON.parse(fs.readFileSync('public/site.webmanifest', 'utf8'));
assert.equal(manifest.name, 'Norton');
assert.match(fs.readFileSync('index.html', 'utf8'), /<title>Norton<\/title>/);
assert.equal(branding.applyBrandingToText('Welcome to LLOYDS Bank and Lloyds'), 'Welcome to Norton and Norton');
for (const file of ['index.html', 'public/site.webmanifest', 'src/components/Footer.tsx', 'src/lib/siteMetadata.ts']) {
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /lloyd/i, `${file}: obsolete website name`);
}
delete globalThis.document;
console.log('Metadata checks passed: static cleanup, CRM brand changes, missing/duplicate tags, legacy fallback.');
