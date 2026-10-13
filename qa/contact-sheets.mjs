import { chromium } from 'playwright';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve('qa');
const results = JSON.parse(await readFile(join(root, 'run-results.json'), 'utf8'));
const output = join(root, 'contacts');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of results.viewports) {
    const screenshots = [
      { path: viewport.loadingScreenshot, step: 'loading', y: 0 },
      ...viewport.screenshots,
      ...(viewport.galleryScreenshots ?? []).map((path, index) => ({ path, step: `gallery ${String(index + 1).padStart(2, '0')}`, y: 'horizontal' })),
    ];
    for (let offset = 0, pageNo = 0; offset < screenshots.length; offset += 20, pageNo += 1) {
      const entries = screenshots.slice(offset, offset + 20).map(({ path, step, y }) => `
        <figure><img src="${path.replaceAll('\\', '/').replace(/^qa\//, '../')}"><figcaption>${viewport.width}w · step ${String(step).padStart(2, '0')} · y=${y}</figcaption></figure>`).join('');
      const html = `<!doctype html><meta charset="utf-8"><style>
        *{box-sizing:border-box}body{margin:0;padding:16px;background:#090f22;color:#e9dfc5;font:14px system-ui}
        h1{margin:0 0 12px;font-size:17px;font-weight:600}main{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
        figure{margin:0;min-width:0}img{display:block;width:100%;height:auto;border:1px solid #576078}figcaption{padding:3px 1px 5px;color:#c5b989;font-size:11px}
      </style><h1>${viewport.width} × ${viewport.height} · screenshots ${offset + 1}–${Math.min(offset + 20, screenshots.length)}</h1><main>${entries}</main>`;
      const htmlPath = join(output, `${viewport.width}-${String(pageNo + 1).padStart(2, '0')}.html`);
      const imagePath = join(output, `${viewport.width}-${String(pageNo + 1).padStart(2, '0')}.png`);
      await writeFile(htmlPath, html);
      const page = await browser.newPage({ viewport: { width: 1400, height: 1500 } });
      await page.goto(pathToFileURL(htmlPath).href);
      await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
      await page.screenshot({ path: imagePath, fullPage: true });
      await page.close();
    }
  }
} finally {
  await browser.close();
}
console.log(`Created contact sheets in ${output}`);
