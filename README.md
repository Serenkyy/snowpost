# Snowpost

An interactive winter post office made for the first evening of 2027. A miniature snow globe you can explore: meet the capybara postmaster, play two stamp games, write a private wish, read a sealed letter, pull a weekend ticket and collect a postcard.

## The experience

- **3D snow island** built with Three.js — orbit by dragging, tap the capybara to say hello, tap the sky for a little sparkle. A transparent fallback illustration keeps the island glowing when WebGL is unavailable.
- **Catch starlight** — guide a little mail sled to catch five falling stars.
- **Stamp pairs** — a hand-drawn illustrated winter postage memory game.
- **New Year wish** — write a private wish, fold it into a star and keep it on this device (browser storage only).
- **A letter** — open the envelope, with a choice of Chinese or English.
- **Weekend lottery** — a decorated ticket press with twelve small real-world ideas, favourites and a cycle that never repeats until you have seen all of them.
- **Keepsake** — collect three stamp marks to unlock a downloadable illustrated postcard and a heart-firework finale.
- **Midnight** — a live local countdown, midnight sparkles and a replay button. Midnight never interrupts an open dialog.
- **Comfort controls** — reduced-motion support, sound off by default with generated UI tones, keyboard-operable controls and semantic dialogs. Language and progress are saved locally.

## Run locally

Needs Node 22+.

```sh
npm ci
npm run build
open dist/index.html
```

`dist/index.html` is standalone: scripts, styles, fonts and the fallback illustration are inlined, with no third-party requests or remote assets. Rebuilding does not call any external service.

For screenshots with Playwright (Chromium, WebKit and a software WebGL stack are already used in development):

```sh
node qa/visual.mjs
node qa/crossbrowser.mjs
```

## How it is built

| Path | Contents |
| --- | --- |
| `world/world.js` | Three.js diorama: procedural models, materials, ambient animation, raycast interactions |
| `arcade/` | The two games and their scoped styles |
| `dates/` | Ticket press module and its scoped styles |
| `edition/` | App shell, language copy, transitions, dialogs, sound, fireworks and postcard |
| `build.mjs` | Standalone esbuild bundle |
| `packaging/render.mjs` | Renders the real island to the transparent fallback and share card |
| `.github/workflows/pages.yml` | Builds and publishes `dist/` to GitHub Pages |

All artwork is original and procedural; no external images or audio are loaded. Fraunces and Nunito are bundled under the SIL Open Font License; Three.js retains its MIT notice.
