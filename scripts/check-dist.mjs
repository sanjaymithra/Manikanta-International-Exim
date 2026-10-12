import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

if (!existsSync('dist')) {
  console.error('dist/ directory does not exist. Run npm run build first.');
  process.exit(1);
}

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

const files = walk('dist');
const mapFiles = files.filter((f) => f.endsWith('.map'));
const failures = [];

if (mapFiles.length > 0) {
  failures.push(`Sourcemap files found in dist/: ${mapFiles.join(', ')}`);
}

// Required forbidden literal scan across built text artifacts
const appLiteralChecks = [
  { label: 'localhost', re: /localhost/i },
  { label: '127.0.0.1', re: /127\.0\.0\.1/ },
  { label: '/Users/', re: /\/Users\// },
  { label: 'sourceMappingURL', re: /sourceMappingURL/ },
  { label: 'console.', re: /console\.(log|warn|error|info|debug)\s*\(/ },
  { label: 'TODO', re: /\bTODO\b/ },
  { label: 'secret', re: /\b(client_secret|app_secret|api_secret|TURNSTILE_SECRET|JWT_SECRET)\b/i },
  { label: 'token', re: /\b(auth_token|access_token|refresh_token|bearer_token|jwt_token)\b/i },
  { label: 'apikey', re: /\bapikey\b/i },
];

const vendorLiteralChecks = [
  { label: 'localhost-with-port-or-path', re: /localhost[:/]/i },
  { label: '127.0.0.1', re: /127\.0\.0\.1/ },
  { label: '/Users/', re: /\/Users\// },
  { label: 'sourceMappingURL', re: /sourceMappingURL/ },
  { label: 'console.', re: /console\.(log|warn|error|info|debug)\s*\(/ },
  { label: 'TODO', re: /\bTODO\b/ },
  { label: 'secret', re: /\b(client_secret|app_secret|api_secret|TURNSTILE_SECRET|JWT_SECRET)\b/i },
  { label: 'apikey', re: /\bapikey\b/i },
];

const textFiles = files.filter((f) => /\.(html|js|css|txt|xml)$/.test(f));

for (const file of textFiles) {
  const content = readFileSync(file, 'utf8');
  const isVendor = /\/(vendor|motion|validation)-[^/]+\.js$/.test(file);
  const checks = isVendor ? vendorLiteralChecks : appLiteralChecks;
  for (const { label, re } of checks) {
    if (re.test(content)) {
      failures.push(`Forbidden match [${label}] inside ${file}`);
    }
  }
  if (/(AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9._-]{20,})/.test(content)) {
    failures.push(`Potential leaked credential/token inside ${file}`);
  }
}

if (failures.length > 0) {
  console.error('DIST SCAN FAILED:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}

console.log(`dist/ scan passed cleanly (${textFiles.length} built assets checked, 0 sourcemaps, 0 leaks).`);
