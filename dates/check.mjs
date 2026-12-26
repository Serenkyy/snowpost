// Validation + screenshot runner for dates.js / dates.css.
// Run: node check.mjs     (serves this folder on 127.0.0.1, drives Chromium via the parent's playwright)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(here, '..', 'node_modules', 'playwright'));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const f = path.join(here, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'harness.html');
  if (!f.startsWith(here) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nope'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/harness.html`;

const shots = path.join(here, 'screens');
fs.mkdirSync(path.join(shots, 'tickets'), { recursive: true });

let pass = 0, fail = 0;
const results = [];
const ok = (cond, name, extra = '') => {
  (cond ? pass++ : fail++);
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
};

const browser = await chromium.launch();

async function open(opts = {}) {
  const { zh = false, reduced = false, cw = 334, scale = 2, nostorage = false, vw = Math.max(390, cw + 56), ctx: given } = opts;
  const context = given || (await browser.newContext({ viewport: { width: vw, height: 844 }, deviceScaleFactor: scale, hasTouch: true, isMobile: false, reducedMotion: 'no-preference' }));
  if (nostorage) await context.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  await page.goto(`${base}?zh=${zh ? 1 : 0}&reduced=${reduced ? 1 : 0}&w=${cw + 28}`);
  await page.waitForSelector('.wkt-root');
  return { page, context, errors };
}
const waitIdle = (page) => page.waitForFunction(() => document.querySelector('.wkt-go')?.getAttribute('aria-disabled') === 'false', null, { timeout: 8000 });
const tid = (page) => page.evaluate(() => document.querySelector('.wkt-tk-wrap')?.dataset.wktId || null);

/* ============ A. static checks ============ */
const js = fs.readFileSync(path.join(here, 'dates.js'), 'utf8');
const css = fs.readFileSync(path.join(here, 'dates.css'), 'utf8');
ok(!/^\s*import\s/m.test(js) && !/\bimport\s*\(/.test(js) && !/require\(/.test(js), 'dates.js has no imports');
ok(/export function mountDates\(root, opts = \{\}\)/.test(js) && (js.match(/^export /gm) || []).length === 1, 'single named export: mountDates(root, {zh, reduced, sound})');
ok(!/https?:\/\//.test(js.replace(/xmlns|w3\.org/g, '')) && !/fetch\(|XMLHttpRequest|<audio|new Audio|AudioContext/.test(js), 'no network / audio / external URLs in JS');
ok(!/\bwindow\.\w+\s*=|globalThis\.\w+\s*=|document\.head|createElement\('style'\)/.test(js), 'no global writes / injected styles in JS');
ok(!/url\(\s*['"]?https?:/.test(css) && !/@import|@font-face/.test(css), 'CSS has no @import / @font-face / remote urls');

/* ============ B. selector + keyframe prefix check (in browser CSSOM) ============ */
{
  const { page } = await open({});
  const bad = await page.evaluate(() => {
    const out = [];
    const sheet = [...document.styleSheets].find((s) => s.href && s.href.endsWith('dates.css'));
    const walk = (rules) => {
      for (const r of rules) {
        if (r.type === CSSRule.STYLE_RULE) {
          r.selectorText.split(',').forEach((sel) => { if (!/^\s*\.wkt-/.test(sel)) out.push(sel.trim()); });
        } else if (r.type === CSSRule.KEYFRAMES_RULE) { if (!r.name.startsWith('wkt-')) out.push('@keyframes ' + r.name); }
        else if (r.cssRules) walk(r.cssRules);
      }
    };
    walk(sheet.cssRules);
    const vars = [];
    sheet.cssRules && [...sheet.cssRules].forEach((r) => { if (r.style) for (const p of r.style) if (p.startsWith('--') && !p.startsWith('--wkt-')) vars.push(p); });
    return { out, vars, n: sheet.cssRules.length };
  });
  ok(bad.out.length === 0, `all ${bad.n} CSS rules/selectors/keyframes are wkt- prefixed`, bad.out.join(' | '));
  ok(bad.vars.length === 0, 'all custom properties are --wkt-*', bad.vars.join(','));
  await page.context().close();
}

/* ============ C. layout matrix ============ */
const widths = [274, 300, 334, 390, 440];
for (const zh of [false, true]) {
  for (const cw of widths) {
    const tag = `${zh ? 'zh' : 'en'} @${cw}px`;
    const { page, context, errors } = await open({ zh, cw });
    const m0 = await page.evaluate(() => {
      const r = document.querySelector('.wkt-root').getBoundingClientRect();
      const btns = [...document.querySelectorAll('.wkt-root button')].map((b) => { const q = b.getBoundingClientRect(); return { c: b.className, w: q.width, h: q.height }; });
      const hint = document.querySelector('.wkt-hint');
      return { w: r.width, h: r.height, sw: document.querySelector('.wkt-root').scrollWidth, cw: document.querySelector('.wkt-root').clientWidth, btns, hint: !!hint && getComputedStyle(hint).display !== 'none', go: document.querySelector('.wkt-go-txt').textContent };
    });
    ok(Math.abs(m0.w - cw) < 1, `${tag}: root width equals content width`, `${m0.w}`);
    ok(m0.h <= 465, `${tag}: initial height ≤ 465`, `${m0.h.toFixed(1)}px`);
    ok(m0.sw <= m0.cw, `${tag}: no horizontal overflow`);
    ok(m0.btns.every((b) => b.w >= 44 && b.h >= 44), `${tag}: all buttons ≥ 44×44`, m0.btns.map((b) => `${b.c.replace('wkt-', '')}:${Math.round(b.w)}x${Math.round(b.h)}`).join(' '));
    ok(m0.hint, `${tag}: pull hint visible initially`);
    // draw every ticket (reduced is off → real animation once, then fast path through repeated clicks)
    await page.click('.wkt-go');
    await page.waitForSelector('.wkt-tk-wrap');
    await waitIdle(page);
    const first = await tid(page);
    await page.click('.wkt-go'); await page.waitForTimeout(300); await waitIdle(page);
    ok((await tid(page)) !== first, `${tag}: animated second draw gives a different ticket`);
    const m1 = await page.evaluate(() => {
      const r = document.querySelector('.wkt-root').getBoundingClientRect();
      const tk = document.querySelector('.wkt-tk'), main = document.querySelector('.wkt-tk-main');
      return { h: r.height, over: main.scrollHeight - main.clientHeight, tkh: tk.getBoundingClientRect().height };
    });
    ok(m1.h <= 465, `${tag}: height with ticket ≤ 465`, `${m1.h.toFixed(1)}px`);
    ok(m1.over <= 0, `${tag}: ticket text fits (last ticket)`, `overflow ${m1.over}`);
    ok(errors.length === 0, `${tag}: no console errors/warnings`, errors.join(' | '));
    await context.close();
  }
}

/* ============ D. text fit for every ticket, both languages, narrowest + widest ============ */
for (const zh of [false, true]) {
  for (const cw of [274, 440]) {
    const { page, context } = await open({ zh, cw, reduced: true });
    const fit = [];
    for (let i = 0; i < 12; i++) {
      await page.click('.wkt-go');
      const r = await page.evaluate(() => {
        const main = document.querySelector('.wkt-tk-main'), id = document.querySelector('.wkt-tk-wrap').dataset.wktId;
        const body = document.querySelector('.wkt-tk-body').getBoundingClientRect(), tk = document.querySelector('.wkt-tk').getBoundingClientRect();
        return { id, over: main.scrollHeight - main.clientHeight, slack: Math.round(tk.bottom - body.bottom) };
      });
      fit.push(r);
    }
    ok(fit.every((f) => f.over <= 0), `${zh ? 'zh' : 'en'} @${cw}: all 12 ticket texts fit inside the ticket`, fit.map((f) => `${f.id}:${f.slack}`).join(' '));
    await context.close();
  }
}

/* ============ E. cycle w/o repeats, illustrations unique, persistence, sound ============ */
{
  const { page, context, errors } = await open({ reduced: true });
  const seq = [], art = new Map();
  for (let i = 0; i < 36; i++) {
    await page.click('.wkt-go');
    const id = await tid(page);
    seq.push(id);
    if (!art.has(id)) art.set(id, await page.evaluate(() => document.querySelector('.wkt-tk-art').innerHTML));
    if (i === 6) {
      // reload mid-cycle: deck position must persist
    }
  }
  const windows = [0, 12, 24].map((s) => new Set(seq.slice(s, s + 12)).size);
  ok(windows.every((n) => n === 12), 'three consecutive 12-draw cycles each contain all 12 tickets exactly once', windows.join(','));
  ok(seq.every((id, i) => i === 0 || id !== seq[i - 1]), 'never the same ticket twice in a row (incl. across cycle boundary)');
  const arts = [...art.values()];
  ok(art.size === 12 && new Set(arts).size === 12 && arts.every((a) => a.length > 1400), 'each ticket has its own detailed illustration', arts.map((a) => a.length).join(','));
  const snd = await page.evaluate(() => window.__sounds);
  ok(snd.length > 0 && snd.every((k) => k === 'tap' || k === 'good') && snd.includes('tap') && snd.includes('good'), 'sound() only receives "tap" or "good"', [...new Set(snd)].join(','));
  ok(errors.length === 0, 'reduced draw run: no console errors', errors.join('|'));
  await context.close();
}
{
  // persistence across reloads without repeats: draw 5, reload, draw 7 → 12 unique
  const { page, context } = await open({ reduced: true });
  const seq = [];
  for (let i = 0; i < 5; i++) { await page.click('.wkt-go'); seq.push(await tid(page)); }
  await page.reload(); await page.waitForSelector('.wkt-root');
  for (let i = 0; i < 7; i++) { await page.click('.wkt-go'); seq.push(await tid(page)); }
  ok(new Set(seq).size === 12, 'deck position persists across reloads (5 + reload + 7 = 12 unique)', seq.join(','));
  await context.close();
}

/* ============ F. pinning + revisit, storage on/off ============ */
for (const nostorage of [false, true]) {
  const { page, context, errors } = await open({ reduced: true, nostorage });
  await page.click('.wkt-go');
  const a = await tid(page);
  await page.click('.wkt-pin');
  const p1 = await page.getAttribute('.wkt-pin', 'aria-pressed');
  await page.click('.wkt-go'); const b = await tid(page);
  await page.click('.wkt-pin');
  await page.click('.wkt-go');
  await page.click('.wkt-box');
  const chips = await page.$$eval('.wkt-chip', (c) => c.map((x) => x.dataset.wktId));
  ok(p1 === 'true' && chips.length === 2 && chips.includes(a) && chips.includes(b), `${nostorage ? 'storage blocked' : 'storage ok'}: pin two tickets, both appear in saved view`, chips.join(','));
  const chipSize = await page.$eval('.wkt-chip', (c) => { const r = c.getBoundingClientRect(); return [r.width, r.height]; });
  ok(chipSize[0] >= 44 && chipSize[1] >= 44, `${nostorage ? 'storage blocked' : 'storage ok'}: saved chips ≥ 44px`, chipSize.map(Math.round).join('x'));
  await page.click(`.wkt-chip[data-wkt-id="${a}"]`);
  ok((await tid(page)) === a && (await page.getAttribute('.wkt-pin', 'aria-pressed')) === 'true', `${nostorage ? 'storage blocked' : 'storage ok'}: tapping a pinned chip revisits that ticket`);
  await page.click('.wkt-pin');
  ok((await page.getAttribute('.wkt-pin', 'aria-pressed')) === 'false' && (await page.textContent('.wkt-count')) === '1', `${nostorage ? 'storage blocked' : 'storage ok'}: unpin works, badge updates`);
  await page.click('.wkt-pin');
  if (!nostorage) {
    await page.reload(); await page.waitForSelector('.wkt-root');
    ok((await page.textContent('.wkt-count')) === '2', 'pins survive a reload');
    await page.click('.wkt-box');
    ok((await page.$$('.wkt-chip')).length === 2, 'saved view after reload lists pinned tickets');
    await page.screenshot({ path: path.join(shots, 'saved-view-en-390.png') });
  } else {
    ok(errors.length === 0, 'storage blocked: no console errors / exceptions', errors.join('|'));
  }
  await context.close();
}

/* ============ G. keyboard, focus, reduced motion, cleanup ============ */
{
  const { page, context } = await open({ reduced: true });
  await page.keyboard.press('Tab'); // modal close button
  await page.keyboard.press('Tab'); // lever button (inside stage)
  const f1 = await page.evaluate(() => document.activeElement.className);
  await page.keyboard.press('Tab');
  const f2 = await page.evaluate(() => document.activeElement.className);
  await page.keyboard.press('Enter');
  const got = await tid(page);
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle + ' ' + s.outlineWidth; });
  ok(f1.includes('wkt-lever-btn') && f2.includes('wkt-go'), 'keyboard tab order reaches lever then labelled button', `${f1} → ${f2}`);
  ok(!!got, 'Enter on the labelled button dispenses a ticket');
  ok(/solid 3px/.test(ring), 'visible focus ring on keyboard focus', ring);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  ok((await page.getAttribute('.wkt-pin', 'aria-pressed')) === 'true', 'Space on the heart pins the ticket');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); // saved box
  ok((await page.$$('.wkt-chip')).length === 1, 'keyboard opens the pinned tray');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  ok((await tid(page)) === got && (await page.evaluate(() => document.activeElement.className)).includes('wkt-pin'), 'keyboard: chip returns to the pinned ticket and focus lands on the heart');
  await page.waitForTimeout(150);
  const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  ok(anims === 0, 'reduced=true: zero running animations/transitions', String(anims));
  const live = await page.textContent('.wkt-sr');
  ok(live.length > 0, 'status live region announces results', live);
  // cleanup + no globals
  const keysEq = await page.evaluate(() => {
    const snap = () => Object.getOwnPropertyNames(window).sort().join(',');
    window.__cleanup();
    const before = snap();
    const left0 = document.querySelectorAll('#h-root *').length;
    window.__mount(); window.__cleanup();
    return { same: before === snap(), left0, left: document.querySelectorAll('#h-root *').length, wkt: document.querySelectorAll('[class*="wkt-"]').length };
  });
  ok(keysEq.same, 'mount + cleanup leaves no window globals');
  ok(keysEq.left0 === 0 && keysEq.left === 0 && keysEq.wkt === 0, 'cleanup removes every node');
  await context.close();
}
{
  // cleanup mid-animation: timers cancelled, no late errors
  const { page, context, errors } = await open({});
  await page.click('.wkt-go');
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__cleanup());
  await page.waitForTimeout(2600);
  ok(errors.length === 0 && (await page.evaluate(() => document.querySelectorAll('.wkt-p,.wkt-root').length)) === 0, 'cleanup during animation: no stray nodes or errors', errors.join('|'));
  await context.close();
}
{
  // prefers-reduced-motion media (parent passes reduced:false but OS says reduce)
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const { page } = await open({ ctx: context });
  await page.click('.wkt-go');
  await page.waitForSelector('.wkt-tk-wrap');
  const t0 = Date.now();
  await waitIdle(page);
  const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  ok(Date.now() - t0 < 300 && anims === 0, 'OS prefers-reduced-motion is honoured even when reduced=false', `${anims} running`);
  await context.close();
}

/* ============ H. screenshots ============ */
{
  // phone, EN, full sequence
  const { page, context } = await open({ cw: 334 });
  await page.screenshot({ path: path.join(shots, '01-initial-en-390.png') });
  await page.click('.wkt-go');
  await page.waitForTimeout(450); await page.screenshot({ path: path.join(shots, '02-pulling-en-390.png') });
  await page.waitForTimeout(650); await page.screenshot({ path: path.join(shots, '03-printing-en-390.png') });
  await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, '04-landing-en-390.png') });
  await waitIdle(page); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(shots, '05-ticket-en-390.png') });
  await page.click('.wkt-pin'); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(shots, '06-pinned-en-390.png') });
  await context.close();
}
{
  const { page, context } = await open({ cw: 334, zh: true });
  await page.screenshot({ path: path.join(shots, '07-initial-zh-390.png') });
  await page.click('.wkt-go'); await page.waitForSelector('.wkt-tk-wrap'); await waitIdle(page); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(shots, '08-ticket-zh-390.png') });
  await context.close();
}
for (const [cw, zh] of [[274, false], [274, true], [440, false]]) {
  const { page, context } = await open({ cw, zh });
  await page.click('.wkt-go'); await page.waitForSelector('.wkt-tk-wrap'); await waitIdle(page); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(shots, `09-ticket-${zh ? 'zh' : 'en'}-content${cw}.png`) });
  await context.close();
}
for (const zh of [false, true]) {
  const { page, context } = await open({ reduced: true, zh, cw: 334 });
  for (let i = 0; i < 12; i++) {
    await page.click('.wkt-go');
    const id = await tid(page);
    await (await page.$('.wkt-tray')).screenshot({ path: path.join(shots, 'tickets', `${String(i + 1).padStart(2, '0')}-${id}-${zh ? 'zh' : 'en'}.png`) });
  }
  await context.close();
}
{
  const { page, context } = await open({ reduced: true, cw: 334 });
  await (await page.$('.wkt-stage')).screenshot({ path: path.join(shots, 'machine-stage.png') });
  await context.close();
}

await browser.close();
server.close();
console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
