// Regression coverage for the 3D island hotspots in edition/app.js.
// Builds a throwaway harness from sources (never dist/), then drives real
// mouse clicks and touch taps against the live WebGL scene: tree/catch,
// star/wish, gifts/pairs, mailbox/letter, Lulu/pet, plus the no-WebGL
// fallback's legacy capybara pick. Run with: node qa/hotspots.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const QA_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(QA_DIR, '..');
const SOFTWARE_WEBGL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

const failures = [];
let passed = 0;

async function readable(filePath) {
  try {
    await readFile(filePath);
    return true;
  } catch {
    return false;
  }
}

async function buildTempHarness(tempDir) {
  const { build } = await import('esbuild');
  const appPath = path.join(ROOT_DIR, 'edition', 'app.js');
  const appCssPath = path.join(ROOT_DIR, 'edition', 'styles.css');
  const gamesPath = path.join(ROOT_DIR, 'arcade', 'games.js');
  const gamesCssPath = path.join(ROOT_DIR, 'arcade', 'games.css');
  const datesPath = path.join(ROOT_DIR, 'dates', 'dates.js');
  const datesCssPath = path.join(ROOT_DIR, 'dates', 'dates.css');
  const worldPath = path.join(ROOT_DIR, 'world', 'world.js');

  for (const required of [appPath, appCssPath, gamesPath, gamesCssPath, datesPath, datesCssPath, worldPath]) {
    assert.ok(await readable(required), `Missing harness source: ${path.relative(ROOT_DIR, required)}`);
  }

  const entry = `
    import { initSnowpost } from ${JSON.stringify(appPath)};
    import { createWorld } from ${JSON.stringify(worldPath)};
    import { mountGame } from ${JSON.stringify(gamesPath)};
    import { mountDates } from ${JSON.stringify(datesPath)};
    import ${JSON.stringify(appCssPath)};
    import ${JSON.stringify(gamesCssPath)};
    import ${JSON.stringify(datesCssPath)};
    initSnowpost({ createWorld, mountGame, mountDates, fallbackImage: '' });
  `;

  const fontData = async (relativePath) => {
    const fullPath = path.join(ROOT_DIR, relativePath);
    if (!(await readable(fullPath))) return '';
    return `data:font/woff2;base64,${(await readFile(fullPath)).toString('base64')}`;
  };
  const fraunces = await fontData('node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff2');
  const nunito = await fontData('node_modules/@fontsource/nunito/files/nunito-latin-700-normal.woff2');

  const result = await build({
    stdin: {
      contents: entry,
      resolveDir: ROOT_DIR,
      sourcefile: 'qa-hotspots-entry.js',
      loader: 'js',
    },
    bundle: true,
    write: false,
    format: 'iife',
    target: ['es2020'],
    minify: false,
    charset: 'utf8',
    outdir: tempDir,
    entryNames: 'snowpost-hotspots',
    logLevel: 'silent',
    plugins: [{
      name: 'qa-embed-fonts',
      setup(pluginBuild) {
        pluginBuild.onLoad({ filter: /edition\/styles\.css$/ }, async (args) => ({
          contents: (await readFile(args.path, 'utf8'))
            .replaceAll('__FRAUNCES__', fraunces)
            .replaceAll('__NUNITO__', nunito),
          loader: 'css',
        }));
      },
    }],
  });

  const js = result.outputFiles.find((file) => file.path.endsWith('.js'))?.text;
  const css = result.outputFiles.find((file) => file.path.endsWith('.css'))?.text;
  assert.ok(js && css, 'esbuild did not produce both harness JS and CSS');

  const html = `<!doctype html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <title>Snowpost hotspot QA</title>
  <style>${css}</style>
</head>
<body>
  <script>${js}</script>
</body>
</html>`;

  const htmlPath = path.join(tempDir, 'index.html');
  await writeFile(htmlPath, html, 'utf8');
  return html;
}

