import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED_SENSITIVE_PUBLIC_KEYS = new Set(['VITE_TURNSTILE_SITE_KEY']);
const FORBIDDEN_NAME_RE = /(SECRET|PRIVATE|PASSWORD|PASSWD|TOKEN|AUTH|KEY)/i;
const SECRET_VALUE_RE = /(AIza[0-9A-Za-z\-_]{35}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]+PRIVATE KEY-----)/;

const failures = [];

for (const key of Object.keys(process.env)) {
  if (!key.startsWith('VITE_')) continue;
  if (FORBIDDEN_NAME_RE.test(key) && !ALLOWED_SENSITIVE_PUBLIC_KEYS.has(key)) {
    failures.push(`Forbidden VITE_ env var name exposed to browser bundle: ${key}`);
  }
  const value = process.env[key] ?? '';
  if (SECRET_VALUE_RE.test(value)) {
    failures.push(`Suspicious secret-like value in env var: ${key}`);
  }
}

for (const file of readdirSync('.')) {
  if (!file.startsWith('.env') || file === '.env.example') continue;
  if (!existsSync(file) || !statSync(file).isFile()) continue;
  const content = readFileSync(file, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    const eq = clean.indexOf('=');
    if (eq === -1) continue;
    const name = clean.slice(0, eq).trim();
    const val = clean.slice(eq + 1).trim();
    if (name.startsWith('VITE_') && FORBIDDEN_NAME_RE.test(name) && !ALLOWED_SENSITIVE_PUBLIC_KEYS.has(name)) {
      failures.push(`Forbidden VITE_ env var name in ${file}: ${name}`);
    }
    if (SECRET_VALUE_RE.test(val)) {
      failures.push(`Suspicious secret value in ${file} for ${name}`);
    }
  }
}

function walk(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) results.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry)) results.push(full);
  }
  return results;
}

for (const file of walk('src')) {
  const src = readFileSync(file, 'utf8');
  for (const match of src.matchAll(/import\.meta\.env\.(VITE_[A-Z0-9_]+)/g)) {
    const name = match[1];
    if (FORBIDDEN_NAME_RE.test(name) && !ALLOWED_SENSITIVE_PUBLIC_KEYS.has(name)) {
      failures.push(`Forbidden env reference in ${file}: ${name}`);
    }
  }
}

if (failures.length > 0) {
  console.error('ENV CHECK FAILED:');
  for (const failure of failures) console.error(' -', failure);
  process.exit(1);
}

console.log('Env prebuild check passed (0 secret-named VITE_ variables).');
