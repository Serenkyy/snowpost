import { webkit, chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
const root = path.resolve(import.meta.dirname, '..');
const url = process.argv[2] || 'file://' + path.join(root, 'dist/index.html');
const out = path.join(root, 'qa'); fs.mkdirSync(out, { recursive: true });
const shots = [
  { engine: webkit, name: 'iphone-webkit', op: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } },
  { engine: chromium, name: 'huawei-chrome', op: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 } },
];
for (const shot of shots) {
  let browser;
  try {
    browser = await shot.engine.launch({ headless: true, args: shot.engine === chromium ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });
    const context = await browser.newContext(shot.op);
    const page = await context.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    await page.goto(url); await page.waitForTimeout(3200);
    const state = await page.evaluate(() => ({ webgl: !!document.querySelector('canvas')?.getContext('webgl2') || [...document.querySelectorAll('canvas')].length > 1, canvases: document.querySelectorAll('canvas').length, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, nav: [...document.querySelectorAll('nav button')].map(x => x.innerText), lang: document.documentElement.lang }));
    await page.screenshot({ path: path.join(out, `${shot.name}.png`) });
    console.log(shot.name, JSON.stringify(state), errors);
    await context.close();
  } catch (e) { console.log(shot.name, 'ERROR', e.message.split('\n')[0]); }
  finally { if (browser) await browser.close(); }
}
