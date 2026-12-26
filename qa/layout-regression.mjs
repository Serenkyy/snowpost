import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright';

// Mobile layout regression guard for Snowpost.
// Usage: node qa/layout-regression.mjs [file:///path/to/dist/index.html]
// Runs against an isolated build; it never writes to dist/ or the repo.

const root = path.resolve(import.meta.dirname, '..');
const target = process.argv[2] || 'file://' + path.join(root, 'dist/index.html');
const CHROME_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568, mobile: true, rows: 2 },
  { name: '360x640', width: 360, height: 640, mobile: true, rows: 2 },
  { name: '375x667', width: 375, height: 667, mobile: true, rows: 2 },
  { name: '390x844', width: 390, height: 844, mobile: true, rows: 1 },
  { name: '430x932', width: 430, height: 932, mobile: true, rows: 1 },
  { name: '1440x900', width: 1440, height: 900, mobile: false, rows: 1 },
];

const rect = box => ({ left: box.left, right: box.right, top: box.top, bottom: box.bottom });
const overlap = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
const rounded = n => Math.round(n * 10) / 10;

async function ensureLanguage(page, lang) {
  const expected = lang === 'zh' ? 'zh-Hans' : 'en';
  if ((await page.evaluate(() => document.documentElement.lang)) !== expected) {
    await page.click('.language-toggle');
    await page.waitForTimeout(160);
  }
  assert.equal(await page.evaluate(() => document.documentElement.lang), expected, `Could not switch to ${lang}`);
}

async function homeMetrics(page) {
  return page.evaluate(() => {
    const box = el => {
      const b = el.getBoundingClientRect();
      return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
    };
    const nav = document.querySelector('nav.route');
    const midnight = document.querySelector('.midnight-line');
    const postmark = document.querySelector('.progress-postmark');
    const buttons = [...nav.querySelectorAll('button.route-stamp')];
    const items = buttons.map(btn => {
      const b = box(btn);
      const label = btn.querySelector('[data-copy]');
      const lb = label ? box(label) : b;
      const cs = getComputedStyle(btn);
      return {
        id: btn.dataset.open,
        rect: b,
        fontSize: parseFloat(cs.fontSize),
        text: label ? label.textContent.trim() : btn.innerText.trim(),
        clipped: btn.scrollWidth > btn.clientWidth + 1 || btn.scrollHeight > btn.clientHeight + 1
          || lb.right > b.right + 1 || lb.left < b.left - 1 || lb.bottom > b.bottom + 1 || lb.top < b.top - 1,
      };
    });
    // Count visible rows, tolerating sub-pixel rotation differences.
    const tops = items.map(i => i.rect.top).sort((a, b) => a - b);
    let rows = 0;
    let last = -Infinity;
    for (const top of tops) {
      if (top - last > 12) { rows += 1; last = top; }
    }
    return {
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      midnight: box(midnight),
      postmark: getComputedStyle(postmark).display === 'none' ? null : box(postmark),
      nav: box(nav),
      items,
      rows,
    };
  });
}

const browser = await chromium.launch({ headless: true, args: CHROME_ARGS });
const report = { target, viewports: {}, checks: {}, issues: [] };

