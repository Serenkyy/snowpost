import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from 'playwright';

const root = path.resolve(import.meta.dirname, '..');
const target = process.argv[2] || 'file://' + path.join(root, 'dist/index.html');
const outDir = path.join(root, 'qa');
fs.mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568, mobile: true },
  { name: '375x667', width: 375, height: 667, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '430x932', width: 430, height: 932, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: false },
  { name: '1280x720', width: 1280, height: 720, mobile: false },
  { name: '1366x768', width: 1366, height: 768, mobile: false },
  { name: '1440x900', width: 1440, height: 900, mobile: false },
  { name: '1920x1080', width: 1920, height: 1080, mobile: false },
];

const CHROME_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

async function inspectNavAndLayout(page, cfg) {
  return page.evaluate(({ mobile, width }) => {
    const nav = document.querySelector('nav.route');
    const navRect = nav.getBoundingClientRect();
    const buttons = [...nav.querySelectorAll('button.route-stamp')];
    const items = buttons.map(btn => {
      const r = btn.getBoundingClientRect();
      const label = btn.querySelector('[data-copy]');
      const lr = label ? label.getBoundingClientRect() : r;
      const cs = getComputedStyle(btn);
      const clipped =
        btn.scrollWidth > btn.clientWidth + 2 ||
        btn.scrollHeight > btn.clientHeight + 2 ||
        lr.right > r.right + 1 ||
        lr.bottom > r.bottom + 1 ||
        lr.left < r.left - 1 ||
        lr.top < r.top - 1;
      return {
        id: btn.dataset.open,
        text: label ? label.textContent.trim() : btn.innerText.trim(),
        w: Math.round(r.width * 10) / 10,
        h: Math.round(r.height * 10) / 10,
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        fontSize: cs.fontSize,
        clipped,
      };
    });
    const rows = [...new Set(items.map(i => Math.round(i.top / 10)))].length;
    const greeting = document.querySelector('.greeting-block').getBoundingClientRect();
    const stage = document.querySelector('.world-stage').getBoundingClientRect();
    const midnight = document.querySelector('.midnight-line').getBoundingClientRect();
    const brand = document.querySelector('.brand-lockup').getBoundingClientRect();
    const utilities = document.querySelector('.utilities').getBoundingClientRect();

    return {
      lang: document.documentElement.lang,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      navWidth: Math.round(navRect.width),
      navTop: Math.round(navRect.top),
      navBottom: Math.round(navRect.bottom),
      rows,
      items,
      greeting: { top: Math.round(greeting.top), bottom: Math.round(greeting.bottom), left: Math.round(greeting.left), right: Math.round(greeting.right) },
      stage: { top: Math.round(stage.top), bottom: Math.round(stage.bottom), height: Math.round(stage.height) },
      topbarOverlap: !mobile && width >= 1024 && (greeting.top < Math.max(brand.bottom, utilities.bottom) && (greeting.left < brand.right + 8 || greeting.right > utilities.left - 8)),
      midnightNavOverlap: midnight.bottom > navRect.top + 2 && midnight.right > navRect.left && midnight.left < navRect.right,
    };
  }, cfg);
}

const summary = { viewports: {}, checks: {}, webkit: null, issues: [] };
const browser = await chromium.launch({ headless: true, args: CHROME_ARGS });

