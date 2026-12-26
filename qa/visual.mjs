import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
const root = path.resolve(import.meta.dirname, '..');
const target = process.argv[2] || 'file://' + path.join(root, 'dist/index.html');
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const shots = path.join(root, 'proofs'); fs.mkdirSync(shots, { recursive: true });
for (const cfg of [{ name: 'wide', width: 1440, height: 900 }, { name: 'phone', width: 390, height: 844 }]) {
  const context = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', r => errors.push(r.url()));
  await page.goto(target); await page.waitForTimeout(4500);
  console.log(cfg.name, await page.evaluate(() => ({ title: document.title, nav: [...document.querySelectorAll('nav button')].map(x => x.innerText), canvas: [...document.querySelectorAll('canvas')].map(c => ({ w: c.width, h: c.height, rect: c.getBoundingClientRect().toJSON() })), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth })));
  await page.screenshot({ path: path.join(shots, `screen-${cfg.name}.png`) });
  console.log(cfg.name, errors);
  await context.close();
}
await browser.close();