try {
  for (const cfg of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: cfg.width, height: cfg.height },
      deviceScaleFactor: 1,
      isMobile: cfg.mobile,
      hasTouch: cfg.mobile,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
    page.on('console', message => { if (message.type() === 'error') errors.push(`console.error: ${message.text()}`); });
    await page.goto(target);
    await page.waitForTimeout(cfg.mobile ? 2800 : 3400);

    for (const lang of ['zh', 'en']) {
      await ensureLanguage(page, lang);
      const m = await homeMetrics(page);
      const key = `${cfg.name}-${lang}`;

      assert.equal(m.overflowX, 0, `${key}: horizontal overflow ${m.overflowX}px`);
      assert.equal(m.items.length, 6, `${key}: expected 6 nav items`);
      assert.equal(m.rows, cfg.rows, `${key}: expected ${cfg.rows} nav rows, got ${m.rows}`);
      assert.ok(!overlap(m.midnight, m.postmark), `${key}: midnight line overlaps progress postmark`);
      assert.ok(!overlap(m.midnight, m.nav), `${key}: midnight line overlaps nav`);
      assert.ok(!overlap(m.postmark, m.nav), `${key}: progress postmark overlaps nav`);

      for (const item of m.items) {
        assert.ok(!item.clipped, `${key}: nav item "${item.text}" is clipped`);
        assert.ok(item.rect.width >= 44 && item.rect.height >= 44, `${key}: nav item "${item.id}" target is smaller than 44px`);
        const minFont = item.id === 'keepsake' && cfg.width <= 340 ? 10.5 : 11;
        assert.ok(item.fontSize >= minFont, `${key}: nav item "${item.id}" font ${item.fontSize}px < ${minFont}px`);
        assert.ok(item.rect.left >= -0.5 && item.rect.right <= cfg.width + 0.5, `${key}: nav item "${item.id}" is outside the viewport`);
      }

      // Sticky close: the letter button must stay in the frame while the letter scrolls.
      await page.click('[data-open="letter"]');
      await page.waitForSelector('dialog.dialog-letter[open]');
      await page.waitForTimeout(220);
      const before = await page.evaluate(() => {
        const frame = document.querySelector('.dialog-frame');
        const close = document.querySelector('.dialog-close');
        const fb = frame.getBoundingClientRect();
        const cb = close.getBoundingClientRect();
        return { frame: fb.toJSON(), close: cb.toJSON(), scrollHeight: frame.scrollHeight, clientHeight: frame.clientHeight };
      });
      await page.evaluate(() => { const frame = document.querySelector('.dialog-frame'); frame.scrollTop = frame.scrollHeight; });
      await page.waitForTimeout(160);
      const after = await page.evaluate(() => {
        const frame = document.querySelector('.dialog-frame');
        const close = document.querySelector('.dialog-close');
        const fb = frame.getBoundingClientRect();
        const cb = close.getBoundingClientRect();
        return {
          frame: fb.toJSON(),
          close: cb.toJSON(),
          scrollTop: frame.scrollTop,
          visible: cb.top >= fb.top - 0.5 && cb.bottom <= fb.bottom + 0.5 && cb.left >= fb.left - 0.5 && cb.right <= fb.right + 0.5,
        };
      });
      assert.ok(before.scrollHeight > before.clientHeight, `${key}: letter should be scrollable at this size`);
      assert.ok(after.scrollTop > 0, `${key}: letter did not scroll`);
      assert.ok(after.visible, `${key}: close button scrolled out of the letter dialog`);
      const beforeOffset = before.close.top - before.frame.top;
      const afterOffset = after.close.top - after.frame.top;
      assert.ok(Math.abs(afterOffset - beforeOffset) < 1.5, `${key}: close button moved from ${rounded(beforeOffset)}px to ${rounded(afterOffset)}px from frame top`);
      assert.ok(beforeOffset >= 8 && beforeOffset <= 14, `${key}: close button sits ${rounded(beforeOffset)}px from frame top (expected ~11px)`);
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });

      // 320x568 Catch: controls must be visible without scrolling, and the win card must fit.
      if (cfg.name === '320x568') {
        await page.click('[data-open="catch"]');
        await page.waitForSelector('dialog.dialog-catch[open] .spg-root');
        await page.waitForTimeout(260);
        const catchInfo = await page.evaluate(() => {
          const box = el => {
            const b = el.getBoundingClientRect();
            return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
          };
          const frame = document.querySelector('.dialog-frame');
          const fb = frame.getBoundingClientRect();
          const controls = document.querySelector('.spg-controls');
          const cb = controls.getBoundingClientRect();
          const buttons = [...controls.querySelectorAll('button')].map(btn => {
            const b = btn.getBoundingClientRect();
            return { label: btn.getAttribute('aria-label'), width: b.width, height: b.height, inside: b.top >= fb.top - 0.5 && b.bottom <= fb.bottom + 0.5 };
          });
          return {
            frame: box(frame),
            frameScrollHeight: frame.scrollHeight,
            frameClientHeight: frame.clientHeight,
            controls: box(controls),
            controlsInside: cb.top >= fb.top - 0.5 && cb.bottom <= fb.bottom + 0.5 && cb.left >= fb.left - 0.5 && cb.right <= fb.right + 0.5,
            buttons,
          };
        });
        assert.ok(catchInfo.controlsInside, `${key}: catch controls are outside the visible dialog at 320x568`);
        assert.ok(catchInfo.frameScrollHeight <= catchInfo.frameClientHeight + 1, `${key}: catch dialog needs ${catchInfo.frameScrollHeight - catchInfo.frameClientHeight}px of scroll at 320x568`);
        assert.equal(catchInfo.buttons.length, 2, `${key}: expected two glide buttons`);
        for (const btn of catchInfo.buttons) {
          assert.ok(btn.inside, `${key}: catch button "${btn.label}" is outside the visible dialog`);
          assert.ok(btn.width >= 44 && btn.height >= 44, `${key}: catch button "${btn.label}" is too small (${btn.width}x${btn.height})`);
        }

        // Open the win overlay without playing through the game, then verify it is not clipped.
        const winInfo = await page.evaluate(async () => {
          const overlay = document.querySelector('.spg-win-overlay');
          const card = document.querySelector('.spg-win-card');
          card.style.transition = 'none';
          overlay.classList.add('spg-open');
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const box = el => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
          const stage = box(document.querySelector('.spg-stage'));
          const cardBox = box(card);
          return {
            stage,
            card: cardBox,
            inside: cardBox.top >= stage.top - 0.5 && cardBox.bottom <= stage.bottom + 0.5 && cardBox.left >= stage.left - 0.5 && cardBox.right <= stage.right + 0.5,
          };
        });
        assert.ok(winInfo.inside, `${key}: catch win card is clipped by the stage at 320x568`);
        report.checks[`catch-${key}`] = {
          frameScrollHeight: catchInfo.frameScrollHeight,
          frameClientHeight: catchInfo.frameClientHeight,
          controlsInside: catchInfo.controlsInside,
          winCardInsideStage: winInfo.inside,
        };
        await page.keyboard.press('Escape');
        await page.waitForSelector('dialog.postal-dialog[open]', { state: 'hidden' });
      }

      report.viewports[key] = {
        rows: m.rows,
        minFont: Math.min(...m.items.map(i => i.fontSize)),
        midnightTop: rounded(m.midnight.top),
        postmarkTop: m.postmark ? rounded(m.postmark.top) : null,
        navTop: rounded(m.nav.top),
        closeOffset: rounded(beforeOffset),
        errors,
      };
      assert.equal(errors.length, 0, `${key}: page errors: ${errors.join('; ')}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify(report, null, 2));
if (report.issues.length) {
  console.error('LAYOUT REGRESSION ISSUES:\n' + report.issues.join('\n'));
  process.exit(1);
}