try {
  // 1) Multi-viewport layout checks reusing a single settled 3D page (fast + deterministic settled scale=1!)
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('requestfailed', r => errors.push(`requestfailed: ${r.url()}`));

    await page.goto(target);
    // Let the 3D diorama fully settle past entry animation (1.6s in world.js)
    await page.waitForTimeout(4500);

    for (const cfg of VIEWPORTS) {
      await page.setViewportSize({ width: cfg.width, height: cfg.height });
      await page.waitForTimeout(450);

      // Ensure ZH first
      if ((await page.evaluate(() => document.documentElement.lang)) !== 'zh-Hans') {
        await page.click('.language-toggle');
        await page.waitForTimeout(150);
      }
      const zhMetrics = await inspectNavAndLayout(page, cfg);
      if (['320x568', '375x667', '390x844', '768x1024', '1280x720', '1366x768', '1440x900', '1920x1080'].includes(cfg.name)) {
        await page.screenshot({ path: path.join(outDir, `ui-${cfg.name}-zh.png`) });
      }

      // Switch to EN
      await page.click('.language-toggle');
      await page.waitForTimeout(150);
      const enMetrics = await inspectNavAndLayout(page, cfg);
      if (['320x568', '390x844', '1440x900'].includes(cfg.name)) {
        await page.screenshot({ path: path.join(outDir, `ui-${cfg.name}-en.png`) });
      }

      for (const [langKey, m] of [['zh', zhMetrics], ['en', enMetrics]]) {
        assert.equal(m.overflowX, 0, `${cfg.name} (${langKey}) horizontal overflow: ${m.overflowX}`);
        assert.equal(m.items.length, 6, `${cfg.name} (${langKey}) expected 6 nav items, got ${m.items.length}`);
        if (cfg.width >= 1024) {
          assert.ok(m.navWidth <= 1050, `${cfg.name} (${langKey}) navWidth ${m.navWidth} > 1050`);
          assert.equal(m.rows, 1, `${cfg.name} (${langKey}) desktop nav should be 1 row`);
        }
        if (cfg.width <= 380) {
          assert.equal(m.rows, 2, `${cfg.name} (${langKey}) <=380px nav should be 3x2 (2 rows)`);
        }
        if (cfg.width === 390 || cfg.width === 430) {
          assert.equal(m.rows, 1, `${cfg.name} (${langKey}) 390/430 nav should be 6 cols (1 row)`);
        }
        for (const item of m.items) {
          if (item.w < 44 || item.h < 44) summary.issues.push(`${cfg.name} (${langKey}) nav ${item.id} too small: ${item.w}x${item.h}`);
          if (item.clipped) summary.issues.push(`${cfg.name} (${langKey}) nav ${item.id} ("${item.text}") clipped (${item.w}x${item.h})`);
        }
        if (m.topbarOverlap) summary.issues.push(`${cfg.name} (${langKey}) greeting overlaps topbar`);
        if (m.midnightNavOverlap) summary.issues.push(`${cfg.name} (${langKey}) midnight-line overlaps nav`);
        if (cfg.width >= 1024 && m.stage.top < m.greeting.bottom) {
          summary.issues.push(`${cfg.name} (${langKey}) world-stage top (${m.stage.top}) < greeting bottom (${m.greeting.bottom})`);
        }
      }

      if (cfg.name === '1440x900') {
        assert.equal(zhMetrics.items.find(i => i.id === 'pairs')?.text, '邮票配对');
        assert.equal(zhMetrics.items.find(i => i.id === 'dates')?.text, '周末扭蛋机');
        assert.equal(enMetrics.items.find(i => i.id === 'pairs')?.text, 'Stamp pairs');
        assert.equal(enMetrics.items.find(i => i.id === 'dates')?.text, 'Weekend lottery');
      }

      summary.viewports[cfg.name] = {
        zh: { overflowX: zhMetrics.overflowX, navWidth: zhMetrics.navWidth, rows: zhMetrics.rows, minW: Math.min(...zhMetrics.items.map(i => i.w)), minH: Math.min(...zhMetrics.items.map(i => i.h)), greetingBottom: zhMetrics.greeting.bottom, stageTop: zhMetrics.stage.top, stageBottom: zhMetrics.stage.bottom, navTop: zhMetrics.navTop },
        en: { overflowX: enMetrics.overflowX, navWidth: enMetrics.navWidth, rows: enMetrics.rows, minW: Math.min(...enMetrics.items.map(i => i.w)), minH: Math.min(...enMetrics.items.map(i => i.h)) },
      };
    }

    assert.equal(errors.length, 0, `Viewport loop errors: ${errors.join('; ')}`);

    // 2) Functional checks on same page (switch back to 1440x900 ZH)
    await page.setViewportSize({ width: 1440, height: 900 });
    if ((await page.evaluate(() => document.documentElement.lang)) !== 'zh-Hans') {
      await page.click('.language-toggle');
    }
    await page.waitForTimeout(200);

    // Pairs modal title ZH
    await page.click('[data-open="pairs"]');
    await page.waitForSelector('dialog.dialog-pairs[open]');
    const pairsTitleZh = (await page.textContent('dialog.dialog-pairs h2')).trim();
    assert.equal(pairsTitleZh, '冬日邮票配对');
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });

    // Dates modal in ZH: pull ticket, pin, close via button, verify cleanup
    await page.click('[data-open="dates"]');
    await page.waitForSelector('dialog.dialog-dates[open] .wkt-root[lang="zh-Hans"]');
    const datesTitleZh = (await page.textContent('dialog.dialog-dates h2')).trim();
    assert.equal(datesTitleZh, '周末扭蛋机');
    await page.click('.wkt-go');
    await page.waitForSelector('.wkt-tk', { timeout: 4000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(outDir, 'ui-dates-zh-1440.png') });
    await page.click('.wkt-pin');
    assert.equal((await page.textContent('.wkt-count')).trim(), '1');
    await page.click('[data-close]');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });
    assert.equal(await page.locator('.wkt-root').count(), 0, 'mountDates cleanup did not remove .wkt-root on close');

    // Switch to EN
    await page.click('.language-toggle');
    await page.waitForTimeout(150);

    // Pairs modal title EN
    await page.click('[data-open="pairs"]');
    await page.waitForSelector('dialog.dialog-pairs[open]');
    const pairsTitleEn = (await page.textContent('dialog.dialog-pairs h2')).trim();
    assert.equal(pairsTitleEn, 'Match the winter stamps');
    await page.click('[data-close]');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });

    // Dates modal in EN: pull ticket, close via ESC, verify cleanup
    await page.click('[data-open="dates"]');
    await page.waitForSelector('dialog.dialog-dates[open] .wkt-root[lang="en"]');
    const datesTitleEn = (await page.textContent('dialog.dialog-dates h2')).trim();
    assert.equal(datesTitleEn, 'Weekend lottery');
    await page.click('.wkt-go');
    await page.waitForSelector('.wkt-tk', { timeout: 4000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(outDir, 'ui-dates-en-1440.png') });
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });
    assert.equal(await page.locator('.wkt-root').count(), 0, 'mountDates cleanup did not remove .wkt-root on ESC');

    assert.equal(errors.length, 0, `Functional errors: ${errors.join('; ')}`);
    summary.checks.datesZhEnAndEscCleanup = { pass: true, pairsTitleZh, pairsTitleEn, datesTitleZh, datesTitleEn };
    await context.close();
  }

  // 3) Reduced motion check
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(target);
    await page.waitForTimeout(800);
    await page.click('[data-open="dates"]');
    await page.waitForSelector('dialog.dialog-dates[open] .wkt-root.wkt-still');
    const t0 = Date.now();
    await page.click('.wkt-go');
    await page.waitForSelector('.wkt-tk', { timeout: 600 });
    const elapsed = Date.now() - t0;
    await page.screenshot({ path: path.join(outDir, 'ui-dates-390-reduced.png') });
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });
    assert.equal(await page.locator('.wkt-root').count(), 0);
    assert.equal(errors.length, 0, `Reduced motion errors: ${errors.join('; ')}`);
    summary.checks.reducedMotion = { pass: true, ticketDrawMs: elapsed };
    await context.close();
  }

  // 4) Storage unavailable check
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new DOMException('Storage blocked', 'SecurityError'); },
      });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(target);
    await page.waitForTimeout(900);
    await page.click('[data-open="dates"]');
    await page.waitForSelector('dialog.dialog-dates[open] .wkt-root');
    await page.click('.wkt-go');
    await page.waitForSelector('.wkt-tk', { timeout: 4000 });
    await page.click('.wkt-pin');
    assert.equal((await page.textContent('.wkt-count')).trim(), '1');
    await page.click('[data-close]');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });

    await page.click('[data-open="wish"]');
    await page.fill('textarea', 'Warm winter weekends');
    await page.click('.fold-wish');
    await page.waitForTimeout(250);
    await page.click('[data-close]');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });

    assert.equal(errors.length, 0, `Storage blocked errors: ${errors.join('; ')}`);
    summary.checks.storageUnavailable = { pass: true };
    await context.close();
  }
} finally {
  await browser.close();
}

