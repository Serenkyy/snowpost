import assert from 'node:assert/strict';
import { access, mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, devices } from 'playwright';

const QA_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(QA_DIR, '..');
const DEFAULT_DIST = path.join(ROOT_DIR, 'dist', 'index.html');
const TEMP_HARNESS_PATH = path.join(QA_DIR, `.tmp-qa-harness-${process.pid}.html`);
const DOWNLOADED_POSTCARD_PATH = path.join(QA_DIR, 'postcard-downloaded.png');

const INITIAL_WISH = 'More snowy walks and warm tangerines in 2027.';
const EDITED_WISH = 'More cozy weekends and homemade dumplings in 2027!';

function parseArgs(argv) {
  let targetArg = null;
  let keepHarness = false;
  let strictDist = false;

  for (const arg of argv) {
    if (arg === '--keep-harness') keepHarness = true;
    else if (arg === '--strict-dist') strictDist = true;
    else if (!arg.startsWith('--') && !targetArg) targetArg = arg;
  }

  return { targetArg, keepHarness, strictDist };
}

async function fileReadable(filePath) {
  try {
    await access(filePath, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

async function buildTempHarness() {
  const { build } = await import('esbuild');
  const appPath = path.join(ROOT_DIR, 'edition', 'app.js');
  const appCssPath = path.join(ROOT_DIR, 'edition', 'styles.css');
  const gamesPath = path.join(ROOT_DIR, 'arcade', 'games.js');
  const gamesCssPath = path.join(ROOT_DIR, 'arcade', 'games.css');
  const realWorldPath = path.join(ROOT_DIR, 'world', 'world.js');
  const stubWorldPath = path.join(ROOT_DIR, 'proofs', 'world.stub.js');

  for (const required of [appPath, appCssPath, gamesPath, gamesCssPath]) {
    if (!(await fileReadable(required))) {
      throw new Error(`Cannot build temporary QA harness; missing required file: ${path.relative(ROOT_DIR, required)}`);
    }
  }

  const hasRealWorld = await fileReadable(realWorldPath);
  const hasStubWorld = await fileReadable(stubWorldPath);
  const worldImport = hasRealWorld
    ? `import { createWorld } from ${JSON.stringify(realWorldPath)};`
    : hasStubWorld
      ? `import { createWorld } from ${JSON.stringify(stubWorldPath)};`
      : `function createWorld(host) { host.dataset.qaStubWorld = '1'; return { setProgress() {}, celebrate() {}, pet() {}, pause() {} }; }`;

  const worldSourceLabel = hasRealWorld
    ? 'world/world.js'
    : hasStubWorld
      ? 'proofs/world.stub.js (temporary QA fallback)'
      : 'inline minimal world stub (temporary QA fallback)';

  const entry = `
    import { initSnowpost } from ${JSON.stringify(appPath)};
    ${worldImport}
    import { mountGame } from ${JSON.stringify(gamesPath)};
    import ${JSON.stringify(appCssPath)};
    import ${JSON.stringify(gamesCssPath)};
    initSnowpost({ createWorld, mountGame, fallbackImage: '' });
  `;

  const fontData = async (rel) => {
    const full = path.join(ROOT_DIR, rel);
    if (!(await fileReadable(full))) return '';
    return `data:font/woff2;base64,${(await readFile(full)).toString('base64')}`;
  };

  const fraunces = await fontData('node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff2');
  const nunito = await fontData('node_modules/@fontsource/nunito/files/nunito-latin-700-normal.woff2');

  const result = await build({
    stdin: {
      contents: entry,
      resolveDir: ROOT_DIR,
      sourcefile: 'qa-harness-entry.js',
      loader: 'js',
    },
    bundle: true,
    write: false,
    format: 'iife',
    target: ['es2020'],
    minify: false,
    charset: 'utf8',
    outdir: QA_DIR,
    entryNames: 'qa-harness',
    logLevel: 'silent',
    plugins: [
      {
        name: 'qa-embed-fonts',
        setup(pluginBuild) {
          pluginBuild.onLoad({ filter: /edition\/styles\.css$/ }, async (args) => ({
            contents: (await readFile(args.path, 'utf8'))
              .replaceAll('__FRAUNCES__', fraunces)
              .replaceAll('__NUNITO__', nunito),
            loader: 'css',
          }));
        },
      },
    ],
  });

  const js = result.outputFiles.find((f) => f.path.endsWith('.js'))?.text;
  const css = result.outputFiles.find((f) => f.path.endsWith('.css'))?.text;
  if (!js || !css) {
    throw new Error('esbuild harness did not produce both JS and CSS outputs');
  }

  const favicon = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#142849"/></svg>'
  )}`;

  const html = `<!doctype html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <title>Snowpost QA Harness</title>
  <link rel="icon" href="${favicon}">
  <style>${css}</style>
</head>
<body>
  <script>${js}</script>
</body>
</html>`;

  await mkdir(QA_DIR, { recursive: true });
  await writeFile(TEMP_HARNESS_PATH, html, 'utf8');
  return { url: pathToFileURL(TEMP_HARNESS_PATH).href, worldSourceLabel };
}

async function resolveTarget({ targetArg, strictDist }) {
  if (targetArg) {
    if (/^(https?|file):\/\//i.test(targetArg)) {
      return { url: targetArg, mode: 'explicit-url', tempHarness: false, note: targetArg };
    }
    const resolved = path.resolve(process.cwd(), targetArg);
    if (!(await fileReadable(resolved))) {
      throw new Error(`Target file not readable: ${resolved}`);
    }
    return {
      url: pathToFileURL(resolved).href,
      mode: 'explicit-file',
      tempHarness: false,
      note: path.relative(ROOT_DIR, resolved),
    };
  }

  if (await fileReadable(DEFAULT_DIST)) {
    return {
      url: pathToFileURL(DEFAULT_DIST).href,
      mode: 'dist',
      tempHarness: false,
      note: 'dist/index.html',
    };
  }

  if (strictDist) {
    throw new Error('dist/index.html not found (and --strict-dist was set).');
  }

  const harness = await buildTempHarness();
  return {
    url: harness.url,
    mode: 'temp-harness',
    tempHarness: true,
    note: `temporary QA esbuild harness bundling edition/app.js + arcade/games.js + ${harness.worldSourceLabel}`,
  };
}

function isAllowedRequestUrl(reqUrl, targetUrl) {
  if (reqUrl.startsWith('data:') || reqUrl.startsWith('blob:') || reqUrl.startsWith('about:')) {
    return true;
  }
  const target = new URL(targetUrl);
  const req = new URL(reqUrl);
  if (target.protocol === 'file:') {
    return req.protocol === 'file:' && req.pathname === target.pathname;
  }
  return req.origin === target.origin;
}

async function verifyPngFile(filePath, expectedWidth, expectedHeight) {
  const info = await stat(filePath);
  assert.ok(info.size > 5000, `Downloaded PNG is unexpectedly small (${info.size} bytes)`);
  const buf = await readFile(filePath);
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(buf.subarray(0, 8).equals(pngSig), 'Downloaded file does not have a valid PNG signature');
  const ihdrType = buf.subarray(12, 16).toString('ascii');
  assert.equal(ihdrType, 'IHDR', 'PNG missing IHDR header chunk');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (expectedWidth) assert.equal(width, expectedWidth, `Expected PNG width ${expectedWidth}, got ${width}`);
  if (expectedHeight) assert.equal(height, expectedHeight, `Expected PNG height ${expectedHeight}, got ${height}`);
  return { size: info.size, width, height };
}

function shotPath(name) {
  return path.join(QA_DIR, name);
}

async function measurePairsGeometry(page) {
  return page.evaluate(() => {
    const grid = document.querySelector('.spg-grid');
    const cards = [...document.querySelectorAll('.spg-card')];
    const items = cards.map((card, i) => {
      const inner = card.querySelector('.spg-card-inner');
      const back = card.querySelector('.spg-card-back');
      const front = card.querySelector('.spg-card-front');
      const backSvg = back?.querySelector('svg');
      const frontSvg = front?.querySelector('svg');

      const box = (node) => {
        if (!node) return null;
        const r = node.getBoundingClientRect();
        const cs = getComputedStyle(node);
        return {
          w: Number(r.width.toFixed(1)),
          h: Number(r.height.toFixed(1)),
          cssW: cs.width,
          cssH: cs.height,
          opacity: cs.opacity,
          backface: cs.backfaceVisibility,
          transform: cs.transform,
        };
      };

      return {
        index: i,
        flipped: card.classList.contains('spg-flipped'),
        matched: card.classList.contains('spg-matched'),
        ariaLabel: card.getAttribute('aria-label'),
        card: box(card),
        inner: box(inner),
        back: box(back),
        front: box(front),
        backSvg: box(backSvg),
        frontSvg: box(frontSvg),
      };
    });

    const gRect = grid?.getBoundingClientRect();
    return {
      grid: gRect ? { w: Number(gRect.width.toFixed(1)), h: Number(gRect.height.toFixed(1)) } : null,
      count: items.length,
      items,
    };
  });
}

function assertValidCardGeometry(geometry, phaseLabel) {
  assert.equal(geometry.count, 12, `[${phaseLabel}] Expected 12 cards in Pairs grid, got ${geometry.count}`);
  const minCardW = Math.min(...geometry.items.map((c) => c.card.w));
  const minCardH = Math.min(...geometry.items.map((c) => c.card.h));
  const minInnerW = Math.min(...geometry.items.map((c) => c.inner.w));
  const minInnerH = Math.min(...geometry.items.map((c) => c.inner.h));
  const minFrontW = Math.min(...geometry.items.map((c) => c.front.w));
  const minFrontH = Math.min(...geometry.items.map((c) => c.front.h));
  const minFrontSvgW = Math.min(...geometry.items.map((c) => c.frontSvg.w));
  const minFrontSvgH = Math.min(...geometry.items.map((c) => c.frontSvg.h));
  const minBackW = Math.min(...geometry.items.map((c) => c.back.w));
  const minBackH = Math.min(...geometry.items.map((c) => c.back.h));

  assert.ok(
    minCardW >= 44 && minCardH >= 50,
    `[${phaseLabel}] Card collapsed (tiny dot bug?): min card ${minCardW}x${minCardH}`
  );
  assert.ok(
    minInnerW >= 44 && minInnerH >= 50,
    `[${phaseLabel}] .spg-card-inner collapsed: min ${minInnerW}x${minInnerH}`
  );
  assert.ok(
    minFrontW >= 40 && minFrontH >= 48,
    `[${phaseLabel}] .spg-card-front collapsed: min ${minFrontW}x${minFrontH}`
  );
  assert.ok(
    minBackW >= 40 && minBackH >= 48,
    `[${phaseLabel}] .spg-card-back collapsed: min ${minBackW}x${minBackH}`
  );
  assert.ok(
    minFrontSvgW >= 32 && minFrontSvgH >= 40,
    `[${phaseLabel}] .spg-card-front SVG collapsed: min ${minFrontSvgW}x${minFrontSvgH}`
  );

  return {
    grid: geometry.grid,
    minCard: `${minCardW}x${minCardH}`,
    minInner: `${minInnerW}x${minInnerH}`,
    minFront: `${minFrontW}x${minFrontH}`,
    minFrontSvg: `${minFrontSvgW}x${minFrontSvgH}`,
    minBack: `${minBackW}x${minBackH}`,
  };
}

function extractDesignFromAria(ariaLabel) {
  // English: "Stamp 1, Tangerine Capybara, face up" / "Stamp 1, Tangerine Capybara, matched"
  // Chinese: "第 1 张邮票，暖柚水豚，已翻开" / "第 1 张邮票，暖柚水豚，已配对"
  if (!ariaLabel) return null;
  const parts = ariaLabel.split(/[,，]/).map((s) => s.trim());
  if (parts.length >= 3) return parts[1];
  return null;
}

async function playPairsToVictory(page, report) {
  const grid = page.locator('.spg-grid');
  await grid.waitFor({ state: 'visible' });

  const initialGeo = await measurePairsGeometry(page);
  report.pairsGeometryInitial = assertValidCardGeometry(initialGeo, 'pairs-initial');

  const knownByDesign = new Map(); // designName -> Set<index>
  const knownIndex = new Map(); // index -> designName
  const matchedIndices = new Set();
  let capturedFlippedShot = false;
  let capturedFlippedGeo = null;

  const clickCard = async (idx) => {
    const card = page.locator(`.spg-card[data-spg-card="${idx}"]`);
    await card.click();
    await page.waitForTimeout(120);
    const label = await card.getAttribute('aria-label');
    const design = extractDesignFromAria(label);
    if (design) {
      knownIndex.set(idx, design);
      if (!knownByDesign.has(design)) knownByDesign.set(design, new Set());
      knownByDesign.get(design).add(idx);
    }
    return design;
  };

  const findKnownUnmatchedPair = () => {
    for (const [, idxs] of knownByDesign.entries()) {
      const avail = [...idxs].filter((i) => !matchedIndices.has(i));
      if (avail.length >= 2) return [avail[0], avail[1]];
    }
    return null;
  };

  const nextUnknownIndex = (exclude = -1) => {
    for (let i = 0; i < 12; i++) {
      if (i !== exclude && !matchedIndices.has(i) && !knownIndex.has(i)) return i;
    }
    return -1;
  };

  let turns = 0;
  while (matchedIndices.size < 12 && turns < 30) {
    turns += 1;

    // Wait if any mismatched cards are still waiting to flip back
    await page
      .waitForFunction(
        () => document.querySelectorAll('.spg-card.spg-flipped:not(.spg-matched)').length === 0,
        null,
        { timeout: 2500 }
      )
      .catch(() => {});

    let pair = findKnownUnmatchedPair();
    if (pair) {
      const [a, b] = pair;
      await clickCard(a);
      await clickCard(b);
      matchedIndices.add(a);
      matchedIndices.add(b);
      if (!capturedFlippedShot) {
        // Wait for 380ms flip transition to settle so flipped faces are fully visible
        await page.waitForTimeout(450);
        const geo = await measurePairsGeometry(page);
        capturedFlippedGeo = assertValidCardGeometry(geo, 'pairs-flipped');
        await page.screenshot({ path: shotPath('04-pairs-flipped.png') });
        capturedFlippedShot = true;
      }
      continue;
    }

    const first = nextUnknownIndex();
    assert.ok(first >= 0, 'Pairs solver ran out of unknown cards before matching all pairs');
    const firstDesign = await clickCard(first);

    // Check if we already saw the partner of `first`
    const knownPartners = [...(knownByDesign.get(firstDesign) || [])].filter(
      (i) => i !== first && !matchedIndices.has(i)
    );
    let second;
    if (knownPartners.length > 0) {
      second = knownPartners[0];
    } else {
      second = nextUnknownIndex(first);
    }
    assert.ok(second >= 0, 'Pairs solver could not pick a second card');
    const secondDesign = await clickCard(second);

    if (firstDesign && firstDesign === secondDesign) {
      matchedIndices.add(first);
      matchedIndices.add(second);
      if (!capturedFlippedShot) {
        await page.waitForTimeout(450);
        const geo = await measurePairsGeometry(page);
        capturedFlippedGeo = assertValidCardGeometry(geo, 'pairs-flipped');
        await page.screenshot({ path: shotPath('04-pairs-flipped.png') });
        capturedFlippedShot = true;
      }
    } else {
      // Wait 420ms so 380ms flip transition settles, capture flipped-cards proof before 740ms revert
      if (!capturedFlippedShot) {
        await page.waitForTimeout(410);
        const geo = await measurePairsGeometry(page);
        capturedFlippedGeo = assertValidCardGeometry(geo, 'pairs-flipped');
        await page.screenshot({ path: shotPath('04-pairs-flipped.png') });
        capturedFlippedShot = true;
      }
      await page.waitForTimeout(420);
    }
  }

  assert.equal(matchedIndices.size, 12, 'Did not match all 12 cards in Pairs');
  await page.locator('.dialog-pairs .spg-win-overlay.spg-open').waitFor({ state: 'visible', timeout: 5000 });
  const winGeo = await measurePairsGeometry(page);
  report.pairsGeometryFlipped = capturedFlippedGeo;
  report.pairsGeometryWin = assertValidCardGeometry(winGeo, 'pairs-win');
  report.pairsTurns = turns;
  await page.screenshot({ path: shotPath('05-pairs-win.png') });
}

async function detectFallingStarInCanvas(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('.dialog-catch canvas.spg-canvas');
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h || !rect.width || !rect.height) return null;

    const off = (window.__qaOffscreen ||= document.createElement('canvas'));
    if (off.width !== w || off.height !== h) {
      off.width = w;
      off.height = h;
    }
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0);
    const dprX = w / rect.width;
    const dprY = h / rect.height;

    // Scan sky band above cabin window (horizonY - 9 = rect.height - 71) and sled (rect.height - 44).
    // Falling stars are drawn in bright gold (#f4c65a / #ffe082), far more saturated than the pale cream moon (#fbf0cf).
    const yStart = Math.max(0, Math.floor(8 * dprY));
    const yEnd = Math.min(h, Math.floor((rect.height - 78) * dprY));
    const xStart = Math.max(0, Math.floor(10 * dprX));
    const xEnd = Math.min(w, Math.floor((rect.width - 10) * dprX));

    const img = ctx.getImageData(xStart, yStart, xEnd - xStart, yEnd - yStart);
    const data = img.data;
    const rowW = xEnd - xStart;
    const rowH = yEnd - yStart;

    // Bin detections into vertical bands to isolate the lowest (most urgent) falling star
    const step = Math.max(1, Math.round(dprX));
    const hits = [];
    for (let y = 0; y < rowH; y += step) {
      for (let x = 0; x < rowW; x += step) {
        const idx = (y * rowW + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        // Gold star core: high R, warm G, low B
        if (r >= 215 && g >= 165 && b <= 145 && r - b >= 85) {
          hits.push({ x: (x + xStart) / dprX, y: (y + yStart) / dprY });
        }
      }
    }

    if (hits.length < 3) {
      return { rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, star: null, hitCount: hits.length };
    }

    // Find lowest star cluster (within 24 CSS px vertically of max Y hit)
    let maxY = -1;
    for (const pt of hits) if (pt.y > maxY) maxY = pt.y;
    const lowestCluster = hits.filter((pt) => maxY - pt.y <= 26);
    const avgX = lowestCluster.reduce((sum, pt) => sum + pt.x, 0) / lowestCluster.length;
    const avgY = lowestCluster.reduce((sum, pt) => sum + pt.y, 0) / lowestCluster.length;

    return {
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      star: { x: Number(avgX.toFixed(1)), y: Number(avgY.toFixed(1)), clusterSize: lowestCluster.length },
      hitCount: hits.length,
    };
  });
}

async function playCatchToVictory(page, report) {
  const canvas = page.locator('.dialog-catch canvas.spg-canvas');
  await canvas.waitFor({ state: 'visible' });

  const canvasBox = await canvas.boundingBox();
  assert.ok(canvasBox && canvasBox.width >= 240 && canvasBox.height >= 240, `Unexpected catch canvas size: ${JSON.stringify(canvasBox)}`);

  // Exercise the legitimate left/right glide buttons once before steering via canvas clicks
  const rightBtn = page.locator('.dialog-catch .spg-ctrl-btn').nth(1);
  if (await rightBtn.isVisible()) {
    await rightBtn.click();
  }

  let capturedPlayingShot = false;
  let clicks = 0;
  const deadline = Date.now() + 45000;

  while (Date.now() < deadline) {
    const wonVisible = await page.locator('.dialog-catch .spg-win-overlay.spg-open').isVisible();
    if (wonVisible) break;

    const pillText = (await page.locator('.dialog-catch .spg-pill-gold').textContent())?.trim() || '';
    if (!capturedPlayingShot && /^[1-4]\s*\/\s*5$/.test(pillText)) {
      await page.screenshot({ path: shotPath('06-catch-playing.png') });
      capturedPlayingShot = true;
    }

    const scan = await detectFallingStarInCanvas(page);
    if (scan?.star) {
      const clickX = Math.max(24, Math.min(scan.rect.width - 24, scan.star.x));
      const clickY = Math.max(24, scan.rect.height - 44);
      await page.mouse.click(scan.rect.left + clickX, scan.rect.top + clickY);
      clicks += 1;
    }

    await page.waitForTimeout(110);
  }

  await page.locator('.dialog-catch .spg-win-overlay.spg-open').waitFor({ state: 'visible', timeout: 5000 });
  const finalPill = (await page.locator('.dialog-catch .spg-pill-gold').textContent())?.trim();
  assert.equal(finalPill, '5 / 5', `Expected catch counter 5 / 5 on victory, got "${finalPill}"`);

  if (!capturedPlayingShot) {
    await page.screenshot({ path: shotPath('06-catch-playing.png') });
  }
  await page.screenshot({ path: shotPath('07-catch-win.png') });
  report.catchCanvasClicks = clicks;
  report.catchCanvasSize = `${Math.round(canvasBox.width)}x${Math.round(canvasBox.height)}`;
}

async function checkProgressCount(page) {
  const diag = await page.evaluate(() => {
    const allMatches = [...document.querySelectorAll('[data-progress]')].map((el) => ({
      tag: el.tagName,
      cls: el.className,
      text: el.textContent?.trim().slice(0, 60) || '',
    }));
    const badge = document.querySelector('.progress-postmark [data-progress]');
    const worldHost = document.querySelector('.world-host');
    return {
      text: badge?.textContent?.trim() || '',
      allMatches,
      worldClobbered: Boolean(worldHost?.hasAttribute('data-progress') && worldHost.children.length === 0),
    };
  });
  assert.equal(
    diag.worldClobbered,
    false,
    `BUG DETECTED: .world-host has [data-progress] and was overwritten by edition/app.js querySelector('[data-progress]'): ${JSON.stringify(diag.allMatches)}`
  );
  const match = diag.text.match(/(\d+)\s*\/\s*(\d+)/);
  return {
    text: diag.text,
    earned: match ? Number(match[1]) : null,
    total: match ? Number(match[2]) : null,
  };
}

async function main() {
  const cli = parseArgs(process.argv.slice(2));
  const target = await resolveTarget(cli);
  const report = {
    mode: target.mode,
    target: target.note,
    url: target.url,
    webgl: null,
    fallbackActive: false,
    optionalRouteButtons: [],
    pairsGeometryInitial: null,
    pairsGeometryFlipped: null,
    pairsGeometryWin: null,
    pairsTurns: 0,
    catchCanvasClicks: 0,
    catchCanvasSize: null,
    postcardDownload: null,
    consoleErrors: [],
    consoleWarnings: [],
    observedLayoutIssues: [],
    pageErrors: [],
    unexpectedRequests: [],
    failedRequests: [],
    screenshots: [],
  };

  console.log(`[QA] Target mode: ${target.mode}`);
  console.log(`[QA] Target source: ${target.note}`);
  console.log(`[QA] URL: ${target.url}`);
  if (target.mode === 'temp-harness') {
    console.log('[QA] LIMITATION: dist/index.html is not built yet; exercising temporary esbuild harness in qa/ bundling real edition/app.js + arcade/games.js.');
  }

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader-webgl',
        '--enable-webgl',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    });

    const { defaultBrowserType, ...iphone } = devices['iPhone 13'];
    const context = await browser.newContext({
      ...iphone,
      viewport: { width: 390, height: 844 },
      screen: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      acceptDownloads: true,
    });

    const page = await context.newPage();

    page.on('pageerror', (err) => {
      report.pageErrors.push(String(err?.stack || err));
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') report.consoleErrors.push(msg.text());
      else if (msg.type() === 'warning') report.consoleWarnings.push(msg.text());
    });
    page.on('request', (req) => {
      const reqUrl = req.url();
      if (!isAllowedRequestUrl(reqUrl, target.url)) {
        report.unexpectedRequests.push({ method: req.method(), resourceType: req.resourceType(), url: reqUrl });
      }
    });
    page.on('requestfailed', (req) => {
      report.failedRequests.push({
        method: req.method(),
        url: req.url(),
        errorText: req.failure()?.errorText || 'unknown',
      });
    });

    // 1. Open Chinese page (default)
    await page.goto(target.url, { waitUntil: 'load' });
    await page.getByRole('heading', { name: /自怡，新年快乐/ }).waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'zh-Hans', 'Initial language must be zh-Hans');

    // Probe WebGL SwiftShader availability
    report.webgl = await page.evaluate(() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return { available: false };
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        available: true,
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      };
    });
    assert.ok(report.webgl?.available, 'SwiftShader WebGL context must be available');
    report.fallbackActive = await page.evaluate(() =>
      document.querySelector('.snowpost-shell')?.classList.contains('has-fallback') || false
    );

    // Check horizontal overflow on mobile
    const overflowZh = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.equal(overflowZh, 0, `Mobile layout overflows horizontally in zh (${overflowZh}px)`);

    // Verify keepsake starts locked
    assert.equal(await page.locator('.keepsake-button').isDisabled(), true, 'Keepsake must start disabled before earning stamps');

    await page.screenshot({ path: shotPath('01-home-zh.png') });
    report.screenshots.push('qa/01-home-zh.png');
    console.log('[QA] Step 1 passed: Chinese landing page verified');

    // 2. Verify Sealed Letter is available WITHOUT winning anything
    await page.locator('[data-open="letter"]').click();
    await page.locator('dialog.dialog-letter[open]').waitFor({ state: 'visible' });
    await page.getByText(/给自怡的一封信/).waitFor({ state: 'visible' });
    await page.getByText(/普普通通的星期六/).waitFor({ state: 'visible' });
    await page.screenshot({ path: shotPath('02-letter-zh.png') });
    report.screenshots.push('qa/02-letter-zh.png');
    await page.locator('dialog.dialog-letter [data-close]').click();
    await page.locator('dialog.dialog-letter[open]').waitFor({ state: 'hidden' });
    console.log('[QA] Step 2 passed: Sealed letter available before winning (zh)');

    // 3. Switch to English
    await page.locator('.language-toggle').click();
    await page.getByRole('heading', { name: /Happy New Year, ZiYi/ }).waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'Language must switch to en');

    const overflowEn = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.equal(overflowEn, 0, `Mobile layout overflows horizontally in en (${overflowEn}px)`);

    // Check for overlap between .midnight-line and .progress-postmark on mobile
    const mobileOverlap = await page.evaluate(() => {
      const m = document.querySelector('.midnight-line')?.getBoundingClientRect();
      const p = document.querySelector('.progress-postmark')?.getBoundingClientRect();
      if (!m || !p || !m.width || !p.width) return null;
      const ox = Math.max(0, Math.min(m.right, p.right) - Math.max(m.left, p.left));
      const oy = Math.max(0, Math.min(m.bottom, p.bottom) - Math.max(m.top, p.top));
      return ox > 0 && oy > 0
        ? { overlapPx: { x: Math.round(ox), y: Math.round(oy) }, midnight: m.toJSON(), progress: p.toJSON() }
        : null;
    });
    if (mobileOverlap) {
      report.observedLayoutIssues.push({
        issue: '.midnight-line overlaps .progress-postmark on mobile (en)',
        overlapPx: mobileOverlap.overlapPx,
      });
    }

    await page.screenshot({ path: shotPath('03-home-en.png') });
    report.screenshots.push('qa/03-home-en.png');

    // Verify English sealed letter also available without winning
    await page.locator('[data-open="letter"]').click();
    await page.locator('dialog.dialog-letter[open]').waitFor({ state: 'visible' });
    await page.getByText(/A letter for ZiYi/).waitFor({ state: 'visible' });
    await page.getByText(/ordinary Saturday/).waitFor({ state: 'visible' });
    await page.locator('dialog.dialog-letter [data-close]').click();
    await page.locator('dialog.dialog-letter[open]').waitFor({ state: 'hidden' });
    console.log('[QA] Step 3 passed: Switched to English and verified letter');

    // Discover optional weekend/extra route buttons without assuming fixed nav count
    const routeIds = await page.evaluate(() =>
      [...document.querySelectorAll('.route [data-open]')].map((el) => el.getAttribute('data-open'))
    );
    const coreIds = new Set(['catch', 'pairs', 'wish', 'letter', 'keepsake']);
    report.optionalRouteButtons = routeIds.filter((id) => id && !coreIds.has(id));
    if (report.optionalRouteButtons.length > 0) {
      console.log(`[QA] Detected optional route feature(s): ${report.optionalRouteButtons.join(', ')}`);
      // Smoke-check opening & closing optional weekend dialog if clickable
      for (const optId of report.optionalRouteButtons) {
        const optBtn = page.locator(`[data-open="${optId}"]`).first();
        if ((await optBtn.isVisible()) && (await optBtn.isEnabled())) {
          await optBtn.click();
          const anyDialog = page.locator('dialog[open]');
          if (await anyDialog.isVisible().catch(() => false)) {
            await page.screenshot({ path: shotPath(`optional-${optId}.png`) });
            report.screenshots.push(`qa/optional-${optId}.png`);
            await page.locator('dialog[open] [data-close]').click();
            await anyDialog.waitFor({ state: 'hidden' });
          }
        }
      }
    }

    // 4. Play Matching (Pairs) game to victory using legitimate clicks
    await page.locator('[data-open="pairs"]').click();
    await page.locator('dialog.dialog-pairs[open]').waitFor({ state: 'visible' });
    await playPairsToVictory(page, report);
    report.screenshots.push('qa/04-pairs-flipped.png', 'qa/05-pairs-win.png');
    await page.locator('dialog.dialog-pairs [data-close]').click();
    await page.locator('dialog.dialog-pairs[open]').waitFor({ state: 'hidden' });

    await page.locator('.route-pairs.earned').waitFor({ state: 'attached' });
    const afterPairs = await checkProgressCount(page);
    assert.ok(afterPairs.earned >= 1, `Expected >=1 earned stamp after Pairs, got ${afterPairs.text}`);
    console.log(`[QA] Step 4 passed: Pairs won legitimately in ${report.pairsTurns} turns (progress: ${afterPairs.text})`);

    // 5. Play Sled (Catch) game to victory using legitimate canvas clicks from canvas pixels
    await page.locator('[data-open="catch"]').click();
    await page.locator('dialog.dialog-catch[open]').waitFor({ state: 'visible' });
    await playCatchToVictory(page, report);
    report.screenshots.push('qa/06-catch-playing.png', 'qa/07-catch-win.png');
    await page.locator('dialog.dialog-catch [data-close]').click();
    await page.locator('dialog.dialog-catch[open]').waitFor({ state: 'hidden' });

    await page.locator('.route-catch.earned').waitFor({ state: 'attached' });
    const afterCatch = await checkProgressCount(page);
    assert.ok(afterCatch.earned >= 2, `Expected >=2 earned stamps after Catch, got ${afterCatch.text}`);
    console.log(`[QA] Step 5 passed: Catch sled game won legitimately with ${report.catchCanvasClicks} clicks (progress: ${afterCatch.text})`);

    // 6. Save and edit a wish via real UI interactions
    await page.locator('[data-open="wish"]').click();
    await page.locator('dialog.dialog-wish[open]').waitFor({ state: 'visible' });
    const wishTextarea = page.locator('dialog.dialog-wish textarea');
    await wishTextarea.fill(INITIAL_WISH);
    await page.locator('dialog.dialog-wish .fold-wish').click();

    // Wait for the 900ms re-render in edition/app.js that mounts .edit-wish and shows .wish-saved
    await page.locator('dialog.dialog-wish .wish-scene.released .wish-saved').waitFor({ state: 'visible', timeout: 3000 });
    await page.locator('dialog.dialog-wish .edit-wish').waitFor({ state: 'visible', timeout: 3000 });
    await page.screenshot({ path: shotPath('08-wish-saved.png') });
    report.screenshots.push('qa/08-wish-saved.png');

    // Edit the saved wish
    await page.locator('dialog.dialog-wish .edit-wish').click();
    await wishTextarea.waitFor({ state: 'visible' });
    assert.equal(await wishTextarea.inputValue(), INITIAL_WISH, 'Initial wish text did not populate edit textarea');
    await wishTextarea.fill(EDITED_WISH);
    await page.locator('dialog.dialog-wish .fold-wish').click();
    await page.locator('dialog.dialog-wish .wish-scene.released .wish-saved').waitFor({ state: 'visible', timeout: 3000 });
    await page.locator('dialog.dialog-wish .edit-wish').waitFor({ state: 'visible', timeout: 3000 });
    await page.waitForTimeout(1000); // Allow setTimeout(renderWish(true), 900) to settle before closing
    await page.screenshot({ path: shotPath('09-wish-edited.png') });
    report.screenshots.push('qa/09-wish-edited.png');

    await page.locator('dialog.dialog-wish [data-close]').click();
    await page.locator('dialog.dialog-wish[open]').waitFor({ state: 'hidden' });
    await page.locator('.route-wish.earned').waitFor({ state: 'attached' });
    console.log('[QA] Step 6 passed: Wish saved and edited legitimately');

    // 7. Verify full progress unlocked WITHOUT test hooks & download actual postcard PNG
    const afterAll = await checkProgressCount(page);
    assert.ok(afterAll.earned >= 3, `Expected all 3 core stamps earned, got ${afterAll.text}`);

    const keepsakeBtn = page.locator('.keepsake-button');
    assert.equal(await keepsakeBtn.isDisabled(), false, 'Keepsake button must unlock after earning all stamps legitimately');
    assert.equal(
      await keepsakeBtn.evaluate((el) => el.classList.contains('unlocked')),
      true,
      'Keepsake button must have .unlocked class'
    );

    await page.screenshot({ path: shotPath('10-unlocked-home.png') });
    report.screenshots.push('qa/10-unlocked-home.png');

    await keepsakeBtn.click();
    await page.locator('dialog.dialog-keepsake[open]').waitFor({ state: 'visible' });
    const postcardCanvas = page.locator('dialog.dialog-keepsake canvas.postcard-preview');
    await postcardCanvas.waitFor({ state: 'visible' });

    const postcardPixelsOk = await postcardCanvas.evaluate((canvas) => {
      const ctx = canvas.getContext('2d');
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let nonZero = 0;
      for (let i = 0; i < data.length; i += 400) {
        if (data[i] + data[i + 1] + data[i + 2] > 0 && data[i + 3] > 0) nonZero += 1;
      }
      return { width: canvas.width, height: canvas.height, sampledNonZero: nonZero };
    });
    assert.equal(postcardPixelsOk.width, 1200, 'Postcard canvas width must be 1200');
    assert.equal(postcardPixelsOk.height, 800, 'Postcard canvas height must be 800');
    assert.ok(postcardPixelsOk.sampledNonZero > 50, 'Postcard canvas appears blank');

    await page.screenshot({ path: shotPath('11-keepsake-dialog.png') });
    report.screenshots.push('qa/11-keepsake-dialog.png');

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 10000 }),
      page.locator('dialog.dialog-keepsake .download-postcard').click(),
    ]);
    await download.saveAs(DOWNLOADED_POSTCARD_PATH);
    const pngInfo = await verifyPngFile(DOWNLOADED_POSTCARD_PATH, 1200, 800);
    report.postcardDownload = {
      suggestedFilename: download.suggestedFilename(),
      savedPath: 'qa/postcard-downloaded.png',
      ...pngInfo,
    };
    console.log(
      `[QA] Step 7 passed: Keepsake unlocked & postcard PNG downloaded (${pngInfo.width}x${pngInfo.height}, ${pngInfo.size} bytes)`
    );

    await page.locator('dialog.dialog-keepsake [data-close]').click();
    await page.locator('dialog.dialog-keepsake[open]').waitFor({ state: 'hidden' });

    // Exercise midnight fireworks button to confirm no runtime error
    await page.locator('.midnight-button').click();
    await page.waitForTimeout(200);

    // 8. Reload and verify persistence (language, all stamps, unlocked keepsake, edited wish)
    await page.reload({ waitUntil: 'load' });
    await page.getByRole('heading', { name: /Happy New Year, ZiYi/ }).waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'Language did not persist across reload');

    for (const id of ['catch', 'pairs', 'wish']) {
      await page.locator(`.route-${id}.earned`).waitFor({ state: 'attached' });
    }
    const afterReload = await checkProgressCount(page);
    assert.equal(afterReload.earned, afterAll.earned, `Progress did not persist across reload (${afterReload.text})`);
    assert.equal(await page.locator('.keepsake-button').isDisabled(), false, 'Keepsake unlocked state did not persist');

    // Verify edited wish persisted
    await page.locator('[data-open="wish"]').click();
    await page.locator('dialog.dialog-wish[open]').waitFor({ state: 'visible' });
    await page.locator('dialog.dialog-wish .wish-scene.released .wish-saved').waitFor({ state: 'visible' });
    await page.locator('dialog.dialog-wish .edit-wish').click();
    assert.equal(
      await page.locator('dialog.dialog-wish textarea').inputValue(),
      EDITED_WISH,
      'Edited wish did not persist across reload'
    );
    await page.locator('dialog.dialog-wish [data-close]').click();
    await page.locator('dialog.dialog-wish[open]').waitFor({ state: 'hidden' });

    await page.screenshot({ path: shotPath('12-reloaded-persisted.png') });
    report.screenshots.push('qa/12-reloaded-persisted.png');
    console.log('[QA] Step 8 passed: Reload persistence verified (language, stamps, unlocked keepsake, edited wish)');

    // 9. Assert zero runtime errors and zero unexpected requests
    assert.equal(report.pageErrors.length, 0, `Uncaught page errors:\n${report.pageErrors.join('\n')}`);
    assert.equal(report.consoleErrors.length, 0, `Console errors:\n${report.consoleErrors.join('\n')}`);
    assert.equal(
      report.unexpectedRequests.length,
      0,
      `Unexpected network requests:\n${JSON.stringify(report.unexpectedRequests, null, 2)}`
    );
    assert.equal(
      report.failedRequests.length,
      0,
      `Failed network requests:\n${JSON.stringify(report.failedRequests, null, 2)}`
    );

    console.log('\n[QA] SUMMARY REPORT');
    console.log(JSON.stringify(report, null, 2));
    console.log('\n[QA] ALL CHECKS PASSED');
  } finally {
    if (browser) await browser.close();
    if (target.tempHarness && !cli.keepHarness) {
      await unlink(TEMP_HARNESS_PATH).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error('\n[QA] FAILED:', err?.stack || err);
  process.exitCode = 1;
});
