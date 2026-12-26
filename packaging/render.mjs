#!/usr/bin/env node
/**
 * Snow Post Studio — Production Art-Export Utility
 *
 * Bundles an in-memory ESM entry importing `createWorld` from `../world/world.js`,
 * renders the centered 3D diorama in headless Playwright Chromium with WebGL on
 * a transparent 1280x1120 canvas, validates and alpha-bound crops it to
 * `../proofs/island.webp`, and composes a 1200x630 festive share card to
 * `../proofs/share.png`.
 *
 * Usage:
 *   node packaging/render.mjs          # Full art export (requires ../world/world.js)
 *   node packaging/render.mjs --check  # Independent browser/WebGL/WebP self-check
 */

import { access, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { chromium } from 'playwright';

const PACKAGING_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(PACKAGING_DIR, '..');
const NODE_MODULES_DIR = resolve(ROOT_DIR, 'node_modules');
const WORLD_ENTRY_PATH = resolve(ROOT_DIR, 'world', 'world.js');
const PROOFS_DIR = resolve(ROOT_DIR, 'proofs');
const ISLAND_OUT_PATH = resolve(PROOFS_DIR, 'island.webp');
const SHARE_OUT_PATH = resolve(PROOFS_DIR, 'share.png');

const CAPTURE_WIDTH = 1280;
const CAPTURE_HEIGHT = 1120;
const CROP_PADDING = 24;
const WEBP_QUALITY = 0.92;
const SHARE_WIDTH = 1200;
const SHARE_HEIGHT = 630;

// Validation thresholds for rejecting blank, tiny, or nontransparent frames.
const ALPHA_BBOX_THRESHOLD = 4;
const ALPHA_VISIBLE_THRESHOLD = 16;
const MIN_CONTENT_WIDTH = 180;
const MIN_CONTENT_HEIGHT = 140;
const MIN_VISIBLE_PIXELS = 14_000;
const MIN_TRANSPARENT_RATIO = 0.05;
const MIN_BORDER_TRANSPARENT_RATIO = 0.25;
const MIN_COLOR_STDDEV = 2.0;

const CHROMIUM_ARGS = [
  '--enable-webgl',
  '--ignore-gpu-blocklist',
  '--use-gl=angle',
  '--use-angle=swiftshader-webgl',
  '--enable-unsafe-swiftshader',
  '--disable-dev-shm-usage',
];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb.toFixed(1)} KB (${bytes.toLocaleString('en-US')} B)`;
}

function relPath(target) {
  return relative(ROOT_DIR, target) || target;
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function launchWebGLBrowser() {
  return chromium.launch({
    headless: true,
    args: CHROMIUM_ARGS,
  });
}

async function probeBrowserCapabilities(browser) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 240 },
    deviceScaleFactor: 1,
  });

  try {
    const webgl = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2', { alpha: true, antialias: true }) ||
        canvas.getContext('webgl', { alpha: true, antialias: true });
      if (!gl) return { ok: false, reason: 'Failed to create WebGL context' };
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        ok: true,
        version: gl.getParameter(gl.VERSION),
        vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      };
    });

    if (!webgl.ok) {
      throw new Error(`Headless Chromium WebGL unavailable: ${webgl.reason}`);
    }

    const webp = await page.evaluate(async (quality) => {
      const src = document.createElement('canvas');
      src.width = 32;
      src.height = 32;
      const sctx = src.getContext('2d');
      sctx.clearRect(0, 0, 32, 32);
      sctx.fillStyle = 'rgba(230, 164, 180, 0.9)';
      sctx.fillRect(8, 8, 16, 16);

      const dataUrl = src.toDataURL('image/webp', quality);
      if (!dataUrl.startsWith('data:image/webp;base64,')) {
        return { ok: false, reason: `Unexpected mime header: ${dataUrl.slice(0, 32)}` };
      }

      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('Failed to decode test WebP'));
        img.src = dataUrl;
      });

      const dst = document.createElement('canvas');
      dst.width = 32;
      dst.height = 32;
      const dctx = dst.getContext('2d');
      dctx.drawImage(img, 0, 0);
      const pixels = dctx.getImageData(0, 0, 32, 32).data;
      const cornerAlpha = pixels[3];
      const centerAlpha = pixels[(16 * 32 + 16) * 4 + 3];

      return {
        ok: cornerAlpha === 0 && centerAlpha >= 200,
        cornerAlpha,
        centerAlpha,
      };
    }, WEBP_QUALITY);

    if (!webp.ok) {
      throw new Error(
        `Transparent WebP encoding check failed (cornerAlpha=${webp.cornerAlpha}, centerAlpha=${webp.centerAlpha})`
      );
    }

    return { webgl, webp };
  } finally {
    await page.close();
  }
}

async function bundleWorldEntry() {
  if (!(await fileExists(WORLD_ENTRY_PATH))) {
    throw new Error(
      `World entry not found at ${WORLD_ENTRY_PATH}. Complete ../world/world.js before running full export.`
    );
  }

  const entrySource = `
import { createWorld } from '../world/world.js';