async function startServer(html) {
  const server = createServer((request, response) => {
    if (request.method === 'GET' && (request.url === '/' || request.url === '/index.html')) {
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      response.end(html);
      return;
    }
    response.writeHead(404);
    response.end('Not found');
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string', 'Local QA server did not expose an ephemeral port');
  return { server, url: `http://127.0.0.1:${address.port}/index.html` };
}

function closeServer(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

function attachDiagnostics(page, label) {
  const diagnostics = { consoleErrors: [], pageErrors: [] };
  page.on('console', (message) => {
    if (message.type() === 'error') diagnostics.consoleErrors.push(`[${label}] ${message.text()}`);
  });
  page.on('pageerror', (error) => diagnostics.pageErrors.push(`[${label}] ${error.message}`));
  return diagnostics;
}

async function pageState(page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('dialog');
    const note = document.querySelector('.speech-note');
    const canvas = document.querySelector('.world-host canvas');
    const toast = document.querySelector('.toast');
    return {
      dialog: dialog ? { open: dialog.open, className: dialog.className, heading: dialog.querySelector('h2')?.textContent || '' } : null,
      note: note ? { visible: note.classList.contains('visible'), text: note.textContent || '' } : null,
      toast: toast ? { visible: toast.classList.contains('visible'), text: toast.textContent || '' } : null,
      cursor: canvas ? getComputedStyle(canvas).cursor : 'missing-canvas',
      fallback: Boolean(document.querySelector('.has-fallback')),
    };
  });
}

async function openExpectedDialog(page, className) {
  await page.locator(`dialog.${className}[open]`).waitFor({ state: 'visible', timeout: 3000 });
  const state = await pageState(page);
  assert.equal(state.dialog?.open, true, `Expected ${className} to be open; observed ${JSON.stringify(state)}`);
  assert.ok(state.dialog.className.split(/\s+/).includes(className), `Expected dialog class ${className}; observed ${JSON.stringify(state)}`);
  assert.ok(state.dialog.heading, `Expected ${className} to contain an h2; observed ${JSON.stringify(state)}`);
}

async function closeDialog(page) {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'), null, { timeout: 3000 });
}

async function clickDesktopHotspot(page, name, x, y, dialogClass) {
  await page.mouse.move(x, y);
  await page.waitForTimeout(150);
  const before = await pageState(page);
  assert.equal(before.cursor, 'pointer', `${name} hover was not pointer at (${x},${y}); observed ${JSON.stringify(before)}`);
  await page.mouse.click(x, y);
  await openExpectedDialog(page, dialogClass);
  await closeDialog(page);
}

async function tapMobileHotspot(page, name, x, y, dialogClass) {
  await page.touchscreen.tap(x, y);
  await openExpectedDialog(page, dialogClass);
  await closeDialog(page);
}

async function runCase(name, fn, page) {
  try {
    await fn();
    passed += 1;
    console.log(`[PASS] ${name}`);
  } catch (error) {
    const observed = page ? await pageState(page).catch(() => null) : null;
    const detail = observed ? `${error.message}; observed=${JSON.stringify(observed)}` : error.message;
    failures.push(`${name}: ${detail}`);
    console.error(`[FAIL] ${name}: ${detail}`);
    if (page) {
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(80).catch(() => {});
    }
  }
}

async function desktopPass(browser, url, allDiagnostics) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page, 'desktop');
  allDiagnostics.push(diagnostics);
  await page.goto(url, { waitUntil: 'load' });
  await page.locator('.world-host canvas').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(4500);

  await runCase('desktop tree body -> catch dialog', () => clickDesktopHotspot(page, 'tree body', 870, 420, 'dialog-catch'), page);
  await runCase('desktop star -> wish dialog', () => clickDesktopHotspot(page, 'star', 858, 258, 'dialog-wish'), page);
  await runCase('desktop gifts -> pairs dialog', () => clickDesktopHotspot(page, 'gifts', 852, 513, 'dialog-pairs'), page);
  // Validated front-view mailbox point: the red postbox sits lower than the chimney at this coordinate.
  await runCase('desktop mailbox -> letter dialog', () => clickDesktopHotspot(page, 'mailbox', 540, 430, 'dialog-letter'), page);
  await runCase('desktop Lulu -> speech note', async () => {
    await page.mouse.move(683, 452);
    await page.waitForTimeout(150);
    const before = await pageState(page);
    assert.equal(before.cursor, 'pointer', `Lulu hover was not pointer; observed ${JSON.stringify(before)}`);
    await page.mouse.click(683, 452);
    await page.waitForFunction(() => document.querySelector('.speech-note.visible')?.textContent.trim(), null, { timeout: 3000 });
    const state = await pageState(page);
    assert.equal(state.dialog?.open, false, `Lulu opened a dialog; observed ${JSON.stringify(state)}`);
    assert.ok(state.note?.text.trim(), `Lulu speech note was empty; observed ${JSON.stringify(state)}`);
    assert.match(state.note.text, /噜噜|Lulu|围巾|scarf|周末|weekend|橘子|tangerine|星星|star|摸了摸|pet/i);
  }, page);
  await runCase('desktop sky -> toast', async () => {
    await page.mouse.click(250, 320);
    await page.waitForFunction(() => document.querySelector('.toast.visible')?.textContent.trim(), null, { timeout: 3000 });
    const state = await pageState(page);
    assert.ok(state.toast?.text, `Sky click did not produce a toast; observed ${JSON.stringify(state)}`);
  }, page);
  await context.close();
}