// 5) Real WebKit mobile check for iPhone 16 Pro Max (440x956)
{
  const wk = await webkit.launch({ headless: true });
  try {
    const context = await wk.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

    await page.goto(target);
    await page.waitForTimeout(3500);
    const metrics = await inspectNavAndLayout(page, { mobile: true, width: 440 });
    await page.screenshot({ path: path.join(outDir, 'ui-webkit-440.png') });

    await page.tap('[data-open="dates"]');
    await page.waitForSelector('dialog.dialog-dates[open] .wkt-root');
    await page.tap('.wkt-go');
    await page.waitForSelector('.wkt-tk', { timeout: 4500 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(outDir, 'ui-webkit-440-dates.png') });
    await page.tap('[data-close]');
    await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });
    const leftover = await page.locator('.wkt-root').count();

    assert.equal(errors.length, 0, `WebKit 440 errors: ${errors.join('; ')}`);
    assert.equal(metrics.overflowX, 0, `WebKit 440 overflowX: ${metrics.overflowX}`);
    assert.equal(metrics.items.length, 6);
    assert.equal(leftover, 0);
    for (const item of metrics.items) {
      if (item.w < 44 || item.h < 44) summary.issues.push(`WebKit 440 nav ${item.id} target too small: ${item.w}x${item.h}`);
      if (item.clipped) summary.issues.push(`WebKit 440 nav ${item.id} clipped`);
    }
    summary.webkit = {
      viewport: '440x956',
      overflowX: metrics.overflowX,
      rows: metrics.rows,
      minW: Math.min(...metrics.items.map(i => i.w)),
      minH: Math.min(...metrics.items.map(i => i.h)),
      navWidth: metrics.navWidth,
      cleanup: leftover === 0,
      errors,
    };
    await context.close();
  } finally {
    await wk.close();
  }
}

console.log(JSON.stringify(summary, null, 2));
if (summary.issues.length) {
  console.error('UI CHECK ISSUES:\n' + summary.issues.join('\n'));
  process.exit(1);
}
