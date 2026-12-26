import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
};

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];
    const rel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const full = path.join(root, rel);
    const data = await readFile(full);
    const ext = path.extname(full);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', err => errors.push(String(err)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto(`http://127.0.0.1:${port}/qa/postcard-preview.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__POSTCARD_READY__ === true, null, { timeout: 10000 });

  const fontStatus = await page.evaluate(() => [...document.fonts].map(f => `${f.family}:${f.weight}:${f.status}`));
  console.log('Fonts:', fontStatus.join(', '));
  if (errors.length) console.error('Errors:', errors);

  await page.locator('#card-zh').screenshot({ path: path.join(root, 'qa/postcard-zh-v2.png') });
  await page.locator('#card-en').screenshot({ path: path.join(root, 'qa/postcard-en-v2.png') });
  console.log('Saved qa/postcard-zh-v2.png and qa/postcard-en-v2.png');
} finally {
  await browser.close();
  server.close();
}
