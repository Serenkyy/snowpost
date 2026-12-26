import { drawPostcard } from './postcard.js';

const COPY = {
  zh: {
    brand: 'SNOWPOST · 雪夜邮局',
    postmark: '27 FEB · AIR MAIL',
    greeting: '自怡，新年快乐！',
    yearLabel: '我们的第一个新年',
    guide: '在雪夜小岛上逛一逛，帮噜噜送出三枚心意邮票。',
    language: 'English',
    languageLabel: 'Switch to English',
    soundOn: '声音：开',
    soundOff: '声音：关',
    catch: '接住星光',
    pairs: '邮票配对',
    wish: '新年心愿',
    dates: '周末扭蛋机',
    datesTitle: '周末扭蛋机',
    datesEyebrow: '雪夜邮局 · 周末小票机',
    datesError: '扭蛋机正在加纸，请过一会儿再来拉一张。',
    letter: '密封的信',
    keepsake: '我们的纪念明信片',
    stamps: count => `${count} / 3 枚邮票`,
    countdown: value => `距离 2027 · ${value}`,
    arrived: '2027 已经来到 · 烟花随时为你亮起',
    replay: '点亮午夜烟花',
    close: '关闭',
    catchTitle: '接住星光邮票',
    pairsTitle: '冬日邮票配对',
    wishTitle: '写给新年的小心愿',
    wishIntro: '只保存在这台设备的浏览器里，不会上传，也不会传给任何人。',
    wishLabel: '你的私人心愿',
    wishPlaceholder: '愿新的一年……',
    fold: '折成星星，放进夜空',
    edit: '重新写一写',
    clear: '清除这个心愿',
    savedWish: '你的心愿安静地留在这台设备里。',
    wishReleased: '一颗只属于你的星星，已经飞进雪夜。',
    letterTitle: '给自怡的一封信',
    letterDate: '跨年夜 · 2026 → 2027',
    letterParagraphs: [
      '自怡：',
      '如果能把今年的一样东西装进信封，我会放进一个和你一起度过的、普普通通的星期六。不是某个盛大的时刻，只是我们醒来，慢慢决定今天吃什么、去哪里，或者干脆什么都不做。和你在一起以后，我总希望星期日能再多出几个小时。',
      '从 2026 年 2 月 27 日开始，我开始用另一种方式数日子：不是看过去了多少天，而是期待下一个我们可以见面的周末。那些看起来很小的时刻——一起走路、吃东西、说些只有我们懂的傻话——慢慢变成了这一年里最重要的部分。',
      '我想学好中文，不只是为了会说漂亮的话。我想听懂你随口说出的那些好笑的小吐槽，想在你还没来得及翻译以前就和你一起笑，也想用你的语言，准确地告诉你我有多珍惜你。',
      '新的一年，我还想和你一起过好多好多个周末。也想和你一起迎接那些不特别、却因为有彼此而变得很好的日子。',
      '这是我们的第一个新年。谢谢你让 2026 有了这么温暖的结尾。2027，请继续和我一起慢慢走吧。',
      '新年快乐，ZiYi。'
    ],
    keepsakeTitle: '三枚邮票，都送到了',
    keepsakeIntro: '这张只属于我们的新年明信片，现在可以带走了。',
    download: '下载明信片 PNG',
    fireworks: '放一场心形烟花',
    locked: '再送到三枚邮票，就能打开特别纪念。',
    gameWon: name => `${name}邮票已经盖好！`,
    storageBlocked: '浏览器不允许保存，但你的心愿仍会留在这一页，直到关闭。',
    petLines: ['噜噜说：新年也要记得吃橘子。', '噜噜把围巾分给你一半。', '噜噜说：周末是全世界最好的发明。', '你又摸了摸噜噜。它假装很淡定。', '噜噜偷偷把一颗星星塞进了邮包。'],
    sky: '天空亮了一下，像是在回信。',
    fallback: '雪夜小岛的灯还亮着。点点噜噜，或者从下面的邮票出发。',
    openPet: '摸摸噜噜',
    announceStamp: name => `获得${name}邮票`,
    ariaNav: '雪夜邮路',
    ariaWorld: '可探索的雪夜邮局小岛',
    ariaProgress: '邮票收集进度',
  },
  en: {
    brand: 'SNOWPOST · NIGHT POST',
    postmark: '27 FEB · AIR MAIL',
    greeting: 'Happy New Year, ZiYi!',
    yearLabel: 'Our first New Year',
    guide: 'Wander the snowy island and help Lulu deliver three little stamps of love.',
    language: '中文',
    languageLabel: '切换到中文',
    soundOn: 'Sound: on',
    soundOff: 'Sound: off',
    catch: 'Catch starlight',
    pairs: 'Stamp pairs',
    wish: 'A New Year wish',
    dates: 'Weekend lottery',
    datesTitle: 'Weekend lottery',
    datesEyebrow: 'WEEKEND TICKET PRESS',
    datesError: 'The ticket press is loading fresh paper. Please try again soon.',
    letter: 'Sealed letter',
    keepsake: 'Our keepsake postcard',
    stamps: count => `${count} / 3 stamps`,
    countdown: value => `Until 2027 · ${value}`,
    arrived: '2027 is here · the fireworks are always ready',
    replay: 'Light the midnight sky',
    close: 'Close',
    catchTitle: 'Catch the starlight stamp',
    pairsTitle: 'Match the winter stamps',
    wishTitle: 'A small wish for the new year',
    wishIntro: 'This stays only in this browser on this device. It is never uploaded or sent anywhere.',
    wishLabel: 'Your private wish',
    wishPlaceholder: 'In the new year, I hope…',
    fold: 'Fold into a star & release',
    edit: 'Edit my wish',
    clear: 'Clear this wish',
    savedWish: 'Your wish is safe in this browser.',
    wishReleased: 'A star that belongs only to you has joined the snowy night.',
    letterTitle: 'A letter for ZiYi',
    letterDate: 'New Year’s Eve · 2026 → 2027',
    letterParagraphs: [
      'Dear ZiYi,',
      'If I could put one thing from this year in an envelope, it would be a whole ordinary Saturday with you. Not a grand moment—just us waking up, taking our time deciding what to eat or where to go, or deciding to do nothing at all. Since being with you, I keep wishing Sundays had just a few more hours.',
      'Since 27 February 2026, I have started counting time differently. Less by the days already gone, and more by how soon the next weekend with you will arrive. The small things—walking somewhere together, sharing food, saying something silly only we understand—quietly became the most important parts of my year.',
      'I want to learn Chinese well, not only so I can say beautiful things. I want to understand your funny little asides before you have to translate them, to laugh with you right away, and to tell you precisely, in your own language, how much I treasure you.',
      'The first bit of Chinese I want to get exactly right is this: 新的一年，我还想和你一起过好多好多个周末。 In the new year, I still want to spend so many, many weekends with you—and all the ordinary days that become good simply because we are together.',
      'This is our first New Year as a couple. Thank you for giving 2026 such a warm ending. In 2027, let’s keep going, slowly and side by side.',
      'Happy New Year, ZiYi.'
    ],
    keepsakeTitle: 'All three stamps made it home',
    keepsakeIntro: 'Our little New Year postcard is ready to keep.',
    download: 'Download postcard PNG',
    fireworks: 'Launch a heart-shaped finale',
    locked: 'Deliver all three stamps to open the keepsake.',
    gameWon: name => `${name} stamp delivered!`,
    storageBlocked: 'Saving is blocked, but your wish will stay on this page until it closes.',
    petLines: ['Lulu says: remember to eat a tangerine.', 'Lulu shares half of her scarf with you.', 'Lulu says weekends are the world’s best invention.', 'You pet Lulu again. She pretends to be very composed.', 'Lulu quietly slips a star into the postbag.'],
    sky: 'The sky blinked back, like a reply.',
    fallback: 'The island lights are still glowing. Pet Lulu, or begin with a stamp below.',
    openPet: 'Pet Lulu',
    announceStamp: name => `${name} stamp earned`,
    ariaNav: 'Snowpost route',
    ariaWorld: 'Explorable snowy night post island',
    ariaProgress: 'Stamp collection progress',
  },
};

