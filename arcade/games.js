// Snow Post Office Arcade — Catch & Pairs Mini-Games
// ES module export: mountGame(root, id, { zh, win, sound, reduced }) -> cleanup()

let uidSeq = 0;
function uid(prefix) {
  uidSeq += 1;
  return `${prefix}-${uidSeq}`;
}

function safeCall(fn, ...args) {
  if (typeof fn === 'function') {
    try {
      fn(...args);
    } catch {
      // Never let a parent callback error crash the mini-game loop
    }
  }
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function el(tag, className, attrs) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
  }
  return node;
}

function setSvgHtml(container, svgMarkup) {
  container.innerHTML = svgMarkup;
  return container.firstElementChild;
}

// ============================================================================
// CUSTOM SVG ARTWORK (No emoji, handmade Snow Post Office illustrations)
// ============================================================================

function svgStarIcon(filled) {
  if (filled) {
    return `<svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill="#fbf0cf" opacity="0.72"/>
      <path d="M14 3.4l2.9 6.2 6.8.9-5 4.7 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.7 6.8-.9z"
        fill="#f3c456" stroke="#182a46" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="11.6" cy="11.6" r="1.4" fill="#fffdf8" opacity="0.88"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
    <path d="M14 4.2l2.6 5.5 6.1.8-4.5 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.5-4.2 6.1-.8z"
      fill="#f3e8d4" stroke="#8a96a8" stroke-width="1.4" stroke-dasharray="2.4 2" stroke-linejoin="round"/>
  </svg>`;
}

function svgArrowIcon(dir) {
  const path = dir === 'left'
    ? 'M14.5 5.5L8 12l6.5 6.5'
    : 'M9.5 5.5L16 12l-6.5 6.5';
  const shaft = dir === 'left'
    ? 'M8.8 12h9.7'
    : 'M5.5 12h9.7';
  return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="${shaft}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function svgShuffleIcon() {
  return `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="M4 7h4.2c1.4 0 2.5.7 3.3 1.9l2.7 4.2c.8 1.2 1.9 1.9 3.3 1.9H20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M17.5 12.2L20.4 15l-2.9 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M4 17h4.2c1.1 0 2-.4 2.7-1.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M13.3 9.2c.7-.8 1.6-1.2 2.7-1.2H20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M17.5 5.2L20.4 8l-2.9 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function svgPostmarkCancel() {
  return `<svg viewBox="0 0 36 36" width="24" height="24" aria-hidden="true">
    <circle cx="18" cy="18" r="14.5" fill="#fffdf8" fill-opacity="0.86" stroke="#c44352" stroke-width="1.8" stroke-dasharray="3 2"/>
    <circle cx="18" cy="18" r="10.2" fill="none" stroke="#c44352" stroke-width="1.2"/>
    <path d="M18 11.8l1.6 3.5 3.8.5-2.8 2.6.7 3.8-3.3-1.8-3.3 1.8.7-3.8-2.8-2.6 3.8-.5z" fill="#dfa639" stroke="#c44352" stroke-width="1"/>
  </svg>`;
}

function svgCapybaraSealBadge() {
  const clipId = uid('spg-seal-clip');
  return `<svg class="spg-win-badge" viewBox="0 0 96 96" aria-hidden="true">
    <!-- Scalloped commemorative wax-gold postmark -->
    <g>
      <circle cx="48" cy="48" r="44" fill="#fbf0cf" stroke="#dfa639" stroke-width="2.2" stroke-dasharray="4 3"/>
      <circle cx="48" cy="48" r="38" fill="#c44352" stroke="#182a46" stroke-width="2"/>
      <circle cx="48" cy="48" r="32.5" fill="#fbf6ec" stroke="#dfa639" stroke-width="1.6"/>
      <!-- Tiny snow sky backdrop -->
      <clipPath id="${clipId}">
        <circle cx="48" cy="48" r="31.5"/>
      </clipPath>
      <g clip-path="url(#${clipId})">
        <rect x="14" y="14" width="68" height="44" fill="#d7e8f3"/>
        <ellipse cx="48" cy="70" rx="34" ry="18" fill="#fffdf8"/>
        <!-- Little golden stars in sky -->
        <path d="M27 29l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="#dfa639"/>
        <path d="M69 28l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z" fill="#dfa639"/>
        <circle cx="34" cy="23" r="1.4" fill="#fffdf8"/>
        <circle cx="63" cy="22" r="1.4" fill="#fffdf8"/>
        <!-- Capybara body & shoulders -->
        <ellipse cx="48" cy="68" rx="18" ry="13" fill="#b77e52" stroke="#182a46" stroke-width="2"/>
        <!-- Pink knitted scarf -->
        <path d="M32 60c4.5 5 27.5 5 32 0l1.5 7.5c-6 4.8-29 4.8-35 0z" fill="#e49aa5" stroke="#182a46" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M36 62.6v4.6M43 64.2v4.8M51 64.2v4.8M59 62.6v4.6" stroke="#f8e2e6" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M55 64l6 9.5-6.8 2-4.2-9z" fill="#e49aa5" stroke="#182a46" stroke-width="1.7" stroke-linejoin="round"/>
        <!-- Capybara head -->
        <ellipse cx="35" cy="40" rx="4.2" ry="5" transform="rotate(-18 35 40)" fill="#a86f46" stroke="#182a46" stroke-width="1.8"/>
        <ellipse cx="61" cy="40" rx="4.2" ry="5" transform="rotate(18 61 40)" fill="#a86f46" stroke="#182a46" stroke-width="1.8"/>
        <rect x="31" y="37" width="34" height="26" rx="13" fill="#c1875a" stroke="#182a46" stroke-width="2"/>
        <!-- Soft muzzle -->
        <ellipse cx="48" cy="54.5" rx="10.5" ry="6.6" fill="#d8a880"/>
        <!-- Happy curved eyes -->
        <path d="M38.5 47.2c1.6-2 4.2-2 5.8 0" fill="none" stroke="#182a46" stroke-width="2" stroke-linecap="round"/>
        <path d="M51.7 47.2c1.6-2 4.2-2 5.8 0" fill="none" stroke="#182a46" stroke-width="2" stroke-linecap="round"/>
        <!-- Rosy cheeks -->
        <ellipse cx="36.2" cy="52" rx="3.1" ry="2" fill="#e49aa5" opacity="0.82"/>
        <ellipse cx="59.8" cy="52" rx="3.1" ry="2" fill="#e49aa5" opacity="0.82"/>
        <!-- Nose & tender smile -->
        <ellipse cx="48" cy="52.6" rx="2.4" ry="1.7" fill="#182a46"/>
        <path d="M45.6 55.8c1.1 1.4 3.7 1.4 4.8 0" fill="none" stroke="#182a46" stroke-width="1.6" stroke-linecap="round"/>
        <!-- Plump tangerine on head with teal leaf -->
        <ellipse cx="48" cy="31.2" rx="8.4" ry="6.8" fill="#eb8d36" stroke="#182a46" stroke-width="1.8"/>
        <path d="M44.5 29c1.5-1.5 4.2-1.8 6-.8" fill="none" stroke="#f9d292" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M48 24.8c2.2-3.4 6.2-3.4 7.8-1-2 2.4-5.2 2.8-7.8 1z" fill="#235c66" stroke="#182a46" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M48 25.2v-2.4" stroke="#182a46" stroke-width="1.6" stroke-linecap="round"/>
      </g>
    </g>
  </svg>`;
}

// Perforated postage stamp frame helper
function stampShell(bgFill, accentStroke, numLabel, innerMarkup) {
  const maskId = uid(`spg-perf-${numLabel}`);
  return `<svg class="spg-card-svg" viewBox="0 0 120 140" aria-hidden="true">
    <defs>
      <mask id="${maskId}">
        <rect x="0" y="0" width="120" height="140" fill="white"/>
        <!-- Perforation notches along all 4 edges -->
        <g fill="black">
          <circle cx="14" cy="0" r="4.2"/><circle cx="32" cy="0" r="4.2"/><circle cx="50" cy="0" r="4.2"/><circle cx="68" cy="0" r="4.2"/><circle cx="86" cy="0" r="4.2"/><circle cx="104" cy="0" r="4.2"/>
          <circle cx="14" cy="140" r="4.2"/><circle cx="32" cy="140" r="4.2"/><circle cx="50" cy="140" r="4.2"/><circle cx="68" cy="140" r="4.2"/><circle cx="86" cy="140" r="4.2"/><circle cx="104" cy="140" r="4.2"/>
          <circle cx="0" cy="16" r="4.2"/><circle cx="0" cy="36" r="4.2"/><circle cx="0" cy="56" r="4.2"/><circle cx="0" cy="76" r="4.2"/><circle cx="0" cy="96" r="4.2"/><circle cx="0" cy="116" r="4.2"/>
          <circle cx="120" cy="16" r="4.2"/><circle cx="120" cy="36" r="4.2"/><circle cx="120" cy="56" r="4.2"/><circle cx="120" cy="76" r="4.2"/><circle cx="120" cy="96" r="4.2"/><circle cx="120" cy="116" r="4.2"/>
        </g>
      </mask>
    </defs>
    <g mask="url(#${maskId})">
      <rect x="0" y="0" width="120" height="140" rx="4" fill="#fffdf8"/>
      <rect x="9" y="9" width="102" height="122" rx="5" fill="${bgFill}" stroke="${accentStroke}" stroke-width="2"/>
      <rect x="13" y="13" width="94" height="114" rx="3" fill="none" stroke="${accentStroke}" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="3 2.5"/>
      ${innerMarkup}
      <!-- Tiny postage denomination pill -->
      <rect x="16" y="16" width="22" height="14" rx="4" fill="#fffdf8" fill-opacity="0.92" stroke="#182a46" stroke-opacity="0.24" stroke-width="1"/>
      <text x="27" y="26.2" text-anchor="middle" font-size="9.5" font-weight="800" fill="#182a46" font-family="Nunito, system-ui, sans-serif">${numLabel}</text>
    </g>
  </svg>`;
}

function svgStampBack() {
  return `<svg class="spg-card-svg" viewBox="0 0 120 140" aria-hidden="true">
    <rect x="2" y="2" width="116" height="136" rx="7" fill="#fffdf8"/>
    <rect x="8" y="8" width="104" height="124" rx="6" fill="#235c66" stroke="#182a46" stroke-width="2"/>
    <rect x="14" y="14" width="92" height="112" rx="4" fill="none" stroke="#f2c96b" stroke-width="1.3" stroke-dasharray="3.5 2.5" opacity="0.82"/>
    <!-- Woven diamond postage quilt -->
    <g stroke="#d7e8f3" stroke-opacity="0.18" stroke-width="1.1" fill="none">
      <path d="M18 36L60 18l42 18-42 18z"/>
      <path d="M18 70L60 52l42 18-42 18z"/>
      <path d="M18 104L60 86l42 18-42 18z"/>
    </g>
    <!-- Center medallion with snowflake-star -->
    <circle cx="60" cy="70" r="24" fill="#182a46" stroke="#f2c96b" stroke-width="2"/>
    <circle cx="60" cy="70" r="19" fill="none" stroke="#d7e8f3" stroke-width="1" stroke-dasharray="2.2 2.4" opacity="0.72"/>
    <g stroke="#f6d475" stroke-width="2" stroke-linecap="round">
      <line x1="60" y1="56" x2="60" y2="84"/>
      <line x1="46" y1="70" x2="74" y2="70"/>
      <line x1="50.5" y1="60.5" x2="69.5" y2="79.5"/>
      <line x1="69.5" y1="60.5" x2="50.5" y2="79.5"/>
    </g>
    <circle cx="60" cy="70" r="4.5" fill="#e49aa5" stroke="#182a46" stroke-width="1.5"/>
    <!-- Corner snow pips -->
    <circle cx="24" cy="24" r="2.2" fill="#f2c96b"/>
    <circle cx="96" cy="24" r="2.2" fill="#f2c96b"/>
    <circle cx="24" cy="116" r="2.2" fill="#f2c96b"/>
    <circle cx="96" cy="116" r="2.2" fill="#f2c96b"/>
  </svg>`;
}

const STAMP_DESIGNS = [
  {
    key: 'capybara',
    zh: '暖柚水豚',
    en: 'Tangerine Capybara',
    svg: () => stampShell(
      '#f8e4e7',
      '#c44352',
      '01',
      `
      <circle cx="88" cy="30" r="10" fill="#fbf0cf" opacity="0.8"/>
      <circle cx="92" cy="48" r="2.2" fill="#fffdf8"/>
      <circle cx="26" cy="48" r="2" fill="#fffdf8"/>
      <!-- Snow hill base -->
      <path d="M10 112c22-10 78-10 100 0v18H10z" fill="#fffdf8"/>
      <!-- Capybara shoulders -->
      <ellipse cx="60" cy="108" rx="28" ry="18" fill="#b77e52" stroke="#182a46" stroke-width="2.4"/>
      <!-- Cozy knitted pink scarf -->
      <path d="M35 93c8 7.5 42 7.5 50 0l2.5 11.5c-9 6.8-46 6.8-55 0z" fill="#e49aa5" stroke="#182a46" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M42 97v7M52 99v7.5M63 99v7.5M74 97v7" stroke="#fffdf8" stroke-opacity="0.7" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M70 98l9 15-10 3-6.5-14z" fill="#e49aa5" stroke="#182a46" stroke-width="2.1" stroke-linejoin="round"/>
      <!-- Ears -->
      <ellipse cx="40" cy="62" rx="6" ry="7.2" transform="rotate(-18 40 62)" fill="#a56d44" stroke="#182a46" stroke-width="2.2"/>
      <ellipse cx="80" cy="62" rx="6" ry="7.2" transform="rotate(18 80 62)" fill="#a56d44" stroke="#182a46" stroke-width="2.2"/>
      <!-- Head -->
      <rect x="33" y="57" width="54" height="39" rx="19.5" fill="#c1875a" stroke="#182a46" stroke-width="2.5"/>
      <ellipse cx="60" cy="83" rx="16.5" ry="10.2" fill="#daa982"/>
      <!-- Eyes, blush, nose -->
      <path d="M44 72.5c2.4-2.8 6.4-2.8 8.8 0" fill="none" stroke="#182a46" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M67.2 72.5c2.4-2.8 6.4-2.8 8.8 0" fill="none" stroke="#182a46" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="42" cy="79.5" rx="4.8" ry="3" fill="#e49aa5" opacity="0.88"/>
      <ellipse cx="78" cy="79.5" rx="4.8" ry="3" fill="#e49aa5" opacity="0.88"/>
      <ellipse cx="60" cy="79.5" rx="3.8" ry="2.6" fill="#182a46"/>
      <path d="M56 84.5c2 2.2 6 2.2 8 0" fill="none" stroke="#182a46" stroke-width="2.1" stroke-linecap="round"/>
      <!-- Tangerine on head -->
      <ellipse cx="60" cy="48" rx="12.5" ry="10" fill="#eb8d36" stroke="#182a46" stroke-width="2.2"/>
      <path d="M54.5 44.5c2.4-2 6.2-2.4 8.8-1" fill="none" stroke="#fde0a6" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M60 38.2c3.5-5 9.8-5 12-1.2-3 3.4-7.8 3.8-12 1.2z" fill="#235c66" stroke="#182a46" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M60 38.8v-3.5" stroke="#182a46" stroke-width="2" stroke-linecap="round"/>
      `
    )
  },
  {
    key: 'mailbox',
    zh: '红邮筒',
    en: 'Snow Mailbox',
    svg: () => stampShell(
      '#dcecf6',
      '#235c66',
      '02',
      `
      <!-- Gentle snow dots -->
      <circle cx="88" cy="30" r="2.6" fill="#fffdf8"/>
      <circle cx="30" cy="44" r="2.2" fill="#fffdf8"/>
      <circle cx="96" cy="54" r="2.2" fill="#fffdf8"/>
      <circle cx="26" cy="78" r="2.4" fill="#fffdf8"/>
      <!-- Snowbank -->
      <path d="M10 108c24-11 76-11 100 0v22H10z" fill="#fffdf8"/>
      <!-- Postbase -->
      <rect x="49" y="96" width="22" height="22" rx="3" fill="#182a46"/>
      <!-- Mailbox cylindrical body -->
      <path d="M36 56c0-14 10.5-23 24-23s24 9 24 23v44H36z" fill="#c44352" stroke="#182a46" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Highlight stripe -->
      <path d="M43 56c0-8 5-14 11-16" fill="none" stroke="#e49aa5" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
      <!-- Mail slot + peeking letter -->
      <rect x="43" y="57" width="34" height="7" rx="3.5" fill="#182a46"/>
      <g transform="rotate(-7 62 60)">
        <rect x="52" y="50" width="24" height="15" rx="2.5" fill="#fffdf8" stroke="#182a46" stroke-width="1.9"/>
        <path d="M53 51.5l11 7 11-7" fill="none" stroke="#182a46" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="64" cy="58.5" r="2.5" fill="#c44352"/>
      </g>
      <!-- Brass badge on mailbox -->
      <circle cx="60" cy="82" r="9.5" fill="#fbf0cf" stroke="#182a46" stroke-width="2"/>
      <path d="M60 76.2l1.6 3.5 3.8.5-2.8 2.6.7 3.8-3.3-1.8-3.3 1.8.7-3.8-2.8-2.6 3.8-.5z" fill="#dfa639"/>
      <!-- Fluffy snow cap on roof -->
      <path d="M32 50c1-13 13-22 28-22s27 9 28 22c-6 3-12 2-17-1-5 4-15 4-21 0-6 3-13 4-18 1z" fill="#fffdf8" stroke="#182a46" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Snow tufts at foot -->
      <ellipse cx="44" cy="116" rx="14" ry="6" fill="#edf5fb" stroke="#182a46" stroke-opacity="0.18" stroke-width="1.4"/>
      <ellipse cx="76" cy="117" rx="13" ry="5.5" fill="#edf5fb" stroke="#182a46" stroke-opacity="0.18" stroke-width="1.4"/>
      `
    )
  },
  {
    key: 'snowman',
    zh: '雪人玩偶',
    en: 'Snowman Toy',
    svg: () => stampShell(
      '#245963',
      '#182a46',
      '03',
      `
      <!-- Twinkling winter sky -->
      <circle cx="88" cy="28" r="2.4" fill="#fbf0cf"/>
      <circle cx="32" cy="46" r="2" fill="#d7e8f3"/>
      <circle cx="94" cy="58" r="2.2" fill="#d7e8f3"/>
      <circle cx="24" cy="80" r="2" fill="#d7e8f3"/>
      <!-- Snow ground -->
      <path d="M10 112c24-9 76-9 100 0v18H10z" fill="#edf5fb"/>
      <!-- Twig arms -->
      <path d="M37 86l-13-9M29 81l-4 6" stroke="#182a46" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M83 86l13-8" stroke="#182a46" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Tiny envelope in snowman's hand -->
      <g transform="rotate(14 96 76)">
        <rect x="86" y="70" width="16" height="12" rx="2" fill="#fffdf8" stroke="#182a46" stroke-width="1.7"/>
        <path d="M87 71l7 5 7-5" fill="none" stroke="#c44352" stroke-width="1.5"/>
      </g>
      <!-- Lower snowball -->
      <circle cx="60" cy="98" r="23" fill="#fffdf8" stroke="#182a46" stroke-width="2.4"/>
      <!-- Buttons -->
      <circle cx="60" cy="93" r="2.8" fill="#182a46"/>
      <circle cx="60" cy="104" r="2.8" fill="#182a46"/>
      <!-- Upper snowball (head) -->
      <circle cx="60" cy="61" r="17.5" fill="#fffdf8" stroke="#182a46" stroke-width="2.4"/>
      <!-- Rosy cheeks, eyes, carrot nose -->
      <circle cx="53.5" cy="59" r="2.2" fill="#182a46"/>
      <circle cx="66.5" cy="59" r="2.2" fill="#182a46"/>
      <ellipse cx="49" cy="64" rx="3.4" ry="2.2" fill="#e49aa5"/>
      <ellipse cx="71" cy="64" rx="3.4" ry="2.2" fill="#e49aa5"/>
      <path d="M60 61.5l11 2.4-11 2.8z" fill="#eb8d36" stroke="#182a46" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M55.5 68.2c2.5 2.4 6.5 2.4 9 0" fill="none" stroke="#182a46" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Pink scarf -->
      <path d="M43 74c6 5 28 5 34 0l1.5 7.5c-7 4.8-30 4.8-37 0z" fill="#e49aa5" stroke="#182a46" stroke-width="2" stroke-linejoin="round"/>
      <path d="M46 78l-5 15 8 2 4-15z" fill="#e49aa5" stroke="#182a46" stroke-width="2" stroke-linejoin="round"/>
      <!-- Berry-red knit cap -->
      <path d="M43 49c1-13 9-20 17-20s16 7 17 20z" fill="#c44352" stroke="#182a46" stroke-width="2.2"/>
      <rect x="40" y="45" width="40" height="8" rx="4" fill="#fbf0cf" stroke="#182a46" stroke-width="2"/>
      <circle cx="60" cy="27" r="5.5" fill="#fbf0cf" stroke="#182a46" stroke-width="2"/>
      `
    )
  },
  {
    key: 'letter',
    zh: '火漆信封',
    en: 'Wax-Seal Letter',
    svg: () => stampShell(
      '#fbf0cf',
      '#dfa639',
      '04',
      `
      <!-- Pine sprig tucked behind envelope -->
      <g stroke="#182a46" stroke-width="1.6" stroke-linejoin="round">
        <path d="M72 48l16-17" stroke="#235c66" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="83" cy="36" rx="10" ry="4.5" transform="rotate(-35 83 36)" fill="#235c66"/>
        <ellipse cx="90" cy="43" rx="9" ry="4" transform="rotate(-12 90 43)" fill="#2e707a"/>
        <circle cx="77" cy="44" r="3.4" fill="#c44352"/>
        <circle cx="84" cy="48" r="3" fill="#c44352"/>
      </g>
      <!-- Soft shadow -->
      <ellipse cx="60" cy="112" rx="37" ry="6.5" fill="#182a46" opacity="0.1"/>
      <!-- Handmade cream envelope -->
      <g transform="rotate(-5 60 80)">
        <rect x="21" y="54" width="78" height="54" rx="6" fill="#fffdf8" stroke="#182a46" stroke-width="2.4"/>
        <!-- Airmail trim bars -->
        <rect x="26" y="99" width="12" height="4" rx="2" fill="#c44352"/>
        <rect x="42" y="99" width="12" height="4" rx="2" fill="#6ea5c6"/>
        <rect x="58" y="99" width="12" height="4" rx="2" fill="#c44352"/>
        <rect x="74" y="99" width="16" height="4" rx="2" fill="#6ea5c6"/>
        <!-- Envelope folds -->
        <path d="M23 105l28-23M97 105L69 82" stroke="#182a46" stroke-opacity="0.22" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M23 57l37 29 37-29" fill="#f7efe0" stroke="#182a46" stroke-width="2.2" stroke-linejoin="round"/>
        <!-- Scalloped berry-red wax seal -->
        <circle cx="60" cy="84" r="13" fill="#c44352" stroke="#182a46" stroke-width="2.1"/>
        <circle cx="60" cy="84" r="9.4" fill="none" stroke="#e49aa5" stroke-width="1.2" opacity="0.8"/>
        <path d="M60 77.6l1.7 3.6 4 .5-2.9 2.7.7 4-3.5-1.9-3.5 1.9.7-4-2.9-2.7 4-.5z" fill="#f9df92"/>
      </g>
      `
    )
  },
  {
    key: 'lantern',
    zh: '暖光提灯',
    en: 'Post Lantern',
    svg: () => stampShell(
      '#182a46',
      '#dfa639',
      '05',
      `
      <!-- Warm lantern halo -->
      <circle cx="60" cy="78" r="36" fill="#f6d475" opacity="0.16"/>
      <circle cx="60" cy="78" r="24" fill="#f6d475" opacity="0.24"/>
      <!-- Starry pinpricks -->
      <circle cx="92" cy="30" r="2" fill="#fbf0cf"/>
      <circle cx="28" cy="46" r="1.8" fill="#d7e8f3"/>
      <circle cx="95" cy="60" r="1.8" fill="#d7e8f3"/>
      <circle cx="26" cy="96" r="2" fill="#fbf0cf"/>
      <!-- Hanging ring -->
      <circle cx="60" cy="30" r="6.5" fill="none" stroke="#dfa639" stroke-width="2.6"/>
      <!-- Lantern cap -->
      <path d="M37 52c4-11 13-16 23-16s19 5 23 16z" fill="#235c66" stroke="#101c30" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Snow on lantern roof -->
      <path d="M39 48c4-9 12-13 21-13s17 4 21 13c-5 2-10 1-14-1-4 2.5-10 2.5-14 0-4 2-9 3-14 1z" fill="#fffdf8"/>
      <!-- Glass housing -->
      <rect x="41" y="52" width="38" height="50" rx="6" fill="#fbf0cf" stroke="#dfa639" stroke-width="2.4"/>
      <line x1="60" y1="53" x2="60" y2="101" stroke="#235c66" stroke-width="2" opacity="0.4"/>
      <!-- Cozy glowing flame -->
      <path d="M60 63c7 9 9 16 9 21a9 9 0 1 1-18 0c0-5 2-12 9-21z" fill="#eb8d36"/>
      <path d="M60 72c4 5 5 9 5 12a5 5 0 1 1-10 0c0-3 1-7 5-12z" fill="#fffdf8"/>
      <!-- Base -->
      <rect x="35" y="101" width="50" height="10" rx="4.5" fill="#235c66" stroke="#dfa639" stroke-width="2"/>
      <rect x="42" y="111" width="36" height="6" rx="3" fill="#dfa639"/>
      `
    )
  },
  {
    key: 'sled',
    zh: '雪橇松枝',
    en: 'Mail Sled',
    svg: () => stampShell(
      '#edf5fb',
      '#c44352',
      '06',
      `
      <!-- Snowy pine tree behind sled -->
      <g>
        <rect x="79" y="79" width="7" height="15" rx="2" fill="#8b5d3b" stroke="#182a46" stroke-width="1.6"/>
        <path d="M82.5 31L66 56h33z" fill="#235c66" stroke="#182a46" stroke-width="2" stroke-linejoin="round"/>
        <path d="M82.5 45L62 72h41z" fill="#235c66" stroke="#182a46" stroke-width="2" stroke-linejoin="round"/>
        <path d="M82.5 59L59 85h47z" fill="#235c66" stroke="#182a46" stroke-width="2" stroke-linejoin="round"/>
        <!-- Snow tips on pine -->
        <path d="M82.5 31l-7 10.5c3 1.8 11 1.8 14 0z" fill="#fffdf8"/>
      </g>
      <!-- Snow ground -->
      <path d="M10 106c25-9 75-9 100 0v24H10z" fill="#d7e8f3"/>
      <!-- Gift parcel on sled -->
      <rect x="33" y="62" width="28" height="24" rx="4" fill="#fbf0cf" stroke="#182a46" stroke-width="2.2"/>
      <rect x="44.5" y="62" width="5" height="24" fill="#c44352"/>
      <rect x="33" y="71.5" width="28" height="5" fill="#c44352"/>
      <path d="M47 62c-4.5-6-10-4-8.5 0M47 62c4.5-6 10-4 8.5 0" fill="none" stroke="#c44352" stroke-width="2.4" stroke-linecap="round"/>
      <!-- Wooden berry-red mail sled -->
      <path d="M23 86h56l8-8c2.2-2.2 5.4 1 3.4 3.5l-9.4 11.5H25z" fill="#c44352" stroke="#182a46" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Brass runners & struts -->
      <line x1="34" y1="93" x2="34" y2="105" stroke="#182a46" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="68" y1="93" x2="68" y2="105" stroke="#182a46" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M21 105h62c8 0 12-5 12-10 0-3-2.5-4.5-5-3.5" fill="none" stroke="#dfa639" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M21 105h62c8 0 12-5 12-10 0-3-2.5-4.5-5-3.5" fill="none" stroke="#182a46" stroke-width="1.2" stroke-linecap="round"/>
      `
    )
  }
];

function svgConfettiShape(kind, color) {
  if (kind === 0) {
    return `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M8 1.5l1.8 3.9 4.2.5-3.1 2.9.8 4.2L8 10.9 4.3 13l.8-4.2L2 5.9l4.2-.5z" fill="${color}"/>
    </svg>`;
  }
  if (kind === 1) {
    return `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <g stroke="${color}" stroke-width="1.8" stroke-linecap="round">
        <line x1="8" y1="2" x2="8" y2="14"/><line x1="2" y1="8" x2="14" y2="8"/>
        <line x1="3.8" y1="3.8" x2="12.2" y2="12.2"/><line x1="12.2" y1="3.8" x2="3.8" y2="12.2"/>
      </g>
    </svg>`;
  }
  return `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
    <rect x="3" y="3" width="10" height="10" rx="2.5" fill="${color}"/>
  </svg>`;
}

// ============================================================================
// GAME 1: CATCH (Starlight Snow Sled)
// ============================================================================

function mountCatch(root, { zh, win, sound, reduced }) {
  const GOAL = 5;
  const t = zh
    ? {
        regionLabel: '雪夜接星小游戏',
        instruction: '拖动、点按雪地，或用方向键带水豚雪橇接住 5 颗落星',
        canvasLabel: '雪夜接星画布，左右移动水豚邮差雪橇接住落星',
        progressAria: (n) => `已接住 ${n} 颗落星，共 ${GOAL} 颗`,
        counter: (n) => `${n} / ${GOAL}`,
        left: '向左滑行',
        right: '向右滑行',
        ready: '小雪橇准备好了',
        catchNotes: [
          '接住第一颗暖星！',
          '亮晶晶，装进邮袋！',
          '好稳呀，继续滑！',
          '再接一颗就满啦！',
          '五颗新年星全收齐！'
        ],
        driftNote: '落星化作雪雾，下一颗马上来',
        winTitle: '新年落星收齐啦！',
        winBody: '水豚邮差满载星光回到雪邮局，新年邮戳已盖好。',
        winMeta: '雪夜邮差 · 5 颗星光',
        replay: '再玩一次'
      }
    : {
        regionLabel: 'Starlight Sled mini-game',
        instruction: 'Drag, tap the snow, or use arrow keys to catch 5 falling stars',
        canvasLabel: 'Starry night canvas. Guide the capybara mail sled left and right to catch falling stars.',
        progressAria: (n) => `${n} of ${GOAL} stars caught`,
        counter: (n) => `${n} / ${GOAL}`,
        left: 'Glide left',
        right: 'Glide right',
        ready: 'Sled ready in the snow',
        catchNotes: [
          'First warm star!',
          'Sparkly in the mailbag!',
          'Steady sleighing!',
          'Just one more star!',
          'All 5 New Year stars!'
        ],
        driftNote: 'Soft snow puff — another star drifts down',
        winTitle: 'Starlight Delivered!',
        winBody: 'The capybara sled made it home glowing. Your New Year stamp is inked.',
        winMeta: 'Night Sled · 5 Stars',
        replay: 'Play Again'
      };

  const listeners = [];
  const timers = new Set();
  let rafId = 0;
  let resizeObserver = null;
  let destroyed = false;
  let stampAwarded = false;

  function on(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  }

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  // Build DOM
  const wrapper = el('section', `spg-root${reduced ? ' spg-reduced' : ''}`, {
    role: 'region',
    'aria-label': t.regionLabel
  });

  const hud = el('div', 'spg-hud');
  const starTray = el('div', 'spg-star-tray', {
    role: 'img',
    'aria-label': t.progressAria(0)
  });
  const starSlots = [];
  for (let i = 0; i < GOAL; i++) {
    const slot = el('span', 'spg-star-slot');
    setSvgHtml(slot, svgStarIcon(false));
    starTray.appendChild(slot);
    starSlots.push(slot);
  }

  const counterPill = el('div', 'spg-pill spg-pill-gold', { 'aria-hidden': 'true' });
  counterPill.textContent = t.counter(0);

  hud.appendChild(starTray);
  hud.appendChild(counterPill);

  const instruction = el('p', 'spg-instruction');
  instruction.textContent = t.instruction;

  const stage = el('div', 'spg-stage');
  const canvas = el('canvas', 'spg-canvas', {
    tabindex: '0',
    role: 'application',
    'aria-label': t.canvasLabel
  });
  stage.appendChild(canvas);

  // Win overlay inside stage
  const winOverlay = el('div', 'spg-win-overlay', { 'aria-hidden': 'true' });
  const winCard = el('div', 'spg-win-card', { role: 'status', 'aria-live': 'polite' });
  const badgeWrap = el('div');
  setSvgHtml(badgeWrap, svgCapybaraSealBadge());
  const winTitle = el('h3', 'spg-win-title');
  winTitle.textContent = t.winTitle;
  const winBody = el('p', 'spg-win-body');
  winBody.textContent = t.winBody;
  const winMeta = el('div', 'spg-win-meta');
  winMeta.textContent = t.winMeta;
  const winActions = el('div', 'spg-win-actions');
  const replayBtn = el('button', 'spg-btn spg-btn-primary', { type: 'button' });
  replayBtn.textContent = t.replay;
  winActions.appendChild(replayBtn);

  winCard.append(badgeWrap.firstElementChild, winTitle, winBody, winMeta, winActions);
  winOverlay.appendChild(winCard);
  stage.appendChild(winOverlay);

  // Controls row (44px+ buttons + gentle live whisper)
  const controls = el('div', 'spg-controls');
  const leftBtn = el('button', 'spg-btn spg-ctrl-btn', {
    type: 'button',
    'aria-label': t.left
  });
  setSvgHtml(leftBtn, svgArrowIcon('left'));

  const whisper = el('div', 'spg-whisper', {
    role: 'status',
    'aria-live': 'polite'
  });
  whisper.textContent = t.ready;

  const rightBtn = el('button', 'spg-btn spg-ctrl-btn', {
    type: 'button',
    'aria-label': t.right
  });
  setSvgHtml(rightBtn, svgArrowIcon('right'));

  controls.append(leftBtn, whisper, rightBtn);
  wrapper.append(hud, instruction, stage, controls);
  root.replaceChildren(wrapper);

  // Canvas & simulation state
  const ctx = canvas.getContext('2d');
  let width = 340;
  let height = 286;
  let dpr = 1;

  const bgStars = Array.from({ length: 26 }, (_, i) => ({
    u: ((i * 37 + 13) % 97) / 97,
    v: ((i * 53 + 7) % 62) / 100,
    r: i % 4 === 0 ? 1.7 : 1.05,
    phase: i * 1.13
  }));

  const snowflakes = Array.from({ length: 28 }, (_, i) => ({
    u: ((i * 29 + 11) % 100) / 100,
    v: ((i * 41 + 17) % 100) / 100,
    r: 1.3 + (i % 3) * 0.75,
    speed: 14 + (i % 5) * 4.5,
    sway: 6 + (i % 4) * 3,
    phase: i * 0.85
  }));

  const state = {
    caught: 0,
    won: false,
    time: 0,
    sledX: 170,
    sledVx: 0,
    targetX: null,
    happyTimer: 0,
    blinkTimer: 2.2,
    isBlinking: false,
    stars: [],
    sparkles: [],
    floats: [],
    spawnCooldown: 0.35,
    laneIndex: 0,
    keys: { left: false, right: false },
    pointerActive: false,
    pointerId: null
  };

  function syncCanvasSize() {
    const rect = canvas.getBoundingClientRect();
    const nextW = Math.max(240, Math.round(rect.width || wrapper.clientWidth || 320));
    const nextH = Math.max(240, Math.round(rect.height || 286));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const prevW = width;
    width = nextW;
    height = nextH;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (prevW > 0 && prevW !== width) {
      state.sledX = clamp((state.sledX / prevW) * width, 44, width - 44);
      if (state.targetX !== null) {
        state.targetX = clamp((state.targetX / prevW) * width, 44, width - 44);
      }
      for (const s of state.stars) {
        s.baseX = clamp((s.baseX / prevW) * width, 34, width - 34);
        s.x = clamp((s.x / prevW) * width, 34, width - 34);
      }
    } else if (state.time === 0) {
      state.sledX = width * 0.5;
    }
  }

  function updateHud() {
    starTray.setAttribute('aria-label', t.progressAria(state.caught));
    counterPill.textContent = t.counter(state.caught);
    for (let i = 0; i < GOAL; i++) {
      const filled = i < state.caught;
      const wasFilled = starSlots[i].classList.contains('spg-filled');
      if (filled !== wasFilled) {
        starSlots[i].classList.toggle('spg-filled', filled);
        setSvgHtml(starSlots[i], svgStarIcon(filled));
      }
    }
  }

  function spawnStar() {
    if (state.won) return;
    const margin = 38;
    const span = Math.max(80, width - margin * 2);
    // Friendly varied lanes so the player glides back and forth comfortably
    const laneFractions = [0.22, 0.76, 0.44, 0.82, 0.28, 0.62];
    const baseFrac = laneFractions[state.laneIndex % laneFractions.length];
    state.laneIndex += 1;
    const jitter = (Math.random() - 0.5) * 0.14;
    const baseX = clamp(margin + clamp(baseFrac + jitter, 0.06, 0.94) * span, margin, width - margin);
    const isFinalStar = state.caught === GOAL - 1;
    state.stars.push({
      baseX,
      x: baseX,
      y: -18,
      vy: reduced ? 52 : (60 + state.caught * 4.5 + Math.random() * 8),
      swayAmp: reduced ? 0 : (10 + Math.random() * 8),
      swayFreq: 1.5 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      radius: isFinalStar ? 16 : 13.5,
      isFinal: isFinalStar,
      rot: 0
    });
  }

  function addSparkles(x, y, count, palette) {
    if (reduced) {
      state.sparkles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.45,
        r: 18,
        color: palette[0],
        ring: true
      });
      return;
    }
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 34 + Math.random() * 64;
      state.sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.28,
        r: 2.2 + Math.random() * 2.4,
        color: palette[i % palette.length],
        ring: false
      });
    }
  }

  function addFloatText(x, y, text) {
    state.floats.push({
      x: clamp(x, 66, width - 66),
      y,
      text,
      life: 0,
      maxLife: 1.05
    });
  }

  function resetRound() {
    state.caught = 0;
    state.won = false;
    state.stars = [];
    state.sparkles = [];
    state.floats = [];
    state.targetX = null;
    state.happyTimer = 0;
    state.spawnCooldown = 0.25;
    state.sledX = width * 0.5;
    state.sledVx = 0;
    winOverlay.classList.remove('spg-open');
    winOverlay.setAttribute('aria-hidden', 'true');
    whisper.textContent = t.ready;
    updateHud();
    spawnStar();
    canvas.focus({ preventScroll: true });
  }

  function triggerWin() {
    state.won = true;
    state.stars = [];
    state.happyTimer = 3.0;
    safeCall(sound, 'win');
    if (!stampAwarded) {
      stampAwarded = true;
      safeCall(win);
    }
    // Festive gentle starlight burst across top sky
    addSparkles(width * 0.3, height * 0.32, 10, ['#f9df92', '#fffdf8', '#e49aa5']);
    addSparkles(width * 0.7, height * 0.28, 10, ['#f9df92', '#d7e8f3', '#fffdf8']);
    later(() => {
      winOverlay.classList.add('spg-open');
      winOverlay.setAttribute('aria-hidden', 'false');
      replayBtn.focus({ preventScroll: true });
    }, reduced ? 120 : 500);
  }

  function step(dt) {
    state.time += dt;
    const sledY = height - 44;
    const minX = 44;
    const maxX = width - 44;

    // Capybara blinking & happy timer
    if (state.happyTimer > 0) state.happyTimer = Math.max(0, state.happyTimer - dt);
    state.blinkTimer -= dt;
    if (state.blinkTimer <= 0) {
      if (state.isBlinking) {
        state.isBlinking = false;
        state.blinkTimer = 2.6 + Math.random() * 2.4;
      } else {
        state.isBlinking = true;
        state.blinkTimer = 0.14;
      }
    }

    // Sled movement (keyboard / buttons / pointer)
    const dir = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
    const prevX = state.sledX;
    if (dir !== 0) {
      state.targetX = null;
      const moveSpeed = 235;
      state.sledX = clamp(state.sledX + dir * moveSpeed * dt, minX, maxX);
    } else if (state.targetX !== null) {
      const clampedTarget = clamp(state.targetX, minX, maxX);
      const diff = clampedTarget - state.sledX;
      if (Math.abs(diff) < 1.2) {
        state.sledX = clampedTarget;
        if (!state.pointerActive) state.targetX = null;
      } else {
        const ease = reduced ? Math.min(1, dt * 18) : (1 - Math.exp(-12 * dt));
        state.sledX += diff * ease;
      }
    }
    state.sledVx = dt > 0 ? (state.sledX - prevX) / dt : 0;

    // Falling snow
    if (!reduced) {
      for (const f of snowflakes) {
        f.v += (f.speed / height) * dt;
        if (f.v > 1.04) {
          f.v = -0.04;
          f.u = (f.u + 0.37) % 1;
        }
      }
    }

    // Spawn & update falling stars
    if (!state.won) {
      state.spawnCooldown -= dt;
      const remaining = GOAL - state.caught;
      const lowestY = state.stars.reduce((acc, s) => Math.max(acc, s.y), 0);
      const wantAnother =
        state.stars.length === 0 ||
        (state.stars.length < 2 && remaining > state.stars.length && lowestY > height * 0.54 && state.spawnCooldown <= 0);

      if (wantAnother && state.spawnCooldown <= 0) {
        spawnStar();
        state.spawnCooldown = 0.75;
      }

      for (let i = state.stars.length - 1; i >= 0; i--) {
        const s = state.stars[i];
        s.y += s.vy * dt;
        if (!reduced) {
          s.x = clamp(s.baseX + Math.sin(state.time * s.swayFreq + s.phase) * s.swayAmp, 26, width - 26);
          s.rot = Math.sin(state.time * 2.2 + s.phase) * 0.18;
        } else {
          s.x = s.baseX;
          s.rot = 0;
        }

        // Generous forgiving sled hitbox
        const dx = s.x - state.sledX;
        const dy = s.y - (sledY - 12);
        if (Math.abs(dx) < 42 && Math.abs(dy) < 30) {
          state.stars.splice(i, 1);
          state.caught += 1;
          state.happyTimer = 0.95;
          updateHud();
          const note = t.catchNotes[Math.min(state.caught - 1, t.catchNotes.length - 1)];
          whisper.textContent = note;
          addFloatText(state.sledX, sledY - 46, note);
          addSparkles(s.x, s.y, 12, ['#f9df92', '#fffdf8', '#e49aa5', '#d7e8f3']);
          if (state.caught >= GOAL) {
            triggerWin();
          } else {
            safeCall(sound, 'good');
            state.spawnCooldown = 0.25;
          }
          continue;
        }

        // Gentle snow-puff melt if missed (no penalty, no frustration!)
        if (s.y > height - 18) {
          state.stars.splice(i, 1);
          addSparkles(s.x, height - 22, 6, ['#d7e8f3', '#fffdf8']);
          if (state.stars.length === 0) {
            state.spawnCooldown = 0.2;
          }
          whisper.textContent = t.driftNote;
        }
      }
    }

    // Update sparkles
    for (let i = state.sparkles.length - 1; i >= 0; i--) {
      const p = state.sparkles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        state.sparkles.splice(i, 1);
      } else if (!p.ring) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 45 * dt;
      }
    }

    // Update floating catch texts
    for (let i = state.floats.length - 1; i >= 0; i--) {
      const fl = state.floats[i];
      fl.life += dt;
      if (!reduced) fl.y -= 24 * dt;
      if (fl.life >= fl.maxLife) state.floats.splice(i, 1);
    }
  }

  // ---- Drawing helpers ----
  function drawStarShape(x, y, outerR, innerR, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2 + rot;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawPine(x, baseY, scale, color) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-11, -16);
    ctx.lineTo(11, -16);
    ctx.closePath();
    ctx.moveTo(0, -24);
    ctx.lineTo(-14, -6);
    ctx.lineTo(14, -6);
    ctx.closePath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-16, 4);
    ctx.lineTo(16, 4);
    ctx.closePath();
    ctx.fill();
    // Snow crown
    ctx.fillStyle = '#edf5fb';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-5.5, -25);
    ctx.quadraticCurveTo(0, -22.5, 5.5, -25);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPostOfficeCabin(x, baseY) {
    ctx.save();
    ctx.translate(x, baseY);
    // Tiny chimney smoke
    const puff = reduced ? 0 : Math.sin(state.time * 1.8) * 2.5;
    ctx.fillStyle = 'rgba(237, 245, 251, 0.55)';
    ctx.beginPath();
    ctx.arc(17 + puff * 0.5, -31, 3.2, 0, Math.PI * 2);
    ctx.arc(20 + puff, -37, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Chimney
    ctx.fillStyle = '#9c2e3c';
    ctx.fillRect(14, -27, 6, 10);
    // Cabin wall
    ctx.fillStyle = '#f3e8d4';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-18, -19, 36, 22, 3);
    ctx.fill();
    ctx.stroke();
    // Warm glowing window (brightens with caught stars!)
    const glowAlpha = 0.25 + state.caught * 0.09;
    ctx.fillStyle = `rgba(249, 223, 146, ${glowAlpha})`;
    ctx.beginPath();
    ctx.arc(-6, -9, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6d475';
    ctx.fillRect(-11, -13, 10, 8);
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1;
    ctx.strokeRect(-11, -13, 10, 8);
    // Berry-red door
    ctx.fillStyle = '#c44352';
    ctx.beginPath();
    ctx.roundRect(5, -12, 8, 15, [4, 4, 0, 0]);
    ctx.fill();
    // Snowy pitched roof
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-22, -17);
    ctx.lineTo(0, -32);
    ctx.lineTo(22, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniMailbox(x, baseY) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.fillStyle = '#182a46';
    ctx.fillRect(-2.5, -10, 5, 11);
    ctx.fillStyle = '#c44352';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-7, -23, 14, 15, [7, 7, 2, 2]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.ellipse(0, -22, 7.5, 3.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6d475';
    ctx.beginPath();
    ctx.arc(0, -14, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCapybaraSled(x, y) {
    const facing = state.sledVx < -18 ? -1 : 1;
    const tilt = reduced ? 0 : clamp(state.sledVx * 0.00055, -0.09, 0.09);
    const bounce = reduced ? 0 : (state.happyTimer > 0 ? Math.sin(state.happyTimer * 16) * 3.5 : Math.sin(state.time * 3.2) * 1.1);
    const scarfFlutter = reduced ? 0 : clamp(-state.sledVx * 0.035, -8, 8) + Math.sin(state.time * 6) * 1.6;

    ctx.save();
    ctx.translate(x, y + bounce);
    ctx.rotate(tilt);

    // Warm lantern light pool on snow
    const lanternPool = ctx.createRadialGradient(facing * 32, 16, 2, facing * 32, 16, 36 + state.caught * 3);
    lanternPool.addColorStop(0, `rgba(249, 223, 146, ${0.32 + state.caught * 0.05})`);
    lanternPool.addColorStop(1, 'rgba(249, 223, 146, 0)');
    ctx.fillStyle = lanternPool;
    ctx.beginPath();
    ctx.ellipse(facing * 20, 18, 46, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft sled shadow on snow
    ctx.fillStyle = 'rgba(24, 42, 70, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 21, 37, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(facing, 1);

    // Collected glowing stars peeking in rear mailbag
    for (let i = 0; i < state.caught; i++) {
      const sx = -24 + (i % 3) * 6.5;
      const sy = -6 - Math.floor(i / 3) * 6.5;
      ctx.fillStyle = '#f6d475';
      ctx.strokeStyle = '#182a46';
      ctx.lineWidth = 1;
      drawStarShape(sx, sy, 5.5, 2.6, 5, i * 0.4);
      ctx.fill();
      ctx.stroke();
    }

    // Little cream mail letters tucked in back of sled
    ctx.save();
    ctx.translate(-22, -3);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-8, -7, 15, 11, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c44352';
    ctx.beginPath();
    ctx.arc(-0.5, -1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Capybara sitting happily inside sled
    // Body
    ctx.fillStyle = '#b77e52';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(1, -6, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ears
    ctx.fillStyle = '#a36b43';
    ctx.beginPath();
    ctx.ellipse(-5, -26, 3.6, 4.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(12, -26, 3.6, 4.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#c1875a';
    ctx.beginPath();
    ctx.roundRect(-10, -29, 28, 21, 10.5);
    ctx.fill();
    ctx.stroke();

    // Soft muzzle
    ctx.fillStyle = '#daa982';
    ctx.beginPath();
    ctx.ellipse(10, -16, 7.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheek
    ctx.fillStyle = 'rgba(228, 154, 165, 0.85)';
    ctx.beginPath();
    ctx.ellipse(2, -16.5, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (joyful ^ ^ when catching, peaceful curve otherwise)
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    if (state.happyTimer > 0) {
      ctx.beginPath();
      ctx.arc(3.5, -20.5, 3, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, -20.5, 2.7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (state.isBlinking) {
      ctx.beginPath();
      ctx.moveTo(1.5, -20.5);
      ctx.lineTo(5.8, -20.5);
      ctx.moveTo(11, -20.5);
      ctx.lineTo(14.8, -20.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#182a46';
      ctx.beginPath();
      ctx.arc(3.6, -20.8, 1.9, 0, Math.PI * 2);
      ctx.arc(13, -20.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.arc(4.2, -21.4, 0.65, 0, Math.PI * 2);
      ctx.arc(13.5, -21.4, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny nose & smile
    ctx.fillStyle = '#182a46';
    ctx.beginPath();
    ctx.ellipse(13.5, -17.3, 2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(11.5, -15.2, 2.3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Tangerine on capybara's head + teal leaf
    const tangBob = reduced ? 0 : Math.sin(state.time * 5) * 0.6;
    ctx.save();
    ctx.translate(4, -33.5 + tangBob);
    ctx.fillStyle = '#eb8d36';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.8, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fde0a6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-1, -1.2, 3.2, Math.PI * 1.15, Math.PI * 1.72);
    ctx.stroke();
    // Leaf
    ctx.fillStyle = '#235c66';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -5.2);
    ctx.quadraticCurveTo(4.5, -9.2, 7.2, -6.2);
    ctx.quadraticCurveTo(4, -3.5, 0, -5.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Dusty-pink knitted scarf + fluttering tail
    ctx.fillStyle = '#e49aa5';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.quadraticCurveTo(-22, -9 + scarfFlutter * 0.35, -27, -3 + scarfFlutter * 0.45);
    ctx.lineTo(-21, 1 + scarfFlutter * 0.4);
    ctx.quadraticCurveTo(-15, -4, -7, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-11, -11, 27, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f8e2e6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(-4, -5);
    ctx.moveTo(3, -10);
    ctx.lineTo(3, -5);
    ctx.moveTo(10, -10);
    ctx.lineTo(10, -5);
    ctx.stroke();

    // Wooden berry-red & deep-teal Mail Sled body
    ctx.fillStyle = '#c44352';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-31, -3);
    ctx.lineTo(26, -3);
    ctx.quadraticCurveTo(34, -3, 35, -10);
    ctx.lineTo(38, -8);
    ctx.quadraticCurveTo(37, 8, 24, 10);
    ctx.lineTo(-27, 10);
    ctx.quadraticCurveTo(-34, 9, -34, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Deep-teal trim stripe & gold emblem
    ctx.fillStyle = '#235c66';
    ctx.fillRect(-28, 3, 52, 4);
    ctx.fillStyle = '#f6d475';
    drawStarShape(2, 2.5, 4.4, 2, 5, 0);
    ctx.fill();

    // Tiny glowing prow lantern
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(35, -8);
    ctx.lineTo(39, -11);
    ctx.stroke();
    ctx.fillStyle = '#f9df92';
    ctx.beginPath();
    ctx.arc(39, -7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass runners & struts
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, 10);
    ctx.lineTo(-18, 18);
    ctx.moveTo(16, 10);
    ctx.lineTo(16, 18);
    ctx.stroke();

    ctx.strokeStyle = '#dfa639';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-32, 18);
    ctx.lineTo(28, 18);
    ctx.quadraticCurveTo(40, 18, 41, 10);
    ctx.stroke();
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.restore();
  }

  function drawFallingStar(s) {
    ctx.save();
    ctx.translate(s.x, s.y);

    // Soft glowing stardust trail
    if (!reduced) {
      const trailGrad = ctx.createLinearGradient(0, -34, 0, 0);
      trailGrad.addColorStop(0, 'rgba(249, 223, 146, 0)');
      trailGrad.addColorStop(1, 'rgba(249, 223, 146, 0.36)');
      ctx.fillStyle = trailGrad;
      ctx.beginPath();
      ctx.moveTo(-5, -34);
      ctx.lineTo(5, -34);
      ctx.lineTo(9, 0);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Outer warm halo
    const haloR = s.isFinal ? 30 : 23;
    const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, haloR);
    halo.addColorStop(0, s.isFinal ? 'rgba(255, 244, 198, 0.85)' : 'rgba(249, 223, 146, 0.65)');
    halo.addColorStop(1, 'rgba(249, 223, 146, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Hand-drawn 5-point gold star
    ctx.fillStyle = s.isFinal ? '#ffe082' : '#f4c65a';
    ctx.strokeStyle = '#182a46';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    drawStarShape(0, 0, s.radius, s.radius * 0.48, 5, s.rot);
    ctx.fill();
    ctx.stroke();

    // Cute warm highlight dot
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.arc(-2.5, -2.5, s.isFinal ? 2.4 : 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Snow-night sky gradient (subtly warms as stars are caught)
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#14233b');
    sky.addColorStop(0.58, '#1e3a5c');
    sky.addColorStop(1, '#2d5771');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Soft festive winter aurora ribbon that brightens with progression
    if (state.caught > 0) {
      const auraAlpha = 0.06 + state.caught * 0.036;
      const aurora = ctx.createLinearGradient(0, 20, width, 110);
      aurora.addColorStop(0, `rgba(215, 232, 243, ${auraAlpha})`);
      aurora.addColorStop(0.5, `rgba(228, 154, 165, ${auraAlpha * 0.9})`);
      aurora.addColorStop(1, `rgba(249, 223, 146, ${auraAlpha})`);
      ctx.fillStyle = aurora;
      ctx.beginPath();
      const wave = reduced ? 0 : Math.sin(state.time * 0.8) * 8;
      ctx.moveTo(0, 42 + wave);
      ctx.bezierCurveTo(width * 0.35, 18 - wave, width * 0.65, 72 + wave, width, 34 - wave);
      ctx.lineTo(width, 94 - wave);
      ctx.bezierCurveTo(width * 0.65, 116 + wave, width * 0.35, 68 - wave, 0, 96 + wave);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Crescent moon
    ctx.save();
    ctx.translate(width * 0.14, 38);
    ctx.fillStyle = 'rgba(251, 240, 207, 0.2)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbf0cf';
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#182e4d';
    ctx.beginPath();
    ctx.arc(5, -3, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Distant pinprick stars
    for (const st of bgStars) {
      const twinkle = reduced ? 0.65 : 0.45 + 0.45 * Math.sin(state.time * 2 + st.phase);
      ctx.fillStyle = `rgba(251, 240, 207, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.u * width, st.v * height + 8, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Distant snow hills, pines, Snow Post Office cabin & mailbox
    const horizonY = height - 62;
    ctx.fillStyle = '#bcd6e8';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    ctx.quadraticCurveTo(width * 0.26, horizonY - 22, width * 0.56, horizonY + 4);
    ctx.quadraticCurveTo(width * 0.82, horizonY - 18, width, horizonY + 6);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    drawPine(width * 0.25, horizonY - 4, 0.82, '#1f4f59');
    drawPine(width * 0.34, horizonY - 1, 0.65, '#255d66');
    drawPine(width * 0.72, horizonY - 3, 0.76, '#1f4f59');
    drawPine(width * 0.8, horizonY, 0.62, '#255d66');
    drawPostOfficeCabin(width * 0.13, horizonY + 3);
    drawMiniMailbox(width * 0.89, horizonY + 3);

    // Foreground cozy snow track
    ctx.fillStyle = '#edf5fb';
    ctx.beginPath();
    ctx.moveTo(0, height - 48);
    ctx.quadraticCurveTo(width * 0.5, height - 57, width, height - 48);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbf6ec';
    ctx.beginPath();
    ctx.moveTo(0, height - 26);
    ctx.quadraticCurveTo(width * 0.5, height - 32, width, height - 26);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Subtle sled runner grooves
    ctx.strokeStyle = 'rgba(180, 206, 224, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(14, height - 23);
    ctx.quadraticCurveTo(width * 0.5, height - 27, width - 14, height - 23);
    ctx.stroke();

    // 5. Gentle snow particles
    for (const f of snowflakes) {
      const swayX = reduced ? 0 : Math.sin(state.time * 1.4 + f.phase) * f.sway;
      const fx = f.u * width + swayX;
      const fy = f.v * (height - 26);
      ctx.fillStyle = 'rgba(255, 253, 248, 0.72)';
      ctx.beginPath();
      ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Falling stars
    for (const s of state.stars) {
      drawFallingStar(s);
    }

    // 7. Hero capybara mail sled
    drawCapybaraSled(state.sledX, height - 44);

    // 8. Sparkles
    for (const p of state.sparkles) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        drawStarShape(p.x, p.y, p.r * 1.6, p.r * 0.7, 4, 0);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Floating tender catch messages
    for (const fl of state.floats) {
      const progress = fl.life / fl.maxLife;
      const alpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = '800 13px Nunito, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#182a46';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = '#fbf0cf';
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // ---- Input Listeners ----
  function pointerToCanvasX(e) {
    const rect = canvas.getBoundingClientRect();
    return clamp(e.clientX - rect.left, 24, width - 24);
  }

  on(canvas, 'pointerdown', (e) => {
    if (state.won) return;
    state.pointerActive = true;
    state.pointerId = e.pointerId;
    state.targetX = pointerToCanvasX(e);
    safeCall(sound, 'tap');
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  });

  on(canvas, 'pointermove', (e) => {
    if (!state.pointerActive || e.pointerId !== state.pointerId || state.won) return;
    state.targetX = pointerToCanvasX(e);
  });

  function endPointer(e) {
    if (e.pointerId === state.pointerId) {
      state.pointerActive = false;
      state.pointerId = null;
    }
  }
  on(canvas, 'pointerup', endPointer);
  on(canvas, 'pointercancel', endPointer);

  // Left / Right tactile buttons (support both tap nudge and hold glide)
  function bindGlideButton(btn, keyName, stepDir) {
    const startHold = (e) => {
      if (state.won) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      state.keys[keyName] = true;
      btn.classList.add('spg-pressed');
      safeCall(sound, 'tap');
    };
    const stopHold = () => {
      state.keys[keyName] = false;
      btn.classList.remove('spg-pressed');
    };
    on(btn, 'pointerdown', startHold);
    on(btn, 'pointerup', stopHold);
    on(btn, 'pointerleave', stopHold);
    on(btn, 'pointercancel', stopHold);
    on(btn, 'blur', stopHold);
    // Keyboard Enter/Space activation nudges the sled cleanly
    on(btn, 'keydown', (e) => {
      if (state.won) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        state.targetX = clamp(state.sledX + stepDir * 52, 44, width - 44);
        safeCall(sound, 'tap');
      }
    });
  }

  bindGlideButton(leftBtn, 'left', -1);
  bindGlideButton(rightBtn, 'right', 1);

  on(window, 'keydown', (e) => {
    if (destroyed || state.won) return;
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      state.keys.left = true;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      state.keys.right = true;
    }
  });

  on(window, 'keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      state.keys.left = false;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      state.keys.right = false;
    }
  });

  on(window, 'blur', () => {
    state.keys.left = false;
    state.keys.right = false;
    state.pointerActive = false;
  });

  on(replayBtn, 'click', () => {
    safeCall(sound, 'tap');
    resetRound();
  });

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (!destroyed) syncCanvasSize();
    });
    resizeObserver.observe(stage);
  }
  on(window, 'resize', syncCanvasSize);

  // Start loop
  syncCanvasSize();
  spawnStar();
  let lastTs = performance.now();

  function frame(ts) {
    if (destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    render();
    rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);

  return function cleanup() {
    if (destroyed) return;
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (resizeObserver) resizeObserver.disconnect();
    for (const id of timers) clearTimeout(id);
    timers.clear();
    for (const off of listeners) off();
    listeners.length = 0;
    root.replaceChildren();
  };
}

