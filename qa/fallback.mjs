import { chromium } from 'playwright';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => {
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
    if (type === 'webgl2' || type === 'webgl') return null;
    return real.call(this, type, ...rest);
  };
});
await page.goto('file://' + path.join(root, 'dist/index.html'));
await page.waitForTimeout(1200);
const info = await page.evaluate(() => ({ canvas: document.querySelectorAll('.world-host canvas').length, fallback: !document.querySelector('.fallback-wrap').hidden, img: getComputedStyle(document.querySelector('.fallback-island')).getPropertyValue('--island-image').length, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
await page.screenshot({ path: path.join(root, 'qa/fallback-home.png') });
await page.click('.fallback-pet');
await page.waitForTimeout(300);
const pet = await page.evaluate(() => document.querySelector('.speech-note').textContent);
await page.click('[data-open]');
await page.waitForTimeout(500);
const letter = await page.evaluate(() => ({ open: document.querySelector('dialog').open, title: document.querySelector('.dialog-heading h2')?.textContent }));
await page.screenshot({ path: path.join(root, 'qa/fallback-phone.png') });
console.log(JSON.stringify({ info, pet, letter, errors }, null, 2));
await browser.close();
