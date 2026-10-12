import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const failures = [];

function checkExists(file) {
  if (!existsSync(file)) failures.push(`Missing required security/config file: ${file}`);
}

for (const reqFile of [
  'public/_headers',
  'public/_redirects',
  'public/.well-known/security.txt',
  'public/robots.txt',
  'public/sitemap.xml',
  'vercel.json',
  '.env.example',
]) {
  checkExists(reqFile);
}

const requiredHeaders = [
  'Content-Security-Policy',
  'Strict-Transport-Security',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'Cross-Origin-Opener-Policy',
  'X-Frame-Options',
];

if (existsSync('public/_headers')) {
  const headersTxt = readFileSync('public/_headers', 'utf8');
  for (const h of requiredHeaders) {
    if (!headersTxt.includes(h)) failures.push(`public/_headers missing header: ${h}`);
  }
  if (/script-src[^;]*'unsafe-inline'/.test(headersTxt) || /script-src[^;]*'unsafe-eval'/.test(headersTxt)) {
    failures.push("public/_headers must not enable 'unsafe-inline' or 'unsafe-eval' in script-src");
  }
}

if (existsSync('vercel.json')) {
  const vercelTxt = readFileSync('vercel.json', 'utf8');
  for (const h of requiredHeaders) {
    if (!vercelTxt.includes(h)) failures.push(`vercel.json missing header: ${h}`);
  }
}

function walk(dir) {
  const files = [];
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

const codeFiles = [...walk('src'), 'index.html', 'README.md', ...walk('docs').filter((f) => f.endsWith('.md'))];
const secretPattern = /(AIza[0-9A-Za-z\-_]{35}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]+PRIVATE KEY-----)/;
const personalPathPattern = /\/Users\/[A-Za-z0-9._-]+\//;

for (const file of codeFiles) {
  const text = readFileSync(file, 'utf8');
  if (secretPattern.test(text)) failures.push(`Potential secret token pattern found in ${file}`);
  if (personalPathPattern.test(text)) failures.push(`Personal local path (/Users/...) found in ${file}`);
  if (file.startsWith('src/') || file === 'index.html') {
    if (/\bdangerouslySetInnerHTML\b/.test(text)) failures.push(`Forbidden dangerouslySetInnerHTML in ${file}`);
    if (/\beval\s*\(/.test(text) || /\bnew\s+Function\b/.test(text)) failures.push(`Forbidden dynamic eval/Function in ${file}`);
    if (/\.innerHTML\s*=/.test(text)) failures.push(`Forbidden innerHTML assignment in ${file}`);
    if (/\b(localStorage|sessionStorage)\b/.test(text)) failures.push(`Browser storage usage not permitted here: ${file}`);
    if (/\bconsole\.(log|warn|error|info|debug)\b/.test(text)) failures.push(`Unexpected console.* call in ${file}`);
    if (/\b(TODO|FIXME)\b/.test(text)) failures.push(`Leftover TODO/FIXME marker in ${file}`);
    for (const tag of text.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)) {
      const tagStr = tag[0];
      if (!/rel=["'][^"']*noopener[^"']*noreferrer|rel=["'][^"']*noreferrer[^"']*noopener/i.test(tagStr)) {
        failures.push(`External _blank link missing rel="noopener noreferrer" in ${file}: ${tagStr.replace(/\s+/g, ' ').trim()}`);
      }
    }
  }
}

try {
  execSync('npm audit --audit-level=moderate', { stdio: 'inherit' });
} catch {
  failures.push('npm audit reported moderate or higher vulnerabilities');
}

try {
  execSync('node scripts/check-env.mjs', { stdio: 'inherit' });
} catch {
  failures.push('check-env failed');
}

if (failures.length > 0) {
  console.error('\nSECURITY AUDIT FAILED:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}

console.log('\nSecurity audit passed cleanly.');