// ============================================================================
// GAME 2: PAIRS (Winter Postage Stamp Concentration)
// ============================================================================

function shuffleDeck(prevOrder) {
  const deck = [];
  for (let i = 0; i < STAMP_DESIGNS.length; i++) {
    deck.push(i, i);
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    if (!prevOrder || deck.some((v, idx) => v !== prevOrder[idx])) {
      break;
    }
  }
  return deck;
}

function mountPairs(root, { zh, win, sound, reduced }) {
  const TOTAL_PAIRS = STAMP_DESIGNS.length; // 6 pairs = 12 cards
  const t = zh
    ? {
        regionLabel: '冬日邮票配对小游戏',
        instruction: '翻开两张冬日邮票，找齐全部 6 对图案',
        pairsAria: (n) => `已配齐 ${n} 对邮票，共 ${TOTAL_PAIRS} 对`,
        moves: (n) => `翻牌 ${n}`,
        shuffle: '重洗',
        shuffleAria: '重新洗牌开始新一局',
        ready: '轻点任意邮票翻开看看',
        peek: (name) => `翻开：${name}`,
        matched: (name) => `配对成功：${name}`,
        miss: '图案不同，记住位置再试试',
        best: (n) => `最佳 ${n} 次`,
        boardLabel: '12 张冬日邮票网格',
        cardDown: (idx) => `第 ${idx} 张邮票，背面朝上`,
        cardUp: (idx, name) => `第 ${idx} 张邮票，${name}，已翻开`,
        cardDone: (idx, name) => `第 ${idx} 张邮票，${name}，已配对`,
        rank: (moves) => (moves <= 9 ? '金星邮差' : moves <= 12 ? '巧手分拣员' : '暖心集邮家'),
        winTitle: '冬日邮票全配齐啦！',
        winBody: (moves) => `共翻牌 ${moves} 次，整版新年邮票已盖戳珍藏。`,
        winMeta: (rank, best) => (best ? `${rank} · 最佳 ${best} 次` : rank),
        admire: '看看邮票',
        showStamp: '查看邮戳',
        replay: '再玩一次'
      }
    : {
        regionLabel: 'Winter Stamp Pairs mini-game',
        instruction: 'Flip two winter postage stamps to match all 6 pairs',
        pairsAria: (n) => `${n} of ${TOTAL_PAIRS} stamp pairs matched`,
        moves: (n) => `Flips ${n}`,
        shuffle: 'Shuffle',
        shuffleAria: 'Shuffle stamps for a fresh round',
        ready: 'Tap any stamp to peek underneath',
        peek: (name) => `Flipped: ${name}`,
        matched: (name) => `Matched: ${name}`,
        miss: 'Not a pair yet — remember these two',
        best: (n) => `Best ${n}`,
        boardLabel: 'Grid of 12 winter postage stamps',
        cardDown: (idx) => `Stamp ${idx}, face down`,
        cardUp: (idx, name) => `Stamp ${idx}, ${name}, face up`,
        cardDone: (idx, name) => `Stamp ${idx}, ${name}, matched`,
        rank: (moves) => (moves <= 9 ? 'Golden Postmaster' : moves <= 12 ? 'Swift Sorter' : 'Cozy Collector'),
        winTitle: 'Stamp Sheet Complete!',
        winBody: (moves) => `Matched all 6 pairs in ${moves} flips. Your New Year stamp is inked.`,
        winMeta: (rank, best) => (best ? `${rank} · Best ${best}` : rank),
        admire: 'View Sheet',
        showStamp: 'Show Stamp',
        replay: 'Play Again'
      };

  const listeners = [];
  const timers = new Set();
  let destroyed = false;
  let stampAwarded = false;
  let bestMoves = null;
  let lastOrder = null;

  function on(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  }

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearAllTimers() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  // Pre-render static card back & postmark; generate per-card front SVG so mask IDs stay unique
  const backSvg = svgStampBack();
  const postmarkSvg = svgPostmarkCancel();

  const wrapper = el('section', `spg-root${reduced ? ' spg-reduced' : ''}`, {
    role: 'region',
    'aria-label': t.regionLabel
  });

  // HUD
  const hud = el('div', 'spg-hud');
  const leftGroup = el('div', 'spg-hud-group');
  const pipsWrap = el('div', 'spg-pair-pips', {
    role: 'img',
    'aria-label': t.pairsAria(0)
  });
  const pips = [];
  for (let i = 0; i < TOTAL_PAIRS; i++) {
    const pip = el('span', 'spg-pip');
    pipsWrap.appendChild(pip);
    pips.push(pip);
  }
  const movesPill = el('div', 'spg-pill spg-pill-snow');
  movesPill.textContent = t.moves(0);
  leftGroup.append(pipsWrap, movesPill);

  const shuffleBtn = el('button', 'spg-btn spg-btn-soft spg-btn-icon', {
    type: 'button',
    'aria-label': t.shuffleAria
  });
  const shuffleIconSlot = el('span', 'spg-inline-icon');
  setSvgHtml(shuffleIconSlot, svgShuffleIcon());
  const shuffleTextSpan = el('span');
  shuffleTextSpan.textContent = t.shuffle;
  shuffleBtn.append(shuffleIconSlot, shuffleTextSpan);

  hud.append(leftGroup, shuffleBtn);

  const instruction = el('p', 'spg-instruction');
  instruction.textContent = t.instruction;

  // Board container (holds grid, confetti, and win overlay)
  const boardWrap = el('div', 'spg-board-wrap');
  const grid = el('div', 'spg-grid', {
    role: 'group',
    'aria-label': t.boardLabel
  });
  const confettiLayer = el('div', 'spg-confetti-layer', { 'aria-hidden': 'true' });

  const winOverlay = el('div', 'spg-win-overlay', { 'aria-hidden': 'true' });
  const winCard = el('div', 'spg-win-card', { role: 'status', 'aria-live': 'polite' });
  const badgeWrap = el('div');
  setSvgHtml(badgeWrap, svgCapybaraSealBadge());
  const winTitle = el('h3', 'spg-win-title');
  winTitle.textContent = t.winTitle;
  const winBody = el('p', 'spg-win-body');
  const winMeta = el('div', 'spg-win-meta');
  const winActions = el('div', 'spg-win-actions');
  const admireBtn = el('button', 'spg-btn spg-btn-soft', { type: 'button' });
  admireBtn.textContent = t.admire;
  const replayBtn = el('button', 'spg-btn spg-btn-primary', { type: 'button' });
  replayBtn.textContent = t.replay;
  winActions.append(admireBtn, replayBtn);
  winCard.append(badgeWrap.firstElementChild, winTitle, winBody, winMeta, winActions);
  winOverlay.appendChild(winCard);

  boardWrap.append(grid, confettiLayer, winOverlay);

  // Footer status bar
  const footer = el('div', 'spg-footer');
  const statusText = el('div', 'spg-status-text', {
    role: 'status',
    'aria-live': 'polite'
  });
  statusText.textContent = t.ready;
  const bestText = el('div', 'spg-best-text');
  footer.append(statusText, bestText);

  wrapper.append(hud, instruction, boardWrap, footer);
  root.replaceChildren(wrapper);

  // Round state
  let cards = [];
  let flipped = [];
  let mismatchTimer = null;
  let moves = 0;
  let matchedPairs = 0;
  let roundWon = false;

  function stampName(designIndex) {
    return zh ? STAMP_DESIGNS[designIndex].zh : STAMP_DESIGNS[designIndex].en;
  }

  function updateCardAria(card) {
    const num = card.index + 1;
    if (card.matched) {
      card.btn.setAttribute('aria-label', t.cardDone(num, stampName(card.design)));
      card.btn.setAttribute('aria-pressed', 'true');
    } else if (card.flipped) {
      card.btn.setAttribute('aria-label', t.cardUp(num, stampName(card.design)));
      card.btn.setAttribute('aria-pressed', 'true');
    } else {
      card.btn.setAttribute('aria-label', t.cardDown(num));
      card.btn.setAttribute('aria-pressed', 'false');
    }
  }

  function updateHud() {
    pipsWrap.setAttribute('aria-label', t.pairsAria(matchedPairs));
    movesPill.textContent = t.moves(moves);
    for (let i = 0; i < TOTAL_PAIRS; i++) {
      pips[i].classList.toggle('spg-filled', i < matchedPairs);
    }
    bestText.textContent = bestMoves !== null ? t.best(bestMoves) : '';
  }

  function resolvePendingMismatch() {
    if (mismatchTimer !== null) {
      clearTimeout(mismatchTimer);
      timers.delete(mismatchTimer);
      mismatchTimer = null;
      for (const c of flipped) {
        if (!c.matched) {
          c.flipped = false;
          c.btn.classList.remove('spg-flipped', 'spg-mismatch');
          updateCardAria(c);
        }
      }
      flipped = [];
    }
  }

  function launchConfetti() {
    confettiLayer.replaceChildren();
    if (reduced) return;
    const colors = ['#dfa639', '#c44352', '#e49aa5', '#235c66', '#9cc6df'];
    for (let i = 0; i < 18; i++) {
      const piece = el('span', 'spg-confetti-piece');
      piece.style.left = `${6 + ((i * 5.2 + (i % 3) * 2) % 88)}%`;
      piece.style.setProperty('--spg-delay', `${(i % 6) * 85}ms`);
      piece.style.setProperty('--spg-dur', `${1250 + (i % 4) * 210}ms`);
      piece.style.setProperty('--spg-dx', `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 7)}px`);
      piece.style.setProperty('--spg-rot', `${(i % 2 === 0 ? 1 : -1) * (180 + i * 18)}deg`);
      setSvgHtml(piece, svgConfettiShape(i % 3, colors[i % colors.length]));
      confettiLayer.appendChild(piece);
    }
  }

  function handleWin() {
    roundWon = true;
    if (bestMoves === null || moves < bestMoves) {
      bestMoves = moves;
    }
    updateHud();
    safeCall(sound, 'win');
    if (!stampAwarded) {
      stampAwarded = true;
      safeCall(win);
    }

    const rank = t.rank(moves);
    winBody.textContent = t.winBody(moves);
    winMeta.textContent = t.winMeta(rank, bestMoves);

    // Satisfying wave shimmer across the completed stamp sheet
    if (!reduced) {
      cards.forEach((c, idx) => {
        c.btn.style.setProperty('--spg-delay', `${idx * 42}ms`);
        c.btn.classList.add('spg-wave');
      });
      launchConfetti();
    }

    later(() => {
      winOverlay.classList.add('spg-open');
      winOverlay.setAttribute('aria-hidden', 'false');
      replayBtn.focus({ preventScroll: true });
    }, reduced ? 120 : 660);
  }

  function flipCard(card) {
    if (roundWon || card.matched) return;
    // Allow snappy play: tapping a 3rd card immediately clears a pending mismatch
    if (mismatchTimer !== null) {
      if (flipped.includes(card)) return;
      resolvePendingMismatch();
    }
    if (card.flipped || flipped.length >= 2) return;

    card.flipped = true;
    card.btn.classList.add('spg-flipped');
    updateCardAria(card);
    flipped.push(card);

    if (flipped.length === 1) {
      safeCall(sound, 'tap');
      statusText.textContent = t.peek(stampName(card.design));
      return;
    }

    // Second card flipped
    moves += 1;
    updateHud();
    const [first, second] = flipped;

    if (first.design === second.design) {
      first.matched = true;
      second.matched = true;
      first.btn.classList.add('spg-matched', 'spg-just-matched');
      second.btn.classList.add('spg-matched', 'spg-just-matched');
      updateCardAria(first);
      updateCardAria(second);
      flipped = [];
      matchedPairs += 1;
      updateHud();
      statusText.textContent = t.matched(stampName(first.design));

      later(() => {
        first.btn.classList.remove('spg-just-matched');
        second.btn.classList.remove('spg-just-matched');
      }, 450);

      if (matchedPairs >= TOTAL_PAIRS) {
        handleWin();
      } else {
        safeCall(sound, 'good');
      }
    } else {
      safeCall(sound, 'tap');
      statusText.textContent = t.miss;
      first.btn.classList.add('spg-mismatch');
      second.btn.classList.add('spg-mismatch');
      mismatchTimer = later(() => {
        mismatchTimer = null;
        first.flipped = false;
        second.flipped = false;
        first.btn.classList.remove('spg-flipped', 'spg-mismatch');
        second.btn.classList.remove('spg-flipped', 'spg-mismatch');
        updateCardAria(first);
        updateCardAria(second);
        flipped = [];
      }, reduced ? 600 : 740);
    }
  }

  function dealBoard(focusFirst = false) {
    clearAllTimers();
    mismatchTimer = null;
    flipped = [];
    moves = 0;
    matchedPairs = 0;
    roundWon = false;
    confettiLayer.replaceChildren();
    winOverlay.classList.remove('spg-open');
    winOverlay.setAttribute('aria-hidden', 'true');
    setSvgHtml(shuffleIconSlot, svgShuffleIcon());
    shuffleTextSpan.textContent = t.shuffle;
    shuffleBtn.setAttribute('aria-label', t.shuffleAria);

    const deck = shuffleDeck(lastOrder);
    lastOrder = deck.slice();
    cards = [];
    grid.replaceChildren();

    deck.forEach((designIdx, idx) => {
      const btn = el('button', 'spg-card', {
        type: 'button',
        'data-spg-card': String(idx),
        'aria-pressed': 'false'
      });

      const inner = el('span', 'spg-card-inner');
      const back = el('span', 'spg-card-face spg-card-back');
      setSvgHtml(back, backSvg);

      const front = el('span', 'spg-card-face spg-card-front');
      setSvgHtml(front, STAMP_DESIGNS[designIdx].svg());
      const postmark = el('span', 'spg-postmark');
      setSvgHtml(postmark, postmarkSvg);
      front.appendChild(postmark);

      inner.append(back, front);
      btn.appendChild(inner);

      const card = {
        index: idx,
        design: designIdx,
        flipped: false,
        matched: false,
        btn
      };
      updateCardAria(card);
      cards.push(card);
      grid.appendChild(btn);
    });

    statusText.textContent = t.ready;
    updateHud();

    if (focusFirst && cards[0]) {
      cards[0].btn.focus({ preventScroll: true });
    }
  }

  // Event delegation on grid (keeps listener count tiny & clean)
  on(grid, 'click', (e) => {
    const btn = e.target.closest('.spg-card');
    if (!btn || !grid.contains(btn)) return;
    const idx = Number(btn.getAttribute('data-spg-card'));
    if (Number.isInteger(idx) && cards[idx]) {
      flipCard(cards[idx]);
    }
  });

  // Keyboard 2D grid navigation (4 columns x 3 rows)
  on(grid, 'keydown', (e) => {
    const btn = e.target.closest('.spg-card');
    if (!btn || !grid.contains(btn)) return;
    const idx = Number(btn.getAttribute('data-spg-card'));
    if (!Number.isInteger(idx)) return;
    const cols = 4;
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % cards.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + cards.length) % cards.length;
    else if (e.key === 'ArrowDown') next = (idx + cols) % cards.length;
    else if (e.key === 'ArrowUp') next = (idx - cols + cards.length) % cards.length;
    if (next >= 0 && cards[next]) {
      e.preventDefault();
      cards[next].btn.focus();
    }
  });

  // Admire finished stamp sheet (toggle win card off to inspect all 12 stamps)
  on(admireBtn, 'click', () => {
    safeCall(sound, 'tap');
    winOverlay.classList.remove('spg-open');
    winOverlay.setAttribute('aria-hidden', 'true');
    setSvgHtml(shuffleIconSlot, svgStarIcon(true));
    shuffleTextSpan.textContent = t.showStamp;
    shuffleBtn.setAttribute('aria-label', t.showStamp);
    shuffleBtn.focus({ preventScroll: true });
  });

  on(shuffleBtn, 'click', () => {
    safeCall(sound, 'tap');
    if (roundWon && !winOverlay.classList.contains('spg-open')) {
      winOverlay.classList.add('spg-open');
      winOverlay.setAttribute('aria-hidden', 'false');
      setSvgHtml(shuffleIconSlot, svgShuffleIcon());
      shuffleTextSpan.textContent = t.shuffle;
      shuffleBtn.setAttribute('aria-label', t.shuffleAria);
      replayBtn.focus({ preventScroll: true });
      return;
    }
    dealBoard(true);
  });

  on(replayBtn, 'click', () => {
    safeCall(sound, 'tap');
    dealBoard(true);
  });

  dealBoard(false);

  return function cleanup() {
    if (destroyed) return;
    destroyed = true;
    clearAllTimers();
    for (const off of listeners) off();
    listeners.length = 0;
    root.replaceChildren();
  };
}

// ============================================================================
// PUBLIC ENTRYPOINT
// ============================================================================

export function mountGame(root, id, opts = {}) {
  if (!root || !(root instanceof Element)) {
    return () => {};
  }
  const safeOpts = {
    zh: Boolean(opts && opts.zh),
    win: opts && typeof opts.win === 'function' ? opts.win : null,
    sound: opts && typeof opts.sound === 'function' ? opts.sound : null,
    reduced: Boolean(opts && opts.reduced)
  };

  if (id === 'catch') {
    return mountCatch(root, safeOpts);
  }
  if (id === 'pairs') {
    return mountPairs(root, safeOpts);
  }
  root.replaceChildren();
  return () => {};
}