window.__snowpostMount = async function mountWorld() {
  const host = document.getElementById('host');
  if (!host) throw new Error('Missing #host container');
  if (typeof createWorld !== 'function') {
    throw new Error('Expected named export createWorld(host, options) from ../world/world.js');
  }
  const api = await Promise.resolve(createWorld(host, {
    onPick() {},
    reduced: true,
  }));
  if (api && typeof api.ready?.then === 'function') {
    await api.ready;
  }
  window.__snowpostWorld = api ?? null;
  const canvases = Array.from(host.querySelectorAll('canvas'));
  return {
    canvasCount: canvases.length,
    canvasSizes: canvases.map((c) => ({
      width: c.width,
      height: c.height,
      clientWidth: c.clientWidth,
      clientHeight: c.clientHeight,
    })),
  };
};
`;

  const result = await esbuild.build({
    stdin: {
      contents: entrySource,
      resolveDir: PACKAGING_DIR,
      loader: 'js',
      sourcefile: 'snowpost-render-entry.mjs',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: ['chrome120'],
    nodePaths: [NODE_MODULES_DIR],
    logLevel: 'silent',
  });

  if (!result.outputFiles || result.outputFiles.length === 0) {
    throw new Error('esbuild produced no output bundle');
  }

  return result.outputFiles[0].text;
}

async function captureWorldFrame(browser, bundleCode) {
  const context = await browser.newContext({
    viewport: { width: CAPTURE_WIDTH, height: CAPTURE_HEIGHT },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (url === 'https://snowpost.local/' || url === 'https://snowpost.local/index.html') {
        await route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: ${CAPTURE_WIDTH}px;
      height: ${CAPTURE_HEIGHT}px;
      overflow: hidden;
      background: transparent !important;
    }
    #host {
      position: fixed;
      inset: 0;
      width: ${CAPTURE_WIDTH}px;
      height: ${CAPTURE_HEIGHT}px;
      background: transparent !important;
    }
    #host canvas {
      display: block;
      background: transparent !important;
    }
  </style>
</head>
<body>
  <div id="host"></div>
  <script type="module" src="/entry.mjs"></script>
</body>
</html>`,
        });
        return;
      }
      if (url === 'https://snowpost.local/entry.mjs') {
        await route.fulfill({
          status: 200,
          contentType: 'application/javascript; charset=utf-8',
          body: bundleCode,
        });
        return;
      }
      if (url.startsWith('data:') || url.startsWith('blob:')) {
        await route.continue();
        return;
      }
      await route.abort();
    });

    await page.goto('https://snowpost.local/', { waitUntil: 'load' });

    const mountInfo = await page.evaluate(async () => {
      if (typeof window.__snowpostMount !== 'function') {
        throw new Error('Bundled mount hook did not initialize');
      }
      return window.__snowpostMount();
    });

    if (pageErrors.length > 0) {
      throw new Error(`World threw runtime error(s):\n  - ${pageErrors.join('\n  - ')}`);
    }

    if (mountInfo.canvasCount === 0) {
      throw new Error('createWorld did not mount any <canvas> inside #host');
    }

    // Allow shaders, textures, layout observers, and initial render frames to settle.
    await page.evaluate(async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const nextFrames = (count) =>
        new Promise((resolveFrames) => {
          let left = count;
          const step = () => {
            if (--left <= 0) resolveFrames();
            else requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      await nextFrames(12);
      await new Promise((r) => setTimeout(r, 350));
      await nextFrames(6);
    });

    if (pageErrors.length > 0) {
      throw new Error(`World threw runtime error(s) during settle:\n  - ${pageErrors.join('\n  - ')}`);
    }

    const rawPngBuffer = await page.screenshot({
      type: 'png',
      omitBackground: true,
    });

    return { rawPngBuffer, mountInfo, consoleErrors };
  } finally {
    await context.close();
  }
}