const STORAGE = {
  language: 'snowpost-language',
  progress: 'snowpost-stamps',
  wish: 'snowpost-wish',
};

function safeStorage() {
  try {
    const key = '__snowpost_test__';
    localStorage.setItem(key, key);
    localStorage.removeItem(key);
    return localStorage;
  } catch {
    const memory = new Map();
    return {
      blocked: true,
      getItem: key => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, String(value)),
      removeItem: key => memory.delete(key),
    };
  }
}

function icon(name) {
  const icons = {
    envelope: '<svg viewBox="0 0 64 42" aria-hidden="true"><path d="M3 5h58v32H3z"/><path d="m4 7 28 20L60 7M4 36l19-16m37 16L41 20"/></svg>',
    catch: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="m24 4 4.7 12.6 13.3.6-10.4 8.3 3.5 13-11.1-7.6-11.1 7.6 3.5-13L6 17.2l13.3-.6z"/></svg>',
    pairs: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 16h15v21H7zm19-5h15v21H26z"/><path d="M11 21h7m12-5h7M11 27h7m12-5h7"/></svg>',
    wish: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 30 18l14 6-14 6-6 14-6-14-14-6 14-6z"/><circle cx="37" cy="9" r="2"/></svg>',
    letter: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 10h38v28H5z"/><path d="m6 12 18 14 18-14M6 37l13-15m23 15L29 22"/></svg>',
    sound: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 19h9l11-9v28l-11-9H7z"/><path d="M34 17c3 4 3 10 0 14m5-19c7 7 7 17 0 24"/></svg>',
    sparkle: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3c1 12 6 19 20 21-14 2-19 9-20 21-1-12-6-19-20-21 14-2 19-9 20-21Z"/></svg>',
    download: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5v26m-10-9 10 10 10-10M7 38h34"/></svg>',
    dates: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 10h38" stroke-width="3.2"/><path d="M9 16h30v5.4a3.1 3.1 0 0 0 0 6.2V36H9v-8.4a3.1 3.1 0 0 0 0-6.2z"/><path d="M31 19v14" stroke-dasharray="2 3"/><path d="M19.5 31.5c-3.8-2.7-5.6-4.6-5.6-6.6 0-1.5 1.1-2.6 2.6-2.6 1.2 0 2.3.7 3 1.8.7-1.1 1.8-1.8 3-1.8 1.5 0 2.6 1.1 2.6 2.6 0 2-1.8 3.9-5.6 6.6z"/></svg>',
  };
  return icons[name] || '';
}

