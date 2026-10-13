import { chromium } from 'playwright';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const baseUrl = process.env.QA_URL ?? 'http://127.0.0.1:5173';
const outputRoot = resolve(process.env.QA_OUTPUT_DIR ?? 'qa');
const viewports = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
const results = { url: baseUrl, viewports: [], console: [], overflow: [], behavior: [] };

async function settleScroll(page, previousY, expectedDirection = 0) {
  const started = Date.now();
  let lastY = await page.evaluate(() => window.scrollY);
  let stableSamples = 0;
  let moved = Math.abs(lastY - previousY) > 1;
  let maxFrameDelta = 0;
  let unexpectedDirectionSamples = 0;
  while (Date.now() - started < 3000) {
    await page.waitForTimeout(70);
    const currentY = await page.evaluate(() => window.scrollY);
    const delta = currentY - lastY;
    maxFrameDelta = Math.max(maxFrameDelta, Math.abs(delta));
    if (expectedDirection && Math.abs(delta) > 1 && Math.sign(delta) !== expectedDirection) unexpectedDirectionSamples += 1;
    if (Math.abs(delta) < 1) stableSamples += 1;
    else {
      stableSamples = 0;
      moved = true;
    }
    lastY = currentY;
    if (stableSamples >= 3 && moved) break;
    if (stableSamples >= 6 && !moved) break;
  }
  return { y: lastY, maxFrameDelta, unexpectedDirectionSamples, moved };
}