async function analyzeAndCropIsland(browser, rawPngBuffer) {
  const page = await browser.newPage({
    viewport: { width: CAPTURE_WIDTH, height: CAPTURE_HEIGHT },
    deviceScaleFactor: 1,
  });

  try {
    const rawDataUrl = `data:image/png;base64,${rawPngBuffer.toString('base64')}`;

    const result = await page.evaluate(
      async ({
        dataUrl,
        alphaBboxThreshold,
        alphaVisibleThreshold,
        padding,
        webpQuality,
      }) => {
        const img = new Image();
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = () => rej(new Error('Failed to decode raw screenshot PNG'));
          img.src = dataUrl;
        });

        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(img, 0, 0);

        const { data } = sctx.getImageData(0, 0, w, h);
        const totalPixels = w * h;

        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;
        let transparentPixels = 0;
        let visiblePixels = 0;
        let borderPixels = 0;
        let borderTransparentPixels = 0;

        // Running luma mean & M2 (Welford) on visible pixels to reject flat solid frames.
        let lumaCount = 0;
        let lumaMean = 0;
        let lumaM2 = 0;

        for (let y = 0; y < h; y++) {
          const isBorderY = y < 2 || y >= h - 2;
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];

            if (a <= alphaBboxThreshold) {
              transparentPixels++;
            } else {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }

            if (isBorderY || x < 2 || x >= w - 2) {
              borderPixels++;
              if (a <= alphaBboxThreshold) borderTransparentPixels++;
            }

            if (a >= alphaVisibleThreshold) {
              visiblePixels++;
              const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
              lumaCount++;
              const delta = luma - lumaMean;
              lumaMean += delta / lumaCount;
              lumaM2 += delta * (luma - lumaMean);
            }
          }
        }

        const cornerCoords = [
          [0, 0],
          [w - 1, 0],
          [0, h - 1],
          [w - 1, h - 1],
        ];
        const cornerAlphas = cornerCoords.map(([cx, cy]) => data[(cy * w + cx) * 4 + 3]);
        const lumaStdDev = lumaCount > 1 ? Math.sqrt(lumaM2 / (lumaCount - 1)) : 0;

        const stats = {
          rawWidth: w,
          rawHeight: h,
          totalPixels,
          visiblePixels,
          visibleRatio: visiblePixels / totalPixels,
          transparentPixels,
          transparentRatio: transparentPixels / totalPixels,
          borderTransparentRatio: borderPixels > 0 ? borderTransparentPixels / borderPixels : 0,
          cornerAlphas,
          lumaStdDev,
          bbox:
            maxX >= minX && maxY >= minY
              ? {
                  x: minX,
                  y: minY,
                  width: maxX - minX + 1,
                  height: maxY - minY + 1,
                }
              : null,
        };

        if (!stats.bbox) {
          return { stats, cropped: null };
        }

        const contentW = stats.bbox.width;
        const contentH = stats.bbox.height;
        // Even dimensions keep WebP chroma subsampling crisp and predictable.
        const rawOutW = contentW + padding * 2;
        const rawOutH = contentH + padding * 2;
        const outW = rawOutW % 2 === 0 ? rawOutW : rawOutW + 1;
        const outH = rawOutH % 2 === 0 ? rawOutH : rawOutH + 1;
        const offsetX = Math.floor((outW - contentW) / 2);
        const offsetY = Math.floor((outH - contentH) / 2);

        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const octx = outCanvas.getContext('2d');
        octx.clearRect(0, 0, outW, outH);
        octx.drawImage(
          srcCanvas,
          stats.bbox.x,
          stats.bbox.y,
          contentW,
          contentH,
          offsetX,
          offsetY,
          contentW,
          contentH
        );

        const webpDataUrl = outCanvas.toDataURL('image/webp', webpQuality);
        const pngDataUrl = outCanvas.toDataURL('image/png');

        // Re-verify encoded WebP keeps transparent corners.
        const verifyImg = new Image();
        await new Promise((res, rej) => {
          verifyImg.onload = res;
          verifyImg.onerror = () => rej(new Error('Failed to verify encoded WebP'));
          verifyImg.src = webpDataUrl;
        });
        const vCanvas = document.createElement('canvas');
        vCanvas.width = outW;
        vCanvas.height = outH;
        const vctx = vCanvas.getContext('2d');
        vctx.clearRect(0, 0, outW, outH);
        vctx.drawImage(verifyImg, 0, 0);
        const vData = vctx.getImageData(0, 0, outW, outH).data;
        const webpCornerAlphas = [
          vData[3],
          vData[(outW - 1) * 4 + 3],
          vData[((outH - 1) * outW) * 4 + 3],
          vData[((outH - 1) * outW + (outW - 1)) * 4 + 3],
        ];

        return {
          stats,
          cropped: {
            width: outW,
            height: outH,
            webpDataUrl,
            pngDataUrl,
            webpCornerAlphas,
          },
        };
      },
      {
        dataUrl: rawDataUrl,
        alphaBboxThreshold: ALPHA_BBOX_THRESHOLD,
        alphaVisibleThreshold: ALPHA_VISIBLE_THRESHOLD,
        padding: CROP_PADDING,
        webpQuality: WEBP_QUALITY,
      }
    );

    const { stats, cropped } = result;

    if (stats.rawWidth !== CAPTURE_WIDTH || stats.rawHeight !== CAPTURE_HEIGHT) {
      throw new Error(
        `Unexpected capture size ${stats.rawWidth}x${stats.rawHeight} (expected ${CAPTURE_WIDTH}x${CAPTURE_HEIGHT})`
      );
    }

    if (!stats.bbox || stats.visiblePixels === 0) {
      throw new Error('Rejected blank frame: 0 visible pixels rendered.');
    }

    if (stats.lumaStdDev < MIN_COLOR_STDDEV) {
      throw new Error(
        `Rejected blank/flat frame: visible luminance stddev ${stats.lumaStdDev.toFixed(2)} is below ${MIN_COLOR_STDDEV}.`
      );
    }

    const opaqueCorners = stats.cornerAlphas.filter((a) => a > ALPHA_BBOX_THRESHOLD);
    if (
      stats.transparentRatio < MIN_TRANSPARENT_RATIO ||
      stats.borderTransparentRatio < MIN_BORDER_TRANSPARENT_RATIO ||
      opaqueCorners.length > 0
    ) {
      throw new Error(
        `Rejected nontransparent frame: transparent=${(stats.transparentRatio * 100).toFixed(1)}%, ` +
          `borderTransparent=${(stats.borderTransparentRatio * 100).toFixed(1)}%, ` +
          `cornerAlphas=[${stats.cornerAlphas.join(', ')}]. Ensure WebGLRenderer uses { alpha: true } and clear alpha 0.`
      );
    }

    if (
      stats.bbox.width < MIN_CONTENT_WIDTH ||
      stats.bbox.height < MIN_CONTENT_HEIGHT ||
      stats.visiblePixels < MIN_VISIBLE_PIXELS
    ) {
      throw new Error(
        `Rejected tiny frame: content bounds ${stats.bbox.width}x${stats.bbox.height} ` +
          `(${stats.visiblePixels} visible px) below minimum ${MIN_CONTENT_WIDTH}x${MIN_CONTENT_HEIGHT} (${MIN_VISIBLE_PIXELS} px).`
      );
    }

    if (!cropped || !cropped.webpDataUrl.startsWith('data:image/webp;base64,')) {
      throw new Error('Failed to encode cropped island as WebP.');
    }

    if (cropped.webpCornerAlphas.some((a) => a > ALPHA_BBOX_THRESHOLD)) {
      throw new Error(
        `Encoded WebP lost corner transparency: [${cropped.webpCornerAlphas.join(', ')}].`
      );
    }

    const webpBuffer = Buffer.from(
      cropped.webpDataUrl.slice('data:image/webp;base64,'.length),
      'base64'
    );
    if (
      webpBuffer.length < 1024 ||
      webpBuffer.subarray(0, 4).toString('ascii') !== 'RIFF' ||
      webpBuffer.subarray(8, 12).toString('ascii') !== 'WEBP'
    ) {
      throw new Error(`Invalid WebP output buffer (${webpBuffer.length} bytes).`);
    }

    return {
      stats,
      croppedWidth: cropped.width,
      croppedHeight: cropped.height,
      webpBuffer,
      croppedPngDataUrl: cropped.pngDataUrl,
    };
  } finally {
    await page.close();
  }
}