function makeSky() {
  const stars = Array.from({ length: 68 }, (_, index) => {
    const left = (index * 47 + 13) % 100;
    const top = (index * 31 + 7) % 68;
    const size = index % 13 === 0 ? 3 : index % 5 === 0 ? 2 : 1;
    return `<i style="--x:${left}%;--y:${top}%;--s:${size}px;--d:${2 + (index % 5)}s"></i>`;
  }).join('');
  const snow = Array.from({ length: 34 }, (_, index) => {
    const left = (index * 37 + 5) % 100;
    const duration = 8 + (index % 9);
    const delay = -(index % 12);
    return `<b style="--x:${left}%;--fall:${duration}s;--delay:${delay}s;--drift:${18 + (index % 4) * 12}px"></b>`;
  }).join('');
  return `<div class="stars" aria-hidden="true">${stars}</div><div class="snow" aria-hidden="true">${snow}</div>`;
}

function fallbackIsland(image) {
  const imageStyle = image ? ` style="--island-image:url('${image}')"` : '';
  return `<div class="fallback-island"${imageStyle}>
    <div class="fallback-art" aria-hidden="true">
      <div class="hill hill-back"></div><div class="hill hill-front"></div>
      <div class="pine pine-a"></div><div class="pine pine-b"></div><div class="pine pine-c"></div>
      <div class="post-office"><span></span><i></i><b></b></div>
      <div class="mailbox-mini"></div><div class="gift-mini gift-one"></div><div class="gift-mini gift-two"></div>
    </div>
    <button class="fallback-pet" type="button" data-pick="capybara"><span class="capy-ears"></span><span class="capy-face">•ᴥ•</span><span class="capy-scarf"></span><span data-copy="openPet"></span></button>
    <p data-copy="fallback"></p>
  </div>`;
}

