import { build } from 'esbuild';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const proofMode = process.env.SNOWPOST_PROOF_STUBS === '1';
const proofWithRealArcade = proofMode && process.env.SNOWPOST_REAL_ARCADE === '1';
// Proof builds (stub world/arcade) are written to qa/ only, never to dist/ or proofs/.
const outputDirectory = path.join(root, proofMode ? 'qa' : 'dist');
const outputFile = path.join(outputDirectory, proofMode ? 'preview.html' : 'index.html');
const worldFile = path.join(root, proofMode ? 'proofs/world.stub.js' : 'world/world.js');
const gamesFile = path.join(root, proofMode && !proofWithRealArcade ? 'proofs/games.stub.js' : 'arcade/games.js');
const gamesCss = path.join(root, proofMode && !proofWithRealArcade ? 'proofs/games.stub.css' : 'arcade/games.css');
const datesFile = path.join(root, 'dates/dates.js');
const datesCss = path.join(root, 'dates/dates.css');

{
  const missing = [];
  for (const file of proofMode ? [datesFile, datesCss] : [worldFile, gamesFile, gamesCss, datesFile, datesCss]) {
    try { await access(file, constants.R_OK); } catch { missing.push(path.relative(root, file)); }
  }
  if (missing.length) {
    throw new Error(`Snowpost ${proofMode ? 'proof' : 'final'} build needs the sibling modules: ${missing.join(', ')}. Use SNOWPOST_PROOF_STUBS=1 only for proofs; proof stubs are never written to dist/.`);
  }
}

const fallbackPath = path.join(root, 'proofs/island.webp');
let fallbackImage = '';
try {
  fallbackImage = `data:image/webp;base64,${(await readFile(fallbackPath)).toString('base64')}`;
} catch {
  if (!proofMode) throw new Error('Final build requires proofs/island.webp (run: node packaging/render.mjs).');
}

const entry = `
  import { initSnowpost } from ${JSON.stringify(path.join(root, 'edition/app.js'))};
  import { createWorld } from ${JSON.stringify(worldFile)};
  import { mountGame } from ${JSON.stringify(gamesFile)};
  import ${JSON.stringify(path.join(root, 'edition/styles.css'))};
  import { mountDates } from ${JSON.stringify(datesFile)};
  import ${JSON.stringify(gamesCss)};
  import ${JSON.stringify(datesCss)};
  initSnowpost({ createWorld, mountGame, mountDates, fallbackImage: ${JSON.stringify(fallbackImage)} });
`;

const fontData = async file => `data:font/woff2;base64,${(await readFile(file)).toString('base64')}`;
const fraunces = await fontData(path.join(root, 'node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff2'));
const nunito = await fontData(path.join(root, 'node_modules/@fontsource/nunito/files/nunito-latin-700-normal.woff2'));

const result = await build({
  stdin: { contents: entry, resolveDir: root, sourcefile: 'snowpost-entry.js', loader: 'js' },
  bundle: true,
  write: false,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
  outdir: outputDirectory,
  entryNames: 'snowpost',
  logLevel: 'info',
  plugins: [{
    name: 'embed-snowpost-fonts',
    setup(pluginBuild) {
      pluginBuild.onLoad({ filter: /edition\/styles\.css$/ }, async args => ({
        contents: (await readFile(args.path, 'utf8')).replaceAll('__FRAUNCES__', fraunces).replaceAll('__NUNITO__', nunito),
        loader: 'css',
      }));
    },
  }],
});

const js = result.outputFiles.find(file => file.path.endsWith('.js'))?.text;
const css = result.outputFiles.find(file => file.path.endsWith('.css'))?.text;
if (!js || !css) throw new Error('Snowpost bundle did not produce both JavaScript and CSS.');

const favicon = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#142849"/><path d="M9 16h46v33H9z" fill="#f7eedc" stroke="#e5c160" stroke-width="3"/><path d="m10 18 22 17 22-17" fill="none" stroke="#b83549" stroke-width="4"/><path d="m47 8 2.5 6.5 6.5 2.5-6.5 2.5L47 26l-2.5-6.5L38 17l6.5-2.5z" fill="#e5c160"/></svg>')}`;
const licenses = `<!-- Snowpost original interface. Bundled fonts: Fraunces © The Fraunces Project Authors; Nunito © The Nunito Project Authors. Both licensed under SIL Open Font License 1.1. Runtime libraries retain their bundled license comments. -->`;
const html = `<!doctype html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <meta name="theme-color" content="#101f3b">
  <meta name="description" content="A private interactive New Year postcard.">
  <meta property="og:title" content="Snowpost · 2027">
  <meta property="og:description" content="A little winter post office by the sea of stars.">
  <meta property="og:type" content="website">
  <meta property="og:image" content="https://serenkyy.github.io/snowpost/share.png">
  <meta name="twitter:card" content="summary_large_image">
  <title>Snowpost · 2027</title>
  <link rel="icon" href="${favicon}">
  ${licenses}
  <style>${css}</style>
</head>
<body>
  <noscript>This interactive postcard needs JavaScript enabled.</noscript>
  <script>/* Snowpost application bundle */${js}</script>
</body>
</html>`;

if (!proofMode && /proof-world|proof-game|Preview mode: complete/.test(html)) {
  throw new Error('Final Snowpost build unexpectedly contains proof stub code; refusing to write dist/.');
}

await mkdir(outputDirectory, { recursive: true });
await writeFile(outputFile, html);
if (!proofMode) {
  await writeFile(path.join(outputDirectory, '.nojekyll'), '');
  await writeFile(path.join(outputDirectory, 'share.png'), await readFile(path.join(root, 'proofs/share.png')));
}
console.log(`Built ${path.relative(root, outputFile)} (${Math.round(Buffer.byteLength(html) / 1024)} KiB)`);