async function loadOptionalFontFaces() {
  const specs = [
    {
      family: 'Fraunces',
      weight: 400,
      style: 'normal',
      file: resolve(NODE_MODULES_DIR, '@fontsource/fraunces/files/fraunces-latin-400-normal.woff2'),
    },
    {
      family: 'Fraunces',
      weight: 600,
      style: 'normal',
      file: resolve(NODE_MODULES_DIR, '@fontsource/fraunces/files/fraunces-latin-600-normal.woff2'),
    },
    {
      family: 'Fraunces',
      weight: 700,
      style: 'normal',
      file: resolve(NODE_MODULES_DIR, '@fontsource/fraunces/files/fraunces-latin-700-normal.woff2'),
    },
    {
      family: 'Fraunces',
      weight: 400,
      style: 'italic',
      file: resolve(NODE_MODULES_DIR, '@fontsource/fraunces/files/fraunces-latin-400-italic.woff2'),
    },
    {
      family: 'Nunito',
      weight: 400,
      style: 'normal',
      file: resolve(NODE_MODULES_DIR, '@fontsource/nunito/files/nunito-latin-400-normal.woff2'),
    },
    {
      family: 'Nunito',
      weight: 600,
      style: 'normal',
      file: resolve(NODE_MODULES_DIR, '@fontsource/nunito/files/nunito-latin-600-normal.woff2'),
    },
    {
      family: 'Nunito',
      weight: 700,
      style: 'normal',
      file: resolve(NODE_MODULES_DIR, '@fontsource/nunito/files/nunito-latin-700-normal.woff2'),
    },
  ];

  const rules = [];
  const loaded = [];

  for (const spec of specs) {
    if (!(await fileExists(spec.file))) continue;
    const data = await readFile(spec.file);
    const b64 = data.toString('base64');
    rules.push(
      `@font-face {
  font-family: '${spec.family}';
  font-style: ${spec.style};
  font-weight: ${spec.weight};
  font-display: block;
  src: url('data:font/woff2;base64,${b64}') format('woff2');
}`
    );
    loaded.push(`${spec.family}-${spec.weight}${spec.style === 'italic' ? 'i' : ''}`);
  }

  return { css: rules.join('\n'), loaded };
}

function buildStarfieldSvg() {
  // Deterministic Mulberry32 PRNG for reproducible starry midnight sky.
  let seed = 20270101;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const parts = [];

  // Subtle constellation arcs in the upper sky.
  parts.push(
    `<g stroke="rgba(242,210,155,0.12)" stroke-width="0.8" fill="none">
      <path d="M 108 118 L 178 92 L 246 112 L 314 82" />
      <path d="M 860 94 L 936 74 L 1018 106 L 1094 84" />
    </g>`
  );

  // Pinpoint stars across the sky.
  for (let i = 0; i < 115; i++) {
    const x = (36 + rand() * 1128).toFixed(1);
    const y = (34 + rand() * 562).toFixed(1);
    const r = (0.55 + Math.pow(rand(), 2.2) * 1.75).toFixed(2);
    const alpha = (0.18 + rand() * 0.68).toFixed(2);
    const tintRoll = rand();
    const fill =
      tintRoll < 0.52
        ? '#fff8eb'
        : tintRoll < 0.8
          ? '#f6d69d'
          : '#f3bfd0';
    parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${alpha}" />`);
  }

  // Delicate 4-point starlight glints.
  const glints = [
    { x: 112, y: 118, s: 7.5, c: '#f6d69d', o: 0.78 },
    { x: 314, y: 82, s: 5.5, c: '#f4c0d0', o: 0.65 },
    { x: 548, y: 112, s: 8.5, c: '#fce3b4', o: 0.8 },
    { x: 642, y: 78, s: 5.0, c: '#fff8ec', o: 0.62 },
    { x: 936, y: 74, s: 7.0, c: '#f6d69d', o: 0.72 },
    { x: 1094, y: 84, s: 6.0, c: '#f3bfd0', o: 0.68 },
    { x: 1118, y: 214, s: 5.0, c: '#fce3b4', o: 0.56 },
    { x: 520, y: 536, s: 6.5, c: '#f3bfd0', o: 0.55 },
  ];
  for (const g of glints) {
    const d = `M ${g.x} ${g.y - g.s} Q ${g.x} ${g.y} ${g.x + g.s} ${g.y} Q ${g.x} ${g.y} ${g.x} ${g.y + g.s} Q ${g.x} ${g.y} ${g.x - g.s} ${g.y} Q ${g.x} ${g.y} ${g.x} ${g.y - g.s} Z`;
    parts.push(`<path d="${d}" fill="${g.c}" opacity="${g.o}" />`);
  }

  // Soft winter snow motes drifting lightly in the foreground depth.
  const motes = [
    [94, 488, 2.2, 0.28],
    [474, 184, 2.6, 0.22],
    [576, 476, 2.8, 0.26],
    [654, 152, 2.0, 0.24],
    [1066, 496, 3.0, 0.22],
    [1132, 366, 2.2, 0.26],
    [826, 548, 2.4, 0.22],
    [438, 558, 1.8, 0.24],
  ];
  for (const [x, y, r, o] of motes) {
    parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6f2" opacity="${o}" />`);
  }

  // Crescent winter moon perched quietly in the upper-right sky.
  parts.push(
    `<g transform="translate(1078 136) rotate(-18)" opacity="0.82">
      <defs>
        <linearGradient id="moonGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff4db" />
          <stop offset="100%" stop-color="#e7ba78" />
        </linearGradient>
      </defs>
      <path d="M 0 -22 A 22 22 0 1 0 18 13 A 17 17 0 1 1 0 -22 Z" fill="url(#moonGrad)" />
    </g>`
  );

  return parts.join('\n');
}