async function getMetrics(page) {
  return page.evaluate(() => {
    const documentWidth = document.documentElement.scrollWidth;
    const bodyWidth = document.body.scrollWidth;
    const images = [...document.images];
    const loadedFamilies = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/['"]/g, ''));
    return {
      x: window.scrollX,
      y: window.scrollY,
      viewportWidth: window.innerWidth,
      documentWidth,
      bodyWidth,
      scrollHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
      fonts: document.fonts.status,
      dmSansAvailable: loadedFamilies.some((family) => family.includes('DM Sans')),
      displayFontAvailable: loadedFamilies.some((family) => family.includes('Bricolage Grotesque')),
      bodyFontFamily: getComputedStyle(document.body).fontFamily,
      imageCount: images.length,
      imagesLoaded: images.filter((image) => image.complete && image.naturalWidth > 0).length,
      imagesFailed: images.filter((image) => image.complete && image.naturalWidth === 0).length,
      pinSpacers: document.querySelectorAll('.pin-spacer').length,
      heroTop: document.querySelector('.hero')?.getBoundingClientRect().top ?? null,
      sunTop: document.querySelector('.hero-art')?.getBoundingClientRect().top ?? null,
      tractorLeft: document.querySelector('.hero-tractor')?.getBoundingClientRect().left ?? null,
      heroBgLoaded: Boolean(document.querySelector('.hero-bg-image')?.complete && document.querySelector('.hero-bg-image')?.naturalWidth > 0),
    };
  });
}

async function recordOverflow(page, viewport, step, y) {
  const metrics = await page.evaluate(() => ({
    viewportWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
  }));
  if (Math.max(metrics.documentWidth, metrics.bodyWidth) > metrics.viewportWidth) {
    results.overflow.push({ viewport, step, y, ...metrics });
  }
  return metrics;
}

async function captureStep(page, directory, viewport, step, stepLog) {
  const metrics = await getMetrics(page);
  await recordOverflow(page, viewport, step, metrics.y);
  const path = join(directory, `step-${String(step).padStart(2, '0')}.png`);
  await page.screenshot({ path, fullPage: false });
  stepLog.push({ step, y: Math.round(metrics.y), scrollHeight: metrics.scrollHeight, pinSpacers: metrics.pinSpacers, heroTop: metrics.heroTop, sunTop: metrics.sunTop, tractorLeft: metrics.tractorLeft, path });
}

for (const viewport of viewports) {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
  try {
    const directory = join(outputRoot, String(viewport.width));
    await rm(directory, { recursive: true, force: true });
    await mkdir(directory, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    const consoleEvents = [];
    let mainNavigations = 0;
    let lastFrameUrl = '';
    const baseOriginPath = new URL(baseUrl).origin + new URL(baseUrl).pathname;
    page.on('framenavigated', (frame) => {
      if (frame.parentFrame()) return;
      if (frame.url() === lastFrameUrl) return;
      lastFrameUrl = frame.url();
      const parsed = new URL(frame.url());
      if (parsed.origin + parsed.pathname !== baseOriginPath || !parsed.hash) {
        mainNavigations += 1;
        if (mainNavigations > 1) results.behavior.push({ viewport: viewport.width, type: 'unexpected-page-navigation', url: frame.url() });
      }
    });
    page.on('crash', () => results.behavior.push({ viewport: viewport.width, type: 'page-crash' }));
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        const entry = { viewport: viewport.width, type: message.type(), text: message.text() };
        consoleEvents.push(entry);
        results.console.push(entry);
      }
    });
    page.on('pageerror', (error) => {
      const entry = { viewport: viewport.width, type: 'pageerror', text: error.message };
      consoleEvents.push(entry);
      results.console.push(entry);
    });

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(80);
    await page.screenshot({ path: join(directory, 'loading-start.png'), fullPage: false });
    await page.locator('.preloader').waitFor({ state: 'hidden', timeout: 12000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(180);

    const stepLog = [];
    let step = 0;
    let sunScrollCheck = null;
    const initialMetrics = await getMetrics(page);
    await captureStep(page, directory, viewport.width, step, stepLog);
    let metrics = await getMetrics(page);
    const maxSteps = Math.ceil((metrics.scrollHeight - viewport.height) / 300) + 8;
    while (metrics.y < metrics.scrollHeight - viewport.height - 2 && step < maxSteps) {
      const previousY = metrics.y;
      await page.mouse.wheel(0, 300);
      const settled = await settleScroll(page, previousY, 1);
      metrics = await getMetrics(page);
      if (!settled.moved && metrics.y < metrics.scrollHeight - viewport.height - 2) {
        await page.waitForTimeout(250);
        await page.mouse.wheel(0, 300);
        await settleScroll(page, metrics.y, 1);
        metrics = await getMetrics(page);
      }
      step += 1;
      await captureStep(page, directory, viewport.width, step, stepLog);
      if (step === 1) {
        const firstScroll = await getMetrics(page);
        sunScrollCheck = {
          scrollY: Math.round(firstScroll.y),
          heroTop: Math.round(firstScroll.heroTop ?? 0),
          sunTop: Math.round(firstScroll.sunTop ?? 0),
          heroTopDelta: Math.round((firstScroll.heroTop ?? 0) - (initialMetrics.heroTop ?? 0)),
          sunTopDelta: Math.round((firstScroll.sunTop ?? 0) - (initialMetrics.sunTop ?? 0)),
        };
      }
      if (metrics.y <= previousY + 1 && metrics.y < metrics.scrollHeight - viewport.height - 2) {
        results.behavior.push({ viewport: viewport.width, type: 'scroll-stalled', step, y: metrics.y });
        break;
      }
    }

    const galleryScreenshots = [];
    if (viewport.width <= 780) {
      await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent('mie-scroll-to', { detail: { selector: '#products' } }));
      });
      await page.waitForTimeout(1400);
      await page.evaluate(() => {
        const section = document.querySelector('#products');
        if (section) window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top, behavior: 'instant' });
      });
      await page.waitForTimeout(250);
      const cardCount = await page.locator('.product-card').count();
      for (let index = 0; index < cardCount; index += 1) {
        await page.evaluate((cardIndex) => {
          const stage = document.querySelector('.catalog-viewport') ?? document.querySelector('.catalog-stage');
          const card = document.querySelectorAll('.product-card')[cardIndex];
          if (!stage || !card) return;
          const left = card.getBoundingClientRect().left - stage.getBoundingClientRect().left + stage.scrollLeft;
          stage.scrollTo({ left, behavior: 'instant' });
        }, index);
        await page.waitForFunction((cardIndex) => {
          const image = document.querySelectorAll('.product-card img')[cardIndex];
          return Boolean(image?.complete && image.naturalWidth > 0);
        }, index, { timeout: 5000 });
        await page.waitForTimeout(80);
        const path = join(directory, `gallery-${String(index + 1).padStart(2, '0')}.png`);
        await page.screenshot({ path, fullPage: false });
        galleryScreenshots.push(path);
        await recordOverflow(page, viewport.width, `gallery-${index + 1}`, await page.evaluate(() => window.scrollY));
      }
      await page.evaluate(() => {
        const stage = document.querySelector('.catalog-viewport') ?? document.querySelector('.catalog-stage');
        if (stage) stage.scrollTo({ left: 0, behavior: 'instant' });
        window.scrollTo({ top: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight), behavior: 'instant' });
      });
      await page.waitForTimeout(350);
    }

    await page.waitForTimeout(300);
    const bottomState = await page.evaluate(() => {
      const selectors = ['.catalog-stage', '.process-stage'];
      const pinned = selectors.map((selector) => {
        const element = document.querySelector(selector);
        const style = element ? getComputedStyle(element) : null;
        return {
          selector,
          exists: Boolean(element),
          position: style?.position ?? null,
          fixed: style?.position === 'fixed',
          spacer: Boolean(element?.parentElement?.classList.contains('pin-spacer')),
          top: element ? Math.round(element.getBoundingClientRect().top) : null,
        };
      });
      const reveals = [...document.querySelectorAll('[data-reveal]')];
      const wordmarkSpan = document.querySelector('.footer-wordmark span');
      return {
        y: window.scrollY,
        maxY: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - window.innerHeight,
        pinned,
        footerWordmarkClipPath: wordmarkSpan ? getComputedStyle(wordmarkSpan).clipPath : null,
        hiddenReveals: reveals.filter((element) => {
          const style = getComputedStyle(element);
          return style.visibility === 'hidden' || Number(style.opacity) < .98;
        }).length,
      };
    });
    const fixedPinsAtBottom = bottomState.pinned.filter((pin) => pin.fixed);
    if (fixedPinsAtBottom.length) results.behavior.push({ viewport: viewport.width, type: 'pinned-section-did-not-release', selectors: fixedPinsAtBottom.map((pin) => pin.selector) });
    if (bottomState.footerWordmarkClipPath && !bottomState.footerWordmarkClipPath.includes('0%')) {
      results.behavior.push({ viewport: viewport.width, type: 'footer-wordmark-incomplete-at-bottom', clipPath: bottomState.footerWordmarkClipPath });
    }

    // Exercise ScrollTrigger's automatic resize refresh after the lazy images and fonts have loaded.
    const beforeRefresh = await getMetrics(page);
    await page.setViewportSize({ width: viewport.width - 1, height: viewport.height });
    await page.waitForTimeout(120);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.waitForTimeout(450);
    const afterRefresh = await getMetrics(page);
    const refreshStability = {
      scrollYDelta: Math.round(afterRefresh.y - beforeRefresh.y),
      scrollHeightDelta: afterRefresh.scrollHeight - beforeRefresh.scrollHeight,
      loadedImagesDelta: afterRefresh.imagesLoaded - beforeRefresh.imagesLoaded,
      fontsLoaded: afterRefresh.fonts === 'loaded',
      allImagesLoaded: afterRefresh.imagesLoaded === afterRefresh.imageCount,
    };
    if (!refreshStability.fontsLoaded || !afterRefresh.dmSansAvailable || !afterRefresh.displayFontAvailable || afterRefresh.imagesFailed > 0) {
      results.behavior.push({ viewport: viewport.width, type: 'font-or-image-load-failure', ...refreshStability, dmSansAvailable: afterRefresh.dmSansAvailable, displayFontAvailable: afterRefresh.displayFontAvailable, bodyFontFamily: afterRefresh.bodyFontFamily, imagesFailed: afterRefresh.imagesFailed });
    }
    if (Math.abs(refreshStability.scrollYDelta) > 20 || Math.abs(refreshStability.scrollHeightDelta) > 40) {
      results.behavior.push({ viewport: viewport.width, type: 'layout-shift-after-refresh', ...refreshStability });
    }

    // Repeated direction changes expose scroll jumps and reveal animations that incorrectly replay.
    const directionChanges = [];
    for (const deltaY of [-300, 300, -300, 300]) {
      const beforeY = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, deltaY);
      const settled = await settleScroll(page, beforeY, Math.sign(deltaY));
      const afterY = await page.evaluate(() => window.scrollY);
      const sample = {
        deltaY,
        beforeY: Math.round(beforeY),
        afterY: Math.round(afterY),
        maxFrameDelta: Math.round(settled.maxFrameDelta),
        unexpectedDirectionSamples: settled.unexpectedDirectionSamples,
      };
      directionChanges.push(sample);
      if (settled.unexpectedDirectionSamples > 2 || Math.abs((afterY - beforeY) - deltaY) > 80) {
        results.behavior.push({ viewport: viewport.width, type: 'scroll-jitter', ...sample });
      }
    }
    const pinnedScrollChecks = [];
    for (const selector of ['.catalog-rail', '.process-scroll']) {
      const location = await page.evaluate((target) => {
        const element = document.querySelector(target);
        if (!element) return null;
        return Math.round(window.scrollY + element.getBoundingClientRect().top + element.clientHeight * .52);
      }, selector);
      if (location === null) continue;
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), location);
      await page.waitForTimeout(320);
      for (const deltaY of [-300, 300]) {
        const beforeY = await page.evaluate(() => window.scrollY);
        await page.mouse.wheel(0, deltaY);
        const settled = await settleScroll(page, beforeY, Math.sign(deltaY));
        const afterY = await page.evaluate(() => window.scrollY);
        const sample = {
          selector,
          deltaY,
          beforeY: Math.round(beforeY),
          afterY: Math.round(afterY),
          maxFrameDelta: Math.round(settled.maxFrameDelta),
          unexpectedDirectionSamples: settled.unexpectedDirectionSamples,
        };
        pinnedScrollChecks.push(sample);
        if (settled.unexpectedDirectionSamples > 2 || Math.abs((afterY - beforeY) - deltaY) > 80) {
          results.behavior.push({ viewport: viewport.width, type: 'pinned-scroll-jitter', ...sample });
        }
      }
    }
    // Scroll back up across the page to verify reveal animations do not replay/hide on scroll-back.
    let scrollBackReplayIssues = 0;
    for (let backStep = 0; backStep < 25; backStep += 1) {
      const currentY = await page.evaluate(() => window.scrollY);
      if (currentY <= 2) break;
      await page.mouse.wheel(0, -600);
      await settleScroll(page, currentY, -1);
      const hiddenCount = await page.evaluate(() => {
        const reveals = [...document.querySelectorAll('[data-reveal], [data-reveal-item]')];
        return reveals.filter((element) => {
          const rect = element.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return false;
          const style = getComputedStyle(element);
          return style.visibility === 'hidden' || Number(style.opacity) < 0.98;
        }).length;
      });
      if (hiddenCount > 0) scrollBackReplayIssues += hiddenCount;
    }
    if (scrollBackReplayIssues > 0) {
      results.behavior.push({ viewport: viewport.width, type: 'scroll-back-reveal-replay', count: scrollBackReplayIssues });
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
    const topState = await page.evaluate(() => {
      const reveals = [...document.querySelectorAll('[data-reveal]')];
      return {
        y: window.scrollY,
        hiddenReveals: reveals.filter((element) => {
          const style = getComputedStyle(element);
          return style.visibility === 'hidden' || Number(style.opacity) < .98;
        }).length,
        top: document.querySelector('#top')?.getBoundingClientRect().top ?? null,
      };
    });
    const finalMetrics = await getMetrics(page);
    if (!finalMetrics.heroBgLoaded) results.behavior.push({ viewport: viewport.width, type: 'hero-bg-image-not-loaded' });
    const tractorTravel = (await page.locator('.hero-tractor').count()) > 0
      ? await page.locator('.hero-tractor').evaluate((tractor) => {
        const animation = tractor.getAnimations()[0];
        const timing = animation?.effect?.getTiming();
        const duration = typeof timing?.duration === 'number' ? timing.duration : null;
        if (!animation || !duration) return null;
        const originalTime = animation.currentTime;
        animation.pause();
        animation.currentTime = duration * .1;
        const left = tractor.getBoundingClientRect().left;
        animation.currentTime = duration * .9;
        const right = tractor.getBoundingClientRect().left;
        animation.currentTime = originalTime;
        animation.play();
        return { left: Math.round(left), right: Math.round(right), movesLeftToRight: right > left + 10 };
      })
      : null;
    if (tractorTravel && !tractorTravel.movesLeftToRight) results.behavior.push({ viewport: viewport.width, type: 'tractor-does-not-travel-left-to-right', ...tractorTravel });
    if (sunScrollCheck && sunScrollCheck.sunTopDelta > -sunScrollCheck.scrollY * .3) {
      results.behavior.push({ viewport: viewport.width, type: 'hero-sun-appears-pinned-during-scroll', ...sunScrollCheck });
    }
    let mobileNavigation = null;
    if (await page.locator('.menu-toggle').isVisible()) {
      await page.locator('.menu-toggle').click();
      await page.waitForTimeout(120);
      const opened = await page.locator('.site-nav').evaluate((nav) => nav.classList.contains('menu-open'));
      await page.screenshot({ path: join(directory, 'menu-open.png'), fullPage: false });
      const productsLink = page.locator('.nav-links a[href="#products"]');
      const linkVisible = await productsLink.isVisible();
      if (linkVisible) await productsLink.click();
      await page.waitForTimeout(320);
      const closed = !(await page.locator('.site-nav').evaluate((nav) => nav.classList.contains('menu-open')));
      mobileNavigation = { opened, linkVisible, closed };
      if (!opened || !linkVisible || !closed) results.behavior.push({ viewport: viewport.width, type: 'mobile-navigation-failed', ...mobileNavigation });
    }

    await page.evaluate(() => document.querySelector('.product-card')?.click());
    await page.locator('.product-dialog[open]').waitFor({ state: 'visible', timeout: 2500 }).catch(() => {});
    const dialogOpened = await page.locator('.product-dialog').evaluate((dialog) => dialog.open);
    const dialogTitle = await page.locator('#product-dialog-title').textContent().catch(() => null);
    if (dialogOpened) {
      await page.waitForTimeout(120);
      await page.screenshot({ path: join(directory, 'dialog-open.png'), fullPage: false });
      await page.locator('.dialog-close').click();
    }
    if (!dialogOpened) results.behavior.push({ viewport: viewport.width, type: 'product-dialog-did-not-open' });
    const faqQuestion = page.locator('.faq-question').first();
    await faqQuestion.evaluate((button) => button.click());
    await page.waitForTimeout(100);
    const faqOpened = await faqQuestion.getAttribute('aria-expanded') === 'true';
    await faqQuestion.evaluate((button) => button.click());
    const faqClosed = await faqQuestion.getAttribute('aria-expanded') === 'false';
    if (!faqOpened || !faqClosed) results.behavior.push({ viewport: viewport.width, type: 'faq-accordion-failed', faqOpened, faqClosed });

    await page.locator('#enquiry').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const productSearch = page.locator('#product-search');
    await productSearch.click();
    await productSearch.fill('Chilli');
    await page.waitForTimeout(120);
    const filteredCount = await page.locator('.product-dropdown-item').count();
    await page.locator('.product-dropdown-item').first().click();
    await page.waitForTimeout(100);
    const selectedChips = await page.locator('.product-chip').count();
    await page.screenshot({ path: join(directory, 'dropdown-open.png'), fullPage: false });
    await page.locator('.product-dropdown-foot-actions .is-done').click();
    if (filteredCount !== 2 || selectedChips !== 1) {
      results.behavior.push({ viewport: viewport.width, type: 'product-dropdown-failed', filteredCount, selectedChips });
    }

    results.viewports.push({
      ...viewport,
      screenshots: stepLog,
      galleryScreenshots,
      loadingScreenshot: join(directory, 'loading-start.png'),
      bottomState,
      beforeRefresh,
      afterRefresh,
      directionChanges,
      pinnedScrollChecks,
      topState,
      finalMetrics,
      sunScrollCheck,
      tractorTravel,
      refreshStability,
      mobileNavigation,
      productDialog: { opened: dialogOpened, title: dialogTitle },
      faqAccordion: { opened: faqOpened, closed: faqClosed },
      consoleEvents,
      mainNavigations,
      scrollComplete: metrics.y >= metrics.scrollHeight - viewport.height - 2,
    });
    await context.close();
  } finally {
    await browser.close();
  }
}

await writeFile(join(outputRoot, 'run-results.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify({
  outputRoot,
  screenshots: results.viewports.map(({ width, screenshots }) => ({ width, count: screenshots.length })),
  consoleEvents: results.console.length,
  overflows: results.overflow.length,
  behaviorFlags: results.behavior.length,
}, null, 2));

if (results.overflow.length > 0 || results.console.some((entry) => entry.type === 'error' || entry.type === 'pageerror')) {
  process.exitCode = 1;
}