async function mobilePass(browser, url, allDiagnostics) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page, 'mobile');
  allDiagnostics.push(diagnostics);
  await page.goto(url, { waitUntil: 'load' });
  await page.locator('.world-host canvas').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(4500);

  // Front-view coordinates at 390x844; validated against the mobile canvas.
  await runCase('mobile tree -> catch dialog', () => tapMobileHotspot(page, 'tree', 280, 320, 'dialog-catch'), page);
  await runCase('mobile star -> wish dialog', () => tapMobileHotspot(page, 'star', 282, 300, 'dialog-wish'), page);
  await runCase('mobile gifts -> pairs dialog', () => tapMobileHotspot(page, 'gifts', 300, 480, 'dialog-pairs'), page);
  await runCase('mobile mailbox -> letter dialog', () => tapMobileHotspot(page, 'mailbox', 80, 400, 'dialog-letter'), page);
  await runCase('mobile Lulu -> speech note', async () => {
    await page.touchscreen.tap(210, 470);
    await page.waitForFunction(() => document.querySelector('.speech-note.visible')?.textContent.trim(), null, { timeout: 3000 });
    const state = await pageState(page);
    assert.equal(state.dialog?.open, false, `Mobile Lulu opened a dialog; observed ${JSON.stringify(state)}`);
    assert.ok(state.note?.text.trim(), `Mobile Lulu speech note was empty; observed ${JSON.stringify(state)}`);
  }, page);
  await context.close();
}

async function fallbackPass(browser, url, allDiagnostics) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page, 'fallback');
  allDiagnostics.push(diagnostics);
  await page.addInitScript(() => {
    const realGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...args) {
      if (type === 'webgl2' || type === 'webgl') return null;
      return realGetContext.call(this, type, ...args);
    };
  });
  await page.goto(url, { waitUntil: 'load' });
  await page.locator('.has-fallback').waitFor({ state: 'attached', timeout: 5000 });
  await page.locator('.fallback-pet').click();
  await page.waitForFunction(() => document.querySelector('.speech-note.visible')?.textContent.trim(), null, { timeout: 3000 });
  const state = await pageState(page);
  assert.equal(state.fallback, true, `Expected real fallback path; observed ${JSON.stringify(state)}`);
  assert.ok(state.note?.text.trim(), `Legacy capybara fallback click did not pet Lulu; observed ${JSON.stringify(state)}`);
  console.log('[PASS] fallback legacy capybara -> speech note');
  passed += 1;
  await context.close();
}

async function main() {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'snowpost-hotspots-'));
  let server = null;
  let serverUrl = null;
  let browser = null;
  const diagnostics = [];
  try {
    const html = await buildTempHarness(tempDir);
    ({ server, url: serverUrl } = await startServer(html));
    browser = await chromium.launch({ headless: true, args: SOFTWARE_WEBGL_ARGS });
    await desktopPass(browser, serverUrl, diagnostics);
    await mobilePass(browser, serverUrl, diagnostics);
    await fallbackPass(browser, serverUrl, diagnostics);

    const browserErrors = diagnostics.flatMap(({ consoleErrors, pageErrors }) => [...consoleErrors, ...pageErrors]);
    for (const error of browserErrors) failures.push(`browser diagnostics: ${error}`);
    if (browserErrors.length) console.error(`[FAIL] browser diagnostics: ${browserErrors.length} error(s)`);
  } catch (error) {
    failures.push(`harness setup: ${error.stack || error.message}`);
    console.error(`[FAIL] harness setup: ${error.stack || error.message}`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await closeServer(server).catch(() => {});
    await rm(tempDir, { recursive: true, force: true });
  }

  console.log(`[SUMMARY] ${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.error(failures.map((failure) => `  - ${failure}`).join('\n'));
    process.exitCode = 1;
  }
}

await main();