function navButton(id, iconName) {
  return `<button class="route-stamp route-${id}" type="button" data-open="${id}">
    <span class="stamp-teeth" aria-hidden="true"></span>
    <span class="route-icon">${icon(iconName)}</span>
    <span data-copy="${id}"></span>
    <i class="earned-mark" aria-hidden="true">✓</i>
  </button>`;
}

export function initSnowpost({ createWorld, mountGame, mountDates = null, fallbackImage = '' }) {
  const storage = safeStorage();
  const mediaReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => mediaReduced.matches;
  const savedLanguage = storage.getItem(STORAGE.language);
  const state = {
    zh: savedLanguage !== 'en',
    sound: false,
    stamps: new Set(parseJson(storage.getItem(STORAGE.progress), []).filter(id => ['catch', 'pairs', 'wish'].includes(id))),
    wish: storage.getItem(STORAGE.wish) || '',
    world: null,
    cleanupGame: null,
    lastFocus: null,
    petCount: 0,
    audio: null,
    dialogOpen: false,
    pendingMidnight: false,
    wasBeforeMidnight: new Date() < new Date(2027, 0, 1, 0, 0, 0),
  };

  document.body.innerHTML = `<div class="snowpost-shell">
    ${makeSky()}
    <div class="aurora" aria-hidden="true"></div><div class="moon" aria-hidden="true"></div>
    <div class="distant-hills" aria-hidden="true"><i></i><i></i><i></i></div>
    <header class="topbar">
      <div class="brand-lockup" aria-label="Snowpost">
        <span class="wing wing-left" aria-hidden="true"></span><span class="brand-envelope">${icon('envelope')}</span><span class="wing wing-right" aria-hidden="true"></span>
        <span class="brand-words"><b data-copy="brand"></b><small data-copy="postmark"></small></span>
      </div>
      <div class="utilities">
        <button class="utility language-toggle" type="button"><span data-copy="language"></span></button>
        <button class="utility sound-toggle" type="button"><span class="utility-icon">${icon('sound')}</span><span data-sound-copy></span></button>
      </div>
    </header>

    <main>
      <section class="greeting-block" aria-labelledby="main-greeting">
        <div class="year-ribbon"><span>20</span><b>27</b><i data-copy="yearLabel"></i></div>
        <h1 id="main-greeting" data-copy="greeting"></h1>
        <p data-copy="guide"></p>
      </section>

      <section class="world-stage" data-copy-aria="ariaWorld">
        <div class="world-host"></div>
        <div class="fallback-wrap" hidden>${fallbackIsland(fallbackImage)}</div>
        <button class="sky-secret" type="button" aria-label="Sky"></button>
        <div class="speech-note" role="status" aria-live="polite"></div>
      </section>

      <section class="midnight-line" aria-live="polite">
        <span class="countdown"></span>
        <button class="midnight-button" type="button"><span>${icon('sparkle')}</span><b data-copy="replay"></b></button>
      </section>

      <nav class="route${mountDates ? ' route-six' : ''}" data-copy-aria="ariaNav">
        <div class="route-thread" aria-hidden="true"></div>
        ${navButton('catch', 'catch')}
        ${navButton('pairs', 'pairs')}
        ${navButton('wish', 'wish')}
        ${mountDates ? navButton('dates', 'dates') : ''}
        ${navButton('letter', 'letter')}
        <button class="route-stamp route-keepsake keepsake-button" type="button" data-open="keepsake" disabled>
          <span class="stamp-teeth" aria-hidden="true"></span><span class="route-icon">${icon('sparkle')}</span><span data-copy="keepsake"></span><i class="lock-mark" aria-hidden="true">3</i>
        </button>
      </nav>
      <div class="progress-postmark" role="status" data-copy-aria="ariaProgress"><span class="progress-ring"></span><b data-progress></b><i>SNOWPOST · 2027</i></div>
    </main>

    <canvas class="fireworks" aria-hidden="true"></canvas>
    <div class="toast" role="status" aria-live="polite"></div>
    <dialog class="postal-dialog"><div class="dialog-frame">
      <button class="dialog-close" type="button" data-close><span aria-hidden="true">×</span><span class="sr-only" data-copy="close"></span></button>
      <div class="dialog-ornament" aria-hidden="true"><span>✦</span><b>SNOWPOST · 2027</b><span>✦</span></div>
      <div class="dialog-content"></div>
    </div></dialog>
  </div>`;

  const shell = document.querySelector('.snowpost-shell');
  const dialog = document.querySelector('.postal-dialog');
  const dialogContent = document.querySelector('.dialog-content');
  const worldHost = document.querySelector('.world-host');
  const fallbackWrap = document.querySelector('.fallback-wrap');

  function t(key) {
    const value = COPY[state.zh ? 'zh' : 'en'][key];
    return typeof value === 'function' ? value : value ?? key;
  }

  function persist(key, value) {
    storage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }

  function setLanguage() {
    const lang = state.zh ? 'zh-Hans' : 'en';
    document.documentElement.lang = lang;
    document.title = 'Snowpost · 2027';
    document.querySelectorAll('[data-copy]').forEach(node => {
      const key = node.dataset.copy;
      const value = t(key);
      if (typeof value === 'string') node.textContent = value;
    });
    document.querySelectorAll('[data-copy-aria]').forEach(node => node.setAttribute('aria-label', t(node.dataset.copyAria)));
    const langButton = document.querySelector('.language-toggle');
    langButton.setAttribute('aria-label', t('languageLabel'));
    renderSound();
    renderProgress();
    updateCountdown();
    persist(STORAGE.language, state.zh ? 'zh' : 'en');
    shell.classList.toggle('is-en', !state.zh);
  }

  function renderSound() {
    document.querySelector('[data-sound-copy]').textContent = t(state.sound ? 'soundOn' : 'soundOff');
    document.querySelector('.sound-toggle').setAttribute('aria-pressed', String(state.sound));
  }

  function renderProgress() {
    const count = state.stamps.size;
    document.querySelector('.progress-postmark [data-progress]').textContent = t('stamps')(count);
    document.querySelector('.progress-ring').style.setProperty('--progress', `${count / 3}turn`);
    ['catch', 'pairs', 'wish'].forEach(id => document.querySelector(`.route-${id}`)?.classList.toggle('earned', state.stamps.has(id)));
    const keepsake = document.querySelector('.keepsake-button');
    keepsake.disabled = count < 3;
    keepsake.classList.toggle('unlocked', count === 3);
    keepsake.querySelector('.lock-mark').textContent = count === 3 ? '✦' : String(3 - count);
    state.world?.setProgress?.([...state.stamps]);
  }

  function sound(name = 'tap') {
    if (!state.sound) return;
    try {
      state.audio ||= new AudioContext();
      const context = state.audio;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;
      const tones = { tap: [540, 0.045], good: [760, 0.08], win: [520, 0.22] };
      const [frequency, duration] = tones[name] || tones.tap;
      oscillator.type = name === 'win' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, now);
      if (name === 'win') oscillator.frequency.exponentialRampToValueAtTime(980, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    } catch { state.sound = false; renderSound(); }
  }

  function toast(message) {
    const node = document.querySelector('.toast');
    node.textContent = message;
    node.classList.add('visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.classList.remove('visible'), 3200);
  }

  function award(id) {
    if (!['catch', 'pairs', 'wish'].includes(id)) return;
    const fresh = !state.stamps.has(id);
    state.stamps.add(id);
    persist(STORAGE.progress, [...state.stamps]);
    renderProgress();
    if (fresh) {
      sound('win');
      toast(t('announceStamp')(t(id)));
      burst(innerWidth * 0.5, innerHeight * 0.57, false);
    }
  }

  function openDialog(id) {
    state.lastFocus = document.activeElement;
    state.dialogOpen = true;
    state.world?.pause?.(true);
    state.cleanupGame?.();
    state.cleanupGame = null;
    dialog.className = `postal-dialog dialog-${id}`;
    if (id === 'catch' || id === 'pairs') renderGame(id);
    if (id === 'wish') renderWish();
    if (id === 'letter') renderLetter();
    if (id === 'keepsake') renderKeepsake();
    if (id === 'dates') renderDates();
    const heading = dialogContent.querySelector('h2');
    if (heading) { heading.id = 'snowpost-dialog-title'; dialog.setAttribute('aria-labelledby', heading.id); }
    else dialog.removeAttribute('aria-labelledby');
    if (!dialog.open) dialog.showModal();
    requestAnimationFrame(() => (dialogContent.querySelector('button, textarea, [tabindex]') || document.querySelector('[data-close]')).focus());
    sound('tap');
  }

  function closeDialog() {
    if (!dialog.open) return;
    state.cleanupGame?.();
    state.cleanupGame = null;
    dialog.close();
    state.dialogOpen = false;
    state.world?.pause?.(false);
    state.lastFocus?.focus?.();
    if (state.pendingMidnight) {
      state.pendingMidnight = false;
      celebrate();
    }
  }

  function renderGame(id) {
    dialogContent.innerHTML = `<header class="dialog-heading"><span class="dialog-stamp-icon">${icon(id)}</span><div><small>SNOWPOST ACTIVITY</small><h2>${t(`${id}Title`)}</h2></div></header><div class="game-root"></div>`;
    const root = dialogContent.querySelector('.game-root');
    try {
      state.cleanupGame = mountGame(root, id, {
        zh: state.zh,
        reduced: isReduced(),
        sound,
        win: () => { award(id); toast(t('gameWon')(t(id))); },
      }) || null;
    } catch (error) {
      root.innerHTML = `<p class="gentle-error">${state.zh ? '这枚邮票正在路上，请过一会儿再试。' : 'This stamp is still on its way. Please try again soon.'}</p>`;
      console.warn('Snowpost activity unavailable', error);
    }
  }

  function renderWish(released = Boolean(state.wish)) {
    dialogContent.innerHTML = `<header class="dialog-heading"><span class="dialog-stamp-icon">${icon('wish')}</span><div><small>PRIVATE · LOCAL ONLY</small><h2>${t('wishTitle')}</h2></div></header>
      <div class="wish-scene ${released ? 'released' : ''}">
        <div class="paper-star" aria-hidden="true"><i></i><b></b><span>✦</span></div>
        <p class="privacy-note">${t('wishIntro')}</p>
        <label class="wish-label"><span>${t('wishLabel')}</span><textarea rows="5" maxlength="420" placeholder="${t('wishPlaceholder')}">${escapeHtml(state.wish)}</textarea></label>
        <p class="wish-saved">${t('savedWish')}</p>
        <div class="dialog-actions">
          <button class="action-primary fold-wish" type="button">${icon('wish')}<span>${t('fold')}</span></button>
          ${state.wish ? `<button class="action-secondary edit-wish" type="button">${t('edit')}</button><button class="text-action clear-wish" type="button">${t('clear')}</button>` : ''}
        </div>
      </div>`;
    const textarea = dialogContent.querySelector('textarea');
    dialogContent.querySelector('.fold-wish').addEventListener('click', () => {
      const value = textarea.value.trim();
      if (!value) { textarea.focus(); return; }
      state.wish = value;
      persist(STORAGE.wish, value);
      dialogContent.querySelector('.wish-scene').classList.add('released');
      award('wish');
      sound('good');
      toast(storage.blocked ? t('storageBlocked') : t('wishReleased'));
      setTimeout(() => { if (dialog.open && dialogContent.querySelector('.wish-scene')) renderWish(true); }, isReduced() ? 0 : 900);
    });
    dialogContent.querySelector('.edit-wish')?.addEventListener('click', () => {
      dialogContent.querySelector('.wish-scene').classList.remove('released');
      textarea.focus();
    });
    dialogContent.querySelector('.clear-wish')?.addEventListener('click', () => {
      state.wish = '';
      storage.removeItem(STORAGE.wish);
      renderWish(false);
    });
  }

  function renderDates() {
    dialogContent.innerHTML = `<header class="dialog-heading"><span class="dialog-stamp-icon">${icon('dates')}</span><div><small>${t('datesEyebrow')}</small><h2>${t('datesTitle')}</h2></div></header><div class="dates-root"></div>`;
    const root = dialogContent.querySelector('.dates-root');
    try {
      if (typeof mountDates !== 'function') throw new Error('mountDates unavailable');
      const cleanup = mountDates(root, { zh: state.zh, reduced: isReduced(), sound });
      state.cleanupGame = typeof cleanup === 'function' ? cleanup : null;
    } catch (error) {
      root.innerHTML = `<p class="gentle-error">${t('datesError')}</p>`;
      console.warn('Snowpost weekend lottery unavailable', error);
    }
  }

  function renderLetter() {
    const paragraphs = t('letterParagraphs').map((paragraph, index) => `<p class="letter-p-${index}">${paragraph}</p>`).join('');
    dialogContent.innerHTML = `<div class="letter-wrap">
      <div class="opened-envelope" aria-hidden="true"><i></i><b></b><span>ZIYI · 2027</span></div>
      <article class="letter-paper"><header><small>${t('letterDate')}</small><h2>${t('letterTitle')}</h2><i>27 FEB</i></header>${paragraphs}<footer><span>✦</span><b>SNOWPOST</b><span>✦</span></footer></article>
    </div>`;
  }

  function renderKeepsake() {
    if (state.stamps.size < 3) {
      dialogContent.innerHTML = `<div class="locked-keepsake"><span>${icon('sparkle')}</span><h2>${t('keepsake')}</h2><p>${t('locked')}</p></div>`;
      return;
    }
    dialogContent.innerHTML = `<header class="dialog-heading"><span class="dialog-stamp-icon">${icon('sparkle')}</span><div><small>27 FEB · 2027</small><h2>${t('keepsakeTitle')}</h2></div></header>
      <p class="keepsake-intro">${t('keepsakeIntro')}</p><canvas class="postcard-preview" width="1200" height="800"></canvas>
      <div class="dialog-actions keepsake-actions"><button class="action-primary download-postcard" type="button">${icon('download')}<span>${t('download')}</span></button><button class="action-secondary finale-button" type="button">${t('fireworks')}</button></div>`;
    const canvas = dialogContent.querySelector('.postcard-preview');
    drawPostcard(canvas, state.zh);
    document.fonts?.ready.then(() => { if (canvas.isConnected) drawPostcard(canvas, state.zh); });
    dialogContent.querySelector('.download-postcard').addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = 'snowpost-2027.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      sound('good');
    });
    dialogContent.querySelector('.finale-button').addEventListener('click', () => { closeDialog(); setTimeout(celebrate, 120); });
  }

  function handlePick(id) {
    const dialogAliases = {
      catch: 'catch', tree: 'catch',
      pairs: 'pairs', presents: 'pairs',
      wish: 'wish', star: 'wish',
      letter: 'letter', mailbox: 'letter',
      dates: 'dates', lottery: 'dates', tickets: 'dates', machine: 'dates',
    };
    const dialogId = Object.hasOwn(dialogAliases, id) ? dialogAliases[id] : null;
    if (dialogId && (dialogId !== 'dates' || mountDates)) openDialog(dialogId);
    else if (id === 'pet' || id === 'capybara') pet();
    else if (id === 'sky' || id === 'empty') { burst(innerWidth * (0.25 + Math.random() * 0.5), innerHeight * 0.35, false); toast(t('sky')); }
  }

  function pet() {
    state.world?.pet?.();
    const lines = t('petLines');
    const line = lines[state.petCount % lines.length];
    state.petCount += 1;
    const note = document.querySelector('.speech-note');
    note.textContent = line;
    note.classList.add('visible');
    clearTimeout(pet.timer);
    pet.timer = setTimeout(() => note.classList.remove('visible'), 4200);
    sound('good');
    if (state.petCount > 4 && state.petCount % 3 === 0) burst(innerWidth * 0.52, innerHeight * 0.49, true);
  }

  function initWorld() {
    try {
      state.world = createWorld(worldHost, { onPick: handlePick, reduced: isReduced() });
      state.world.setProgress?.([...state.stamps]);
    } catch (error) {
      worldHost.hidden = true;
      fallbackWrap.hidden = false;
      shell.classList.add('has-fallback');
      console.warn('Snowpost island fallback active', error);
    }
  }

  function updateCountdown() {
    const now = new Date();
    const target = new Date(2027, 0, 1, 0, 0, 0);
    const countdown = document.querySelector('.countdown');
    if (now >= target) {
      countdown.textContent = t('arrived');
      if (state.wasBeforeMidnight) {
        state.wasBeforeMidnight = false;
        if (state.dialogOpen) state.pendingMidnight = true;
        else celebrate();
      }
      return;
    }
    const seconds = Math.max(0, Math.floor((target - now) / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    const value = days > 0 ? `${days}${state.zh ? '天 ' : 'd '}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}` : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    countdown.textContent = t('countdown')(value);
  }

  function celebrate() {
    state.world?.celebrate?.();
    sound('win');
    const centerX = innerWidth / 2;
    const centerY = innerHeight * 0.36;
    const timings = isReduced() ? [0] : [0, 320, 680, 1040, 1450, 1850];
    timings.forEach((delay, index) => setTimeout(() => burst(centerX + ((index % 3) - 1) * innerWidth * 0.2, centerY + (index % 2) * 55, index === timings.length - 1), delay));
  }

  function burst(x, y, heart) {
    const canvas = document.querySelector('.fireworks');
    const context = canvas.getContext('2d');
    const ratio = devicePixelRatio || 1;
    canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
    canvas.style.width = `${innerWidth}px`; canvas.style.height = `${innerHeight}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const colors = ['#f5d477', '#f6a8b8', '#b9e8ed', '#fff8db', '#d75768'];
    const particles = Array.from({ length: heart ? 56 : 42 }, (_, index) => {
      const angle = (index / (heart ? 56 : 42)) * Math.PI * 2;
      let speed = 42 + (index % 7) * 7;
      let vx = Math.cos(angle) * speed;
      let vy = Math.sin(angle) * speed;
      if (heart) {
        const parameter = angle;
        vx = 5.2 * 16 * Math.sin(parameter) ** 3;
        vy = -5.2 * (13 * Math.cos(parameter) - 5 * Math.cos(2 * parameter) - 2 * Math.cos(3 * parameter) - Math.cos(4 * parameter));
      }
      return { x, y, vx, vy, life: 1, color: colors[index % colors.length] };
    });
    if (isReduced()) {
      particles.forEach(particle => {
        context.fillStyle = particle.color;
        context.beginPath(); context.arc(particle.x + particle.vx * .5, particle.y + particle.vy * .5, 2.8, 0, Math.PI * 2); context.fill();
      });
      setTimeout(() => context.clearRect(0, 0, innerWidth, innerHeight), 650);
      return;
    }
    const start = performance.now();
    function frame(time) {
      const elapsed = Math.min(1.6, (time - start) / 1000);
      context.clearRect(0, 0, innerWidth, innerHeight);
      particles.forEach(particle => {
        const alpha = Math.max(0, 1 - elapsed / 1.5);
        const px = particle.x + particle.vx * elapsed;
        const py = particle.y + particle.vy * elapsed + 35 * elapsed * elapsed;
        context.fillStyle = colorAlpha(particle.color, alpha);
        context.beginPath(); context.arc(px, py, 2.4, 0, Math.PI * 2); context.fill();
      });
      if (elapsed < 1.5) requestAnimationFrame(frame);
      else context.clearRect(0, 0, innerWidth, innerHeight);
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener('click', event => {
    const open = event.target.closest('[data-open]');
    if (open) openDialog(open.dataset.open);
    if (event.target.closest('[data-close]')) closeDialog();
    const pick = event.target.closest('[data-pick]');
    if (pick) handlePick(pick.dataset.pick);
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
  dialog.addEventListener('close', () => {
    if (state.cleanupGame) {
      state.cleanupGame();
      state.cleanupGame = null;
    }
    state.dialogOpen = false;
    state.world?.pause?.(false);
  });
  document.querySelector('.language-toggle').addEventListener('click', () => { state.zh = !state.zh; setLanguage(); if (dialog.open) closeDialog(); sound('tap'); });
  document.querySelector('.sound-toggle').addEventListener('click', () => { state.sound = !state.sound; renderSound(); sound('good'); });
  document.querySelector('.midnight-button').addEventListener('click', celebrate);
  document.querySelector('.sky-secret').addEventListener('click', event => { burst(event.clientX || innerWidth / 2, event.clientY || innerHeight / 3, false); });
  document.addEventListener('visibilitychange', () => state.world?.pause?.(document.hidden || state.dialogOpen));

  setLanguage();
  renderProgress();
  initWorld();
  updateCountdown();
  setInterval(updateCountdown, 1000);

}

function parseJson(value, fallback) {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath(); context.roundRect(x, y, width, height, radius);
}

function colorAlpha(hex, alpha) {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${value >> 16},${(value >> 8) & 255},${value & 255},${alpha})`;
}