function buildCornerOrnamentSvg(transform) {
  return `<g transform="${transform}">
    <path d="M 0 28 L 0 10 Q 0 0 10 0 L 28 0" fill="none" stroke="#f0cd95" stroke-width="1.6" stroke-linecap="round" />
    <path d="M 7 24 L 7 12 Q 7 7 12 7 L 24 7" fill="none" stroke="#e49db0" stroke-width="1" stroke-linecap="round" opacity="0.8" />
    <circle cx="0" cy="0" r="2.8" fill="#f7dca9" />
    <circle cx="14" cy="14" r="1.7" fill="#e6a4b4" opacity="0.85" />
    <path d="M 34 0 L 38 -3.5 L 42 0 L 38 3.5 Z" fill="#f0cd95" opacity="0.72" />
    <path d="M 0 34 L -3.5 38 L 0 42 L 3.5 38 Z" fill="#f0cd95" opacity="0.72" />
  </g>`;
}

function buildShareCardHtml({ fontCss, islandPngDataUrl }) {
  const starfield = buildStarfieldSvg();

  // Rose & gold winter stationery edge dashes (subtle airmail framing).
  const topTicks = [];
  for (let x = 104; x <= 1096; x += 28) {
    const color = ((x - 104) / 28) % 2 === 0 ? 'rgba(242,210,155,0.34)' : 'rgba(230,164,180,0.34)';
    topTicks.push(`<path d="M ${x} 16 L ${x + 11} 16 L ${x + 7} 20 L ${x - 4} 20 Z" fill="${color}" />`);
    topTicks.push(`<path d="M ${x} 610 L ${x + 11} 610 L ${x + 7} 614 L ${x - 4} 614 Z" fill="${color}" />`);
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    ${fontCss}

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: ${SHARE_WIDTH}px;
      height: ${SHARE_HEIGHT}px;
      overflow: hidden;
      background: #0b1026;
      -webkit-font-smoothing: antialiased;
      text-rendering: geometricPrecision;
    }

    .card {
      position: relative;
      width: ${SHARE_WIDTH}px;
      height: ${SHARE_HEIGHT}px;
      overflow: hidden;
      background:
        radial-gradient(560px 440px at 76% 52%, rgba(230, 154, 174, 0.17) 0%, rgba(230, 154, 174, 0.05) 45%, rgba(11, 16, 38, 0) 74%),
        radial-gradient(430px 360px at 75% 48%, rgba(244, 206, 140, 0.16) 0%, rgba(244, 206, 140, 0) 68%),
        radial-gradient(520px 400px at 20% 24%, rgba(56, 76, 146, 0.26) 0%, rgba(11, 16, 38, 0) 70%),
        radial-gradient(460px 320px at 26% 84%, rgba(186, 108, 134, 0.14) 0%, rgba(11, 16, 38, 0) 70%),
        linear-gradient(135deg, #090e22 0%, #121a39 46%, #181a38 72%, #0c1127 100%);
    }

    .layer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }

    /* Typography column */
    .copy {
      position: absolute;
      left: 84px;
      top: 0;
      bottom: 0;
      width: 500px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      z-index: 4;
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: #f0cf9b;
      margin-bottom: 18px;
    }

    .eyebrow-rule {
      width: 34px;
      height: 1px;
      background: linear-gradient(90deg, rgba(230, 164, 180, 0.25), #f0cf9b);
    }

    .title {
      margin: 0;
      padding-bottom: 4px;
      font-family: 'Fraunces', 'Iowan Old Style', Georgia, serif;
      font-size: 80px;
      font-weight: 600;
      line-height: 0.98;
      letter-spacing: -0.025em;
      background: linear-gradient(180deg, #fffcf6 0%, #faebd3 58%, #e9c58e 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      filter: drop-shadow(0 8px 24px rgba(5, 8, 22, 0.55));
    }

    .ornament-divider {
      display: flex;
      align-items: center;
      gap: 14px;
      margin: 26px 0 24px;
      width: 376px;
    }

    .ornament-line {
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, rgba(242, 210, 155, 0.72), rgba(230, 164, 180, 0.35), rgba(242, 210, 155, 0));
    }

    .ornament-line.left {
      flex: 0 0 64px;
      background: linear-gradient(90deg, rgba(230, 164, 180, 0.2), rgba(242, 210, 155, 0.78));
    }

    .greeting-row {
      display: flex;
      align-items: baseline;
      gap: 22px;
    }

    .year {
      font-family: 'Fraunces', Georgia, serif;
      font-size: 46px;
      font-style: italic;
      font-weight: 400;
      letter-spacing: 0.08em;
      color: #f3d29c;
      text-shadow: 0 4px 18px rgba(243, 210, 156, 0.24);
      line-height: 1;
    }

    .greeting-sep {
      width: 1px;
      height: 34px;
      align-self: center;
      background: linear-gradient(180deg, rgba(230, 164, 180, 0), rgba(230, 164, 180, 0.75), rgba(242, 210, 155, 0));
    }

    .zh-greeting {
      font-family: 'Songti SC', 'STSong', 'Noto Serif SC', 'Hiragino Mincho ProN', 'PingFang SC', serif;
      font-size: 44px;
      font-weight: 600;
      letter-spacing: 0.2em;
      color: #fcebf0;
      text-shadow: 0 4px 20px rgba(230, 164, 180, 0.28);
      line-height: 1.05;
    }

    .postal-footer {
      margin-top: 38px;
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .postal-caption {
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-family: 'Nunito', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .postal-caption-top {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #e9b1bf;
    }

    .postal-caption-sub {
      font-size: 13px;
      font-weight: 400;
      letter-spacing: 0.08em;
      color: rgba(246, 234, 224, 0.68);
    }

    /* Island diorama hero stage */
    .island-stage {
      position: absolute;
      right: 54px;
      top: 52px;
      width: 576px;
      height: 526px;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 3;
    }

    .island-halo {
      position: absolute;
      width: 440px;
      height: 440px;
      border-radius: 50%;
      background: radial-gradient(
        circle,
        rgba(250, 224, 180, 0.16) 0%,
        rgba(232, 164, 182, 0.11) 42%,
        rgba(12, 17, 39, 0) 72%
      );
      filter: blur(8px);
    }

    .island-shadow {
      position: absolute;
      bottom: 42px;
      width: 340px;
      height: 56px;
      border-radius: 50%;
      background: radial-gradient(ellipse at center, rgba(4, 7, 18, 0.62) 0%, rgba(4, 7, 18, 0) 74%);
      filter: blur(8px);
    }

    .island-img {
      position: relative;
      max-width: 540px;
      max-height: 492px;
      width: auto;
      height: auto;
      object-fit: contain;
      filter: drop-shadow(0 18px 34px rgba(4, 7, 20, 0.56));
    }
  </style>
</head>
<body>
  <div class="card">
    <!-- Starfield, moon & winter sky layer -->
    <svg class="layer" viewBox="0 0 ${SHARE_WIDTH} ${SHARE_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      ${starfield}

      <!-- Subtle dashed airmail flight arc linking typography to the island -->
      <path
        d="M 484 198 C 548 148, 622 146, 680 186"
        fill="none"
        stroke="rgba(242, 210, 155, 0.28)"
        stroke-width="1.25"
        stroke-dasharray="4 6"
        stroke-linecap="round"
      />
      <!-- Tiny folded paper-envelope glider along the flight arc -->
      <g transform="translate(604 157) rotate(6)">
        <path d="M -10 5 L 12 0 L -7 -7 L -4 0 Z" fill="#f4d5a0" opacity="0.82" />
        <path d="M -4 0 L 12 0 L -7 -7" fill="none" stroke="#c97b8e" stroke-width="0.9" opacity="0.8" />
      </g>

      <!-- Circular vintage winter postmark & wavy cancellation lines -->
      <g transform="translate(486 122) rotate(-11)" opacity="0.64">
        <defs>
          <path id="pmTopArc" d="M -35.5 0 A 35.5 35.5 0 1 1 35.5 0" />
          <path id="pmBottomArc" d="M -41 0 A 41 41 0 1 0 41 0" />
        </defs>
        <circle cx="0" cy="0" r="50" fill="none" stroke="#e8a6b7" stroke-width="1.4" />
        <circle cx="0" cy="0" r="45.5" fill="none" stroke="#f0cd95" stroke-width="0.7" stroke-dasharray="2 3" />
        <circle cx="0" cy="0" r="30" fill="none" stroke="#e8a6b7" stroke-width="0.9" />

        <text fill="#f3d4a2" font-family="Nunito, sans-serif" font-size="6.8" font-weight="700" letter-spacing="2.0">
          <textPath href="#pmTopArc" startOffset="50%" text-anchor="middle">SNOW POST · DISPATCH</textPath>
        </text>
        <text fill="#e8a6b7" font-family="Nunito, sans-serif" font-size="6.6" font-weight="700" letter-spacing="1.9">
          <textPath href="#pmBottomArc" startOffset="50%" text-anchor="middle">NORTHERN STAR · 2027</textPath>
        </text>

        <!-- Center date band & snowflake -->
        <line x1="-26" y1="-8" x2="26" y2="-8" stroke="#f0cd95" stroke-width="0.8" opacity="0.8" />
        <line x1="-26" y1="8" x2="26" y2="8" stroke="#f0cd95" stroke-width="0.8" opacity="0.8" />
        <text x="0" y="3" text-anchor="middle" fill="#fcecd4" font-family="Nunito, sans-serif" font-size="8.6" font-weight="700" letter-spacing="1.6">01·01·27</text>

        <!-- Wavy cancellation bars -->
        <g stroke="#e8a6b7" stroke-width="1.15" fill="none" stroke-linecap="round" opacity="0.72">
          <path d="M 56 -16 Q 68 -22 80 -16 T 104 -16 T 128 -16" />
          <path d="M 58 -5 Q 70 -11 82 -5 T 106 -5 T 130 -5" />
          <path d="M 58 6 Q 70 0 82 6 T 106 6 T 130 6" />
          <path d="M 56 17 Q 68 11 80 17 T 104 17 T 128 17" />
        </g>
      </g>
    </svg>

    <!-- Rose + gold winter stationery frame -->
    <svg class="layer" viewBox="0 0 ${SHARE_WIDTH} ${SHARE_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="goldFrameGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f6dba8" stop-opacity="0.7" />
          <stop offset="50%" stop-color="#e49eb0" stop-opacity="0.52" />
          <stop offset="100%" stop-color="#f2cd8e" stop-opacity="0.72" />
        </linearGradient>
        <linearGradient id="roseFrameGrad" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e8a4b5" stop-opacity="0.44" />
          <stop offset="50%" stop-color="#f4d49c" stop-opacity="0.34" />
          <stop offset="100%" stop-color="#e8a4b5" stop-opacity="0.46" />
        </linearGradient>
      </defs>

      <!-- Subtle stationery airmail border ticks -->
      ${topTicks.join('\n')}

      <!-- Outer & inner hairlines -->
      <rect x="26" y="26" width="${SHARE_WIDTH - 52}" height="${SHARE_HEIGHT - 52}" rx="12" fill="none" stroke="url(#goldFrameGrad)" stroke-width="1.25" />
      <rect x="36" y="36" width="${SHARE_WIDTH - 72}" height="${SHARE_HEIGHT - 72}" rx="7" fill="none" stroke="url(#roseFrameGrad)" stroke-width="0.9" />

      <!-- Four winter filigree corners -->
      ${buildCornerOrnamentSvg('translate(26 26)')}
      ${buildCornerOrnamentSvg(`translate(${SHARE_WIDTH - 26} 26) scale(-1 1)`)}
      ${buildCornerOrnamentSvg(`translate(26 ${SHARE_HEIGHT - 26}) scale(1 -1)`)}
      ${buildCornerOrnamentSvg(`translate(${SHARE_WIDTH - 26} ${SHARE_HEIGHT - 26}) scale(-1 -1)`)}
    </svg>

    <!-- Hero 3D Island Diorama -->
    <div class="island-stage">
      <div class="island-halo"></div>
      <div class="island-shadow"></div>
      <img class="island-img" src="${islandPngDataUrl}" alt="" />
    </div>

    <!-- Editorial Typography & Postal Motifs -->
    <div class="copy">
      <div class="eyebrow">
        <span class="eyebrow-rule"></span>
        <span>Winter Edition</span>
        <span style="color:#e6a4b4;">✦</span>
        <span>2027</span>
      </div>

      <h1 class="title">Snow Post</h1>

      <div class="ornament-divider">
        <span class="ornament-line left"></span>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2V22M2 12H22M5 5L19 19M19 5L5 19" stroke="#f2d29b" stroke-width="1.1" stroke-linecap="round" opacity="0.85" />
          <circle cx="12" cy="12" r="2.6" fill="#e6a4b4" />
        </svg>
        <span class="ornament-line"></span>
      </div>

      <div class="greeting-row">
        <span class="year">2027</span>
        <span class="greeting-sep"></span>
        <span class="zh-greeting">新年快乐</span>
      </div>

      <div class="postal-footer">
        <!-- Miniature perforated postage stamp + rose-gold wax seal -->
        <svg width="112" height="66" viewBox="0 0 112 66" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="stampBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#222449" />
              <stop offset="100%" stop-color="#35203b" />
            </linearGradient>
            <radialGradient id="sealGrad" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stop-color="#e694a8" />
              <stop offset="55%" stop-color="#b85b74" />
              <stop offset="100%" stop-color="#7c3348" />
            </radialGradient>
          </defs>

          <!-- Perforated stamp silhouette -->
          <rect x="3" y="4" width="54" height="58" rx="3" fill="url(#stampBg)" stroke="#f0cd95" stroke-width="1.2" stroke-dasharray="2.5 2.5" />
          <rect x="8.5" y="9.5" width="43" height="47" rx="1.5" fill="none" stroke="rgba(230,164,180,0.62)" stroke-width="0.9" />

          <!-- Tiny winter pine & star inside postage stamp -->
          <path d="M 30 18 L 22 32 H 27 L 20 43 H 40 L 33 32 H 38 Z" fill="#f3d49e" opacity="0.88" />
          <rect x="28.6" y="43" width="2.8" height="4.5" fill="#e6a4b4" />
          <circle cx="30" cy="14.5" r="1.5" fill="#fff6e0" />
          <text x="30" y="53.5" text-anchor="middle" fill="#f0cd95" font-family="Nunito, sans-serif" font-size="6.4" font-weight="700" letter-spacing="1.4">2027</text>

          <!-- Embossed rose-gold wax seal beside stamp -->
          <g transform="translate(84 36)">
            <circle cx="0" cy="0" r="20" fill="url(#sealGrad)" stroke="#f2cf96" stroke-width="1.15" />
            <circle cx="0" cy="0" r="15" fill="none" stroke="rgba(252,228,186,0.65)" stroke-width="0.85" stroke-dasharray="1.8 2.2" />
            <!-- Sealed envelope emblem inside wax seal -->
            <rect x="-8.5" y="-5.5" width="17" height="11" rx="1.2" fill="none" stroke="#fdecd0" stroke-width="1.1" />
            <path d="M -8 -5 L 0 1.4 L 8 -5" fill="none" stroke="#fdecd0" stroke-width="1.1" stroke-linejoin="round" />
          </g>
        </svg>

        <div class="postal-caption">
          <span class="postal-caption-top">Midnight Winter Post</span>
          <span class="postal-caption-sub">Season’s Greetings · Keepsake Diorama</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function renderShareCard(browser, islandPngDataUrl) {
  const { css: fontCss, loaded: loadedFonts } = await loadOptionalFontFaces();
  const html = buildShareCardHtml({ fontCss, islandPngDataUrl });

  const page = await browser.newPage({
    viewport: { width: SHARE_WIDTH, height: SHARE_HEIGHT },
    deviceScaleFactor: 1,
  });

  try {
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });

    const pngBuffer = await page.screenshot({
      type: 'png',
      omitBackground: false,
    });

    // Verify PNG header and exact 1200x630 dimensions from IHDR chunk.
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (pngBuffer.length < 24 || !pngBuffer.subarray(0, 8).equals(pngSig)) {
      throw new Error('Share card output is not a valid PNG.');
    }
    const width = pngBuffer.readUInt32BE(16);
    const height = pngBuffer.readUInt32BE(20);
    if (width !== SHARE_WIDTH || height !== SHARE_HEIGHT) {
      throw new Error(`Unexpected share card size ${width}x${height} (expected ${SHARE_WIDTH}x${SHARE_HEIGHT}).`);
    }

    return { pngBuffer, width, height, loadedFonts };
  } finally {
    await page.close();
  }
}

async function runCheck() {
  const browser = await launchWebGLBrowser();
  try {
    const { webgl, webp } = await probeBrowserCapabilities(browser);
    const { loaded: loadedFonts } = await loadOptionalFontFaces();
    const worldPresent = await fileExists(WORLD_ENTRY_PATH);

    console.log('render.mjs self-check passed:');
    console.log(`  esbuild: ${esbuild.version}`);
    console.log(`  WebGL: ${webgl.version} (${webgl.renderer})`);
    console.log(`  Transparent WebP: ok (cornerAlpha=${webp.cornerAlpha}, centerAlpha=${webp.centerAlpha})`);
    console.log(`  Local fonts: ${loadedFonts.length > 0 ? loadedFonts.join(', ') : 'none (system fallback)'}`);
    console.log(`  World entry (${relPath(WORLD_ENTRY_PATH)}): ${worldPresent ? 'present' : 'not present yet'}`);
  } finally {
    await browser.close();
  }
}

async function runExport() {
  const bundleCode = await bundleWorldEntry();
  const browser = await launchWebGLBrowser();

  try {
    const { webgl } = await probeBrowserCapabilities(browser);
    const { rawPngBuffer, mountInfo, consoleErrors } = await captureWorldFrame(browser, bundleCode);
    const island = await analyzeAndCropIsland(browser, rawPngBuffer);
    const share = await renderShareCard(browser, island.croppedPngDataUrl);

    await mkdir(PROOFS_DIR, { recursive: true });
    await writeFile(ISLAND_OUT_PATH, island.webpBuffer);
    await writeFile(SHARE_OUT_PATH, share.pngBuffer);

    const [islandStat, shareStat] = await Promise.all([
      stat(ISLAND_OUT_PATH),
      stat(SHARE_OUT_PATH),
    ]);

    console.log('Snow Post art export complete:');
    console.log(`  WebGL: ${webgl.version} (${webgl.renderer})`);
    console.log(
      `  Raw capture: ${island.stats.rawWidth}x${island.stats.rawHeight} ` +
        `(canvases=${mountInfo.canvasCount}, visible=${(island.stats.visibleRatio * 100).toFixed(1)}%, ` +
        `transparent=${(island.stats.transparentRatio * 100).toFixed(1)}%)`
    );
    console.log(
      `  Alpha bbox: x=${island.stats.bbox.x}, y=${island.stats.bbox.y}, ` +
        `${island.stats.bbox.width}x${island.stats.bbox.height} -> padded +${CROP_PADDING}px`
    );
    console.log(
      `  Island WebP: ${relPath(ISLAND_OUT_PATH)} — ${island.croppedWidth}x${island.croppedHeight}, ${formatBytes(islandStat.size)}`
    );
    console.log(
      `  Share PNG:   ${relPath(SHARE_OUT_PATH)} — ${share.width}x${share.height}, ${formatBytes(shareStat.size)}`
    );
    console.log(
      `  Fonts used:  ${share.loadedFonts.length > 0 ? share.loadedFonts.join(', ') : 'system fallback'}`
    );
    if (consoleErrors.length > 0) {
      console.warn(`  Console errors observed during capture (${consoleErrors.length}): ${consoleErrors.join(' | ')}`);
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help') || args.has('-h')) {
    console.log('Usage: node packaging/render.mjs [--check]');
    return;
  }
  if (args.has('--check')) {
    await runCheck();
    return;
  }
  await runExport();
}

main().catch((err) => {
  console.error(`render.mjs failed: ${err?.stack || err}`);
  process.exit(1);
});
