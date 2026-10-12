import { build } from 'esbuild';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const strict = process.argv.includes('--strict');

const bundled = await build({
  entryPoints: ['src/content/legal.ts'],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
});

const moduleObj = { exports: {} };
const fn = new Function('exports', 'require', 'module', bundled.outputFiles[0].text);
fn(moduleObj.exports, require, moduleObj);

const { legalFields } = moduleObj.exports;

const verified = legalFields.filter((f) => f.verified && f.value.trim().length > 0);
const unverifiedRequired = legalFields.filter((f) => f.required && (!f.verified || !f.value.trim()));
const unverifiedOptional = legalFields.filter((f) => !f.required && (!f.verified || !f.value.trim()));

console.log(`Legal Compliance Status: ${verified.length}/${legalFields.length} fields verified.`);
if (unverifiedRequired.length > 0) {
  console.log('\nUnverified REQUIRED fields (blocks build:prod until filled & verified: true):');
  for (const f of unverifiedRequired) {
    console.log(`  [REQUIRED] ${f.label} (${f.id})${f.note ? ` — ${f.note}` : ''}`);
  }
}
if (unverifiedOptional.length > 0) {
  console.log('\nUnverified OPTIONAL fields:');
  for (const f of unverifiedOptional) {
    console.log(`  [OPTIONAL] ${f.label} (${f.id})${f.note ? ` — ${f.note}` : ''}`);
  }
}

if (strict && unverifiedRequired.length > 0) {
  console.error(`\nbuild:prod BLOCKED: ${unverifiedRequired.length} required legal field(s) remain unverified in src/content/legal.ts.`);
  process.exit(1);
}
