import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import http from 'node:http';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const DIST_DIR = resolve('dist');
if (!existsSync(DIST_DIR)) {
  console.error('dist/ directory missing. Build first.');
  process.exit(1);
}

// Check zero .map files in dist/
function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
if (walk(DIST_DIR).some((f) => f.endsWith('.map'))) {
  console.error('Sourcemap .map file found in dist/');
  process.exit(1);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const headersRaw = readFileSync('public/_headers', 'utf8');
const cspMatch = headersRaw.match(/Content-Security-Policy:\s*(.+)/);
const cspHeader = cspMatch ? cspMatch[1].replace(/;\s*upgrade-insecure-requests\b/i, '') : "default-src 'self'";

const server = http.createServer((req, res) => {
  const reqPath = new URL(req.url || '/', 'http://127.0.0.1').pathname;
  let filePath = join(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath);
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = extname(reqPath) ? '' : join(DIST_DIR, 'index.html');
  }

  res.setHeader('Content-Security-Policy', cspHeader);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');

  if (!filePath || !existsSync(filePath)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[extname(filePath)] || 'application/octet-stream');
  res.end(readFileSync(filePath));
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ headless: true });
const failures = [];

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const consoleMessages = [];
  const pageErrors = [];
  const cspViolations = [];
  const externalRequests = [];

  page.on('console', (msg) => {
    consoleMessages.push(`${msg.type()}: ${msg.text()}`);
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(baseUrl) && !url.startsWith('data:') && !url.startsWith('blob:') && !url.startsWith('mailto:')) {
      externalRequests.push(url);
    }
  });
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspViolations.push(`${e.violatedDirective}:${e.blockedURI}`);
    });
  });

  // 1. Test every route loads cleanly
  const routes = [
    ['/', 'Manikanta'],
    ['/legal', 'Company & Legal Information'],
    ['/privacy-policy', 'Privacy Policy'],
    ['/terms', 'Terms of Use & Trade Disclaimer'],
    ['/trade-terms', 'Terms of Use & Trade Disclaimer'],
    ['/accessibility', 'Accessibility Statement'],
    ['/forbidden', 'Access restricted.'],
    ['/500', 'Something went wrong.'],
    ['/maintenance', 'Scheduled update in progress.'],
  ];

  for (const [route, expectedHeading] of routes) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    if (route === '/') {
      await page.locator('.preloader').waitFor({ state: 'hidden', timeout: 8000 });
    }
    const h1Text = await page.locator('h1').first().textContent();
    if (!h1Text?.includes(expectedHeading)) {
      failures.push(`Route ${route} heading mismatch: got "${h1Text}", expected "${expectedHeading}"`);
    }
  }

  // 2. Test 404 for random URL
  await page.goto(`${baseUrl}/random-unknown-route-94821`, { waitUntil: 'networkidle' });
  const h1404 = await page.locator('h1').first().textContent();
  if (!h1404?.includes('Page not found')) {
    failures.push(`404 fallback failed for random URL: got "${h1404}"`);
  }

  // 3. Test section ErrorBoundary without blanking rest of page (isolated context since React logs caught throws)
  const errPage = await context.newPage();
  await errPage.goto(`${baseUrl}/?sectionError=why`, { waitUntil: 'networkidle' });
  await errPage.locator('.preloader').waitFor({ state: 'hidden', timeout: 8000 });
  const heroVisible = await errPage.locator('#hero-title').isVisible();
  const sectionFallbackVisible = await errPage.locator('.section-error').isVisible();
  if (!heroVisible || !sectionFallbackVisible) {
    failures.push(`Section ErrorBoundary check failed: heroVisible=${heroVisible}, sectionFallbackVisible=${sectionFallbackVisible}`);
  }
  await errPage.locator('.section-error button').evaluate((btn) => btn.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await errPage.waitForTimeout(120);
  await errPage.locator('.section-error button').click();
  await errPage.waitForTimeout(150);
  const whyRecovered = await errPage.locator('#why-title').isVisible();
  if (!whyRecovered) {
    failures.push('Section ErrorBoundary retry did not recover Why MIE section');
  }
  await errPage.close();

  // 4. Test form validation, honeypot, encoding, and client rate limit
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('.preloader').waitFor({ state: 'hidden', timeout: 8000 });
  await page.locator('#enquiry').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);

  // Empty submit -> validation message
  await page.locator('.quote-form button[type="submit"]').click();
  const emptyErr = await page.locator('.form-error').textContent();
  if (!emptyErr || emptyErr.trim().length < 5) {
    failures.push('Quote form empty submit did not show validation error');
  }

  // Fill fields + honeypot -> rejected
  await page.fill('#company', '<b>Test</b> Corp\r\nInject');
  await page.fill('#country', 'India');
  await page.fill('#enquiry-email', 'buyer@test.com');
  await page.fill('#enquiry-phone', '+91 9876543210');
  await page.locator('#product-search').click();
  await page.locator('.product-dropdown-item').first().click();
  await page.locator('.product-dropdown-foot-actions .is-done').click();
  await page.fill('#quantity', '2 x 20 ft');
  await page.fill('#company-website', 'https://spam.example');
  await page.locator('.quote-form button[type="submit"]').click();
  const hpErr = await page.locator('.form-error').textContent();
  if (!hpErr?.includes('Automated submission rejected')) {
    failures.push(`Honeypot failed to block bot submission: got "${hpErr}"`);
  }

  // Clear honeypot -> valid sanitized submit
  await page.fill('#company-website', '');
  // Intercept mailto navigation in browser so page stays active
  await page.route('mailto:**', (route) => route.abort());
  await page.locator('.quote-form button[type="submit"]').click();
  await page.locator('.form-success.is-visible').waitFor({ state: 'visible', timeout: 5000 });
  const fallbackLinks = await page.locator('.form-fallback-links a').all();
  const mailtoHref = await fallbackLinks[0].getAttribute('href');
  const waHref = await fallbackLinks[1].getAttribute('href');

  if (!mailtoHref?.startsWith('mailto:info@manikantainternationalexim.com?subject=')) {
    failures.push(`Invalid mailto URL: ${mailtoHref}`);
  }
  if (mailtoHref?.includes('<b>') || mailtoHref?.includes('%0D') || mailtoHref?.includes('Inject') === false) {
    failures.push(`Unsanitized/unencoded mailto href: ${mailtoHref}`);
  }
  if (!waHref?.startsWith('https://wa.me/917382474688?text=')) {
    failures.push(`Invalid WhatsApp URL: ${waHref}`);
  }

  // Rapid re-submit -> 30s rate limit message
  await page.locator('.quote-form button[type="submit"]').click();
  const rateErr = await page.locator('.form-error').textContent();
  if (!rateErr?.includes('Please wait')) {
    failures.push(`Client rate limiter did not engage: got "${rateErr}"`);
  }

  cspViolations.push(...(await page.evaluate(() => window.__cspViolations || [])));

  if (consoleMessages.length > 0) failures.push(`Console output in production: ${consoleMessages.join(' | ')}`);
  if (pageErrors.length > 0) failures.push(`Page errors: ${pageErrors.join(' | ')}`);
  if (cspViolations.length > 0) failures.push(`CSP violations: ${cspViolations.join(' | ')}`);
  if (externalRequests.length > 0) failures.push(`External third-party requests detected: ${externalRequests.join(' | ')}`);

  await context.close();
} finally {
  await browser.close();
  server.close();
}

if (failures.length > 0) {
  console.error('E2E TESTS FAILED:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}

console.log('E2E suite passed: all routes, 404, error boundary, honeypot, sanitization, encoding, rate limit, CSP, 0 console output, 0 external requests.');
