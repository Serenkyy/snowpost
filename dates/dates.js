/* Weekend ticket machine — a capybara-run stamp dispenser (2027 love gift).
   Stand-alone ES module. No imports, no globals. Styles live in dates.css (all wkt- prefixed). */

const INK = '#182a46', BERRY = '#b3243f', ROSE = '#f2a5b8', BLUSH = '#f8d3dd', PINE = '#2f5d4a',
  GOLD = '#d4a640', GOLD2 = '#efcf79', SNOW = '#cfe3f0', IVORY = '#fbf3e4', TANG = '#f28a2a';
const S = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;
const F = (n) => +n.toFixed(2);
const FONT_ZH = `font-family="'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC',sans-serif"`;

/* ---------- tiny drawing helpers ---------- */
const bg = (c) => `<rect width="120" height="120" fill="${c}"/>`;
function starPts(cx, cy, ro, ri, n = 5) {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro, a = -Math.PI / 2 + (i * Math.PI) / n;
    p.push(F(cx + r * Math.cos(a)) + ',' + F(cy + r * Math.sin(a)));
  }
  return p.join(' ');
}
const star = (cx, cy, ro, ri, fill, sw = 1.2) =>
  `<polygon points="${starPts(cx, cy, ro, ri)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const spark = (x, y, r, fill) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${fill}"/>`;
const heart = (x, y, s, fill) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4C-6 -1 -10 -5 -6 -9C-3 -11 0 -9 0 -6C0 -9 3 -11 6 -9C10 -5 6 -1 0 4Z" fill="${fill}" stroke="${INK}" stroke-width="${F(1.2 / s)}" stroke-linejoin="round"/>`;
function flower(x, y, r, rot = 0, fill = '#f8c9d6') {
  let p = '';
  for (let i = 0; i < 5; i++)
    p += `<ellipse cx="0" cy="${F(-r * 0.55)}" rx="${F(r * 0.42)}" ry="${F(r * 0.58)}" transform="rotate(${i * 72})"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot})" fill="${fill}" stroke="${INK}" stroke-width=".9">${p}<circle r="${F(r * 0.2)}" fill="${GOLD}" stroke="none"/></g>`;
}
const petal = (x, y, rot, s = 1, fill = '#f8c9d6') =>
  `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 -5C5 -5 6 3 0 5C-6 3 -5 -5 0 -5Z" fill="${fill}" stroke="${INK}" stroke-width="${F(.9 / s)}"/>`;
function gearPath(cx, cy, ro, ri, n) {
  let d = '';
  const step = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = i * step;
    [[ri, a - step * 0.28], [ro, a - step * 0.16], [ro, a + step * 0.16], [ri, a + step * 0.28]].forEach((q, k) => {
      d += (i === 0 && k === 0 ? 'M' : 'L') + F(cx + q[0] * Math.cos(q[1])) + ' ' + F(cy + q[0] * Math.sin(q[1])) + ' ';
    });
  }
  return d + 'Z';
}
function lantern(withString = true) {
  return `<svg viewBox="0 0 40 74" aria-hidden="true" focusable="false">
  ${withString ? `<path d="M20 0V9" stroke="${INK}" stroke-width="1.4"/>` : ''}
  <rect x="12" y="8" width="16" height="6" rx="2" fill="${GOLD}" stroke="${INK}" stroke-width="1.3"/>
  <ellipse cx="20" cy="33" rx="16" ry="19" fill="${BERRY}" stroke="${INK}" stroke-width="1.5"/>
  <ellipse cx="20" cy="33" rx="8" ry="19" fill="none" stroke="${GOLD2}" stroke-width="1"/>
  <path d="M20 14V52M5 33H35" stroke="${GOLD2}" stroke-width=".9" opacity=".8"/>
  <ellipse cx="14" cy="26" rx="3" ry="6" fill="#fff" opacity=".28" transform="rotate(18 14 26)"/>
  <rect x="12" y="51" width="16" height="6" rx="2" fill="${GOLD}" stroke="${INK}" stroke-width="1.3"/>
  <path d="M20 57V66M17 66H23L24 73H16Z" fill="${GOLD2}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;
}

/* ---------- the capybara (shared by the machine and a ticket) ---------- */
function capyHead(both) {
  const eShut = `<g class="wkt-eshut" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"><path d="M-23 -4Q-18 1.5 -13 -4"/><path d="M13 -4Q18 1.5 23 -4"/><path d="M-24.5 -2.5l-2 1.2M24.5 -2.5l2 1.2" stroke-width="1.2"/></g>`;
  const eOpen = both
    ? `<g class="wkt-eopen"><circle cx="-18" cy="-3" r="3.5" fill="${INK}"/><circle cx="18" cy="-3" r="3.5" fill="${INK}"/><circle cx="-16.8" cy="-4.3" r="1.1" fill="#fff"/><circle cx="19.2" cy="-4.3" r="1.1" fill="#fff"/></g>`
    : '';
  return `
  <ellipse cx="-22" cy="-17" rx="7" ry="6" fill="#a15a2c" ${S}/><ellipse cx="-22" cy="-16.5" rx="3.4" ry="2.8" fill="#e7a98d"/>
  <ellipse cx="22" cy="-17" rx="7" ry="6" fill="#a15a2c" ${S}/><ellipse cx="22" cy="-16.5" rx="3.4" ry="2.8" fill="#e7a98d"/>
  <path d="M-31 4C-33 -14 -20 -22 0 -22C20 -22 33 -14 31 4C30 18 16 25 0 25C-16 25 -29 18 -31 4Z" fill="#b9713a" ${S} stroke-width="1.7"/>
  <ellipse cx="-11" cy="-14" rx="10" ry="3.6" fill="#d08f55" opacity=".7" transform="rotate(-12 -11 -14)"/>
  <path d="M-8 -17l1.5 3M-3 -19l1 3.4M3 -19l-1 3.4M8 -17l-1.5 3" stroke="#8c4c25" stroke-width="1" stroke-linecap="round" opacity=".7"/>
  <path d="M-15 5C-15 -2 -8 -5 0 -5C8 -5 15 -2 15 5C15 15 9 20 0 20C-9 20 -15 15 -15 5Z" fill="#96562b" ${S}/>
  <ellipse cx="0" cy="-1" rx="9" ry="2.6" fill="#bd7c47" opacity=".75"/>
  <ellipse cx="-5" cy="3.5" rx="1.9" ry="2.5" fill="#3a1b10"/><ellipse cx="5" cy="3.5" rx="1.9" ry="2.5" fill="#3a1b10"/>
  <path d="M-5 12Q-2.5 15 0 12Q2.5 15 5 12" fill="none" stroke="#3a1b10" stroke-width="1.4" stroke-linecap="round"/>
  <ellipse cx="-24.5" cy="7" rx="4.6" ry="3" fill="${ROSE}" opacity=".8"/><ellipse cx="24.5" cy="7" rx="4.6" ry="3" fill="${ROSE}" opacity=".8"/>
  ${eShut}${eOpen}`;
}
const tangerine = `<g class="wkt-tang" transform="translate(0 -28) rotate(-5)">
  <path d="M1 -10C3 -19 12 -19 14 -14C10 -11 5 -10 1 -10Z" fill="${PINE}" ${S} stroke-width="1.2"/>
  <circle r="10.5" fill="#f58a1f" ${S}/><path d="M-6.5 -5.5Q-4 -9 0 -9.3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>
  <circle cx="-3" cy="2" r=".7" fill="#c8600e"/><circle cx="3.5" cy="-1.5" r=".7" fill="#c8600e"/><circle cx="4" cy="5" r=".7" fill="#c8600e"/><circle cx="-5" cy="-2" r=".7" fill="#c8600e"/>
  <circle cx="0" cy="-10" r="1.5" fill="#8a4a14"/></g>`;

/* ---------- twelve ticket illustrations (120×120, each unique) ---------- */
const ILL = {
  noodles: () => `${bg('#bcd7ea')}
  <circle cx="60" cy="62" r="46" fill="#d5e6f2"/>
  <rect y="98" width="120" height="22" fill="#f1d4c4"/><path d="M0 98H120" stroke="${INK}" stroke-width="1.5"/>
  <ellipse cx="60" cy="104" rx="44" ry="7" fill="#fff6e8" ${S}/>
  <g fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".95"><path d="M42 44q-7-6 0-12t0-12"/><path d="M58 40q-7-6 0-12t0-12"/><path d="M74 44q-7-6 0-12t0-12"/></g>
  <path d="M16 58H104C103 86 86 100 60 100C34 100 17 86 16 58Z" fill="${BERRY}" ${S}/>
  <path d="M17 69H103L102 75H18Z" fill="${IVORY}" stroke="${INK}" stroke-width="1"/>
  <g fill="${GOLD}"><circle cx="30" cy="72" r="1.8"/><circle cx="42" cy="72" r="1.8"/><circle cx="54" cy="72" r="1.8"/><circle cx="66" cy="72" r="1.8"/><circle cx="78" cy="72" r="1.8"/><circle cx="90" cy="72" r="1.8"/></g>
  <path d="M45 99H75L72 106H48Z" fill="#8f1b33" ${S}/>
  <ellipse cx="60" cy="58" rx="44" ry="10" fill="#f4d79b" ${S}/>
  <path d="M26 58q8-7 16 0t16 0t16 0t14 0M30 62q8 5 16 0t16 0t16 0t8-2" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M26 58q8-7 16 0t16 0t16 0t14 0M30 62q8 5 16 0t16 0t16 0t8-2" fill="none" stroke="#fff1c9" stroke-width="3" stroke-linecap="round"/>
  <path d="M32 56a8 8 0 0 1 16 0Z" fill="${TANG}" ${S} stroke-width="1.2"/><path d="M40 56V49M35 55l2-5M45 55l-2-5" stroke="#fff" stroke-width=".9" opacity=".8"/>
  <circle cx="76" cy="55" r="7" fill="#fff0f3" ${S} stroke-width="1.2"/><path d="M76 55m-3.2 0a3.2 3.2 0 1 1 3.2 3.2" fill="none" stroke="${ROSE}" stroke-width="1.6" stroke-linecap="round"/>
  <g fill="none" stroke="${PINE}" stroke-width="1.5"><circle cx="58" cy="57" r="1.9"/><circle cx="63" cy="61" r="1.9"/><circle cx="54" cy="61" r="1.9"/><circle cx="88" cy="58" r="1.9"/></g>
  <path d="M112 36L74 57M108 29L70 52" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M112 36L74 57M108 29L70 52" stroke="#d79a56" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M16 33l-3 8l9-3Z" fill="${GOLD}" ${S} stroke-width="1.2"/><circle cx="20" cy="24" r="10" fill="${GOLD}" ${S}/>
  <text class="wkt-svgt" x="20" y="29" text-anchor="middle" font-size="14" font-weight="800" fill="${INK}">?</text>
  ${spark(100, 84, 4, '#fff')}${spark(12, 70, 3, '#fff')}`,

  piano: () => `${bg('#f6c9d4')}
  <circle cx="60" cy="40" r="44" fill="#fbdce4"/>
  <g stroke="${INK}" stroke-width="1" opacity=".75">${[0, 1, 2, 3, 4].map((i) => `<path d="M12 ${22 + i * 6}H108"/>`).join('')}</g>
  <path d="M19 20C27 20 27 36 18 40C11 44 13 52 20 48" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M34 8Q58-2 82 8" fill="none" stroke="${BERRY}" stroke-width="1.6" stroke-dasharray="3 2.4" stroke-linecap="round"/><path d="M82 8l-5-3.5M82 8l-5.5 3" stroke="${BERRY}" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M30 40V22M46 34V16" stroke="${INK}" stroke-width="1.8"/><path d="M30 22L46 16" stroke="${INK}" stroke-width="3.4"/>
  <ellipse cx="27" cy="41" rx="4.6" ry="3.4" transform="rotate(-20 27 41)" fill="${INK}"/><ellipse cx="43" cy="35" rx="4.6" ry="3.4" transform="rotate(-20 43 35)" fill="${INK}"/>
  <path d="M76 40V22M92 34V16" stroke="${BERRY}" stroke-width="1.8"/><path d="M76 22L92 16" stroke="${BERRY}" stroke-width="3.4"/>
  <ellipse cx="73" cy="41" rx="4.6" ry="3.4" transform="rotate(-20 73 41)" fill="${BERRY}"/><ellipse cx="89" cy="35" rx="4.6" ry="3.4" transform="rotate(-20 89 35)" fill="${BERRY}"/>
  <path d="M58 20V44M61 20V44" stroke="${INK}" stroke-width="1.2"/>
  <rect x="8" y="54" width="104" height="16" rx="3" fill="${BERRY}" ${S}/><path d="M12 62H108" stroke="${GOLD}" stroke-width="2"/>${heart(60, 61, 0.9, BLUSH)}
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${F(12 + i * 13.7)}" y="${i === 3 ? 72 : 70}" width="13.7" height="${i === 3 ? 36 : 38}" fill="${i === 3 ? ROSE : IVORY}" ${S} stroke-width="1"/>`).join('')}
  ${[0, 1, 3, 4, 5].map((i) => `<rect x="${F(12 + (i + 1) * 13.7 - 4.3)}" y="70" width="8.6" height="23" rx="1.4" fill="${INK}"/>`).join('')}
  ${petal(60, 97, 30, 1.3, '#fff')}${petal(36, 100, -20, 1, BLUSH)}${spark(104, 112, 3.5, '#fff')}`,

  tennis: () => {
    let strings = '';
    for (let x = -13; x <= 13; x += 4.3) {
      const h = Math.sqrt(Math.max(0, 1 - (x / 18) ** 2)) * 22;
      strings += `<path d="M${F(x)} ${F(-h)}V${F(h)}"/>`;
    }
    for (let y = -17; y <= 17; y += 4.4) {
      const w = Math.sqrt(Math.max(0, 1 - (y / 22) ** 2)) * 18;
      strings += `<path d="M${F(-w)} ${F(y)}H${F(w)}"/>`;
    }
    return `${bg('#cfe5d2')}
  <path d="M0 120L18 68H102L120 120Z" fill="#82c17f" ${S} stroke-width="1.3"/>
  <path d="M60 68V120M8 94H112M13 80H107" stroke="#fff" stroke-width="2" opacity=".9"/>
  <rect x="12" y="76" width="96" height="14" fill="#fff" opacity=".28"/>
  <g stroke="${INK}" stroke-width=".6" opacity=".7">${Array.from({ length: 25 }, (_, i) => `<path d="M${14 + i * 4} 77V90"/>`).join('')}<path d="M12 82H108M12 86H108"/></g>
  <rect x="10" y="73" width="100" height="5" rx="2" fill="#fff" ${S} stroke-width="1.2"/><path d="M10 72V96M110 72V96" stroke="${INK}" stroke-width="2.6"/>
  <ellipse cx="86" cy="104" rx="10" ry="2.6" fill="${INK}" opacity=".22"/>
  <path d="M46 40Q62 16 76 30" fill="none" stroke="${BERRY}" stroke-width="1.4" stroke-dasharray="2.4 2.8" stroke-linecap="round"/>
  <g transform="translate(34 44) rotate(-32)">
    <rect x="-3" y="19" width="6" height="30" rx="2.6" fill="#e9c27a" ${S}/><path d="M-3 28H3M-3 34H3M-3 40H3" stroke="${INK}" stroke-width="1"/>
    <ellipse rx="18" ry="22" fill="#fff" opacity=".35"/>
    <g stroke="${INK}" stroke-width=".8" opacity=".7">${strings}</g>
    <ellipse rx="18" ry="22" fill="none" stroke="${INK}" stroke-width="7.4"/><ellipse rx="18" ry="22" fill="none" stroke="${BERRY}" stroke-width="4.4"/>
    <path d="M-12 -14Q-8 -19 0 -19.5" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
  </g>
  <circle cx="86" cy="42" r="15" fill="#e4ec59" ${S} stroke-width="1.7"/>
  <path d="M74 33C80 38 80 47 74 52M98 33C92 38 92 47 98 52" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M78 40Q81 36.5 84 40M88 40Q91 36.5 94 40" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M79 45Q86 57 93 45Z" fill="${INK}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/><path d="M82.5 50.5Q86 47.6 89.5 50.5Q86 54 82.5 50.5Z" fill="${ROSE}"/>
  <ellipse cx="76.5" cy="46" rx="2.6" ry="1.7" fill="${ROSE}" opacity=".85"/><ellipse cx="95.5" cy="46" rx="2.6" ry="1.7" fill="${ROSE}" opacity=".85"/>
  <text class="wkt-svgt" x="104" y="20" font-size="11" font-weight="800" fill="${BERRY}" transform="rotate(12 104 20)">HA!</text>
  <text class="wkt-svgt" x="12" y="18" font-size="8" font-weight="800" fill="${PINE}" transform="rotate(-10 12 18)">ha ha</text>
  <path d="M104 40q6 2 7 8M106 52q4 2 5 6" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`;
  },

  film: () => {
    const stripes = [0, 1, 2, 3, 4].map((k) => { const x = 28 + k * 12; return `<path d="M${x} 20L${x + 6} 20L${x - 2} 29L${x - 8} 29Z" fill="${INK}"/>`; }).join('');
    const holes = (y) => Array.from({ length: 13 }, (_, i) => `<rect x="${9 + i * 8}" y="${y}" width="4.6" height="3.6" rx="1" fill="${IVORY}"/>`).join('');
    let ticks = '';
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ticks += `<path d="M${F(98 + 11 * Math.sin(a))} ${F(30 - 11 * Math.cos(a))}L${F(98 + 13 * Math.sin(a))} ${F(30 - 13 * Math.cos(a))}"/>`; }
    return `${bg('#f4e2ad')}
  <circle cx="98" cy="30" r="22" fill="#f8ecc6"/>
  <rect x="94" y="8" width="8" height="5" rx="1.4" fill="${GOLD}" ${S} stroke-width="1.2"/>
  <circle cx="98" cy="30" r="15" fill="${IVORY}" ${S}/>
  <path d="M98 30V16A14 14 0 0 1 110.5 36.5Z" fill="${BERRY}" opacity=".35"/>
  <g stroke="${INK}" stroke-width="1" stroke-linecap="round">${ticks}</g>
  <path d="M98 30L102.4 41.4" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><circle cx="98" cy="30" r="2" fill="${BERRY}"/>
  <g transform="rotate(-8 14 30)">
    <rect x="14" y="30" width="66" height="24" rx="2" fill="${INK}"/>
    <path d="M20 36H46M20 41H34" stroke="#fff" stroke-width="1.2" opacity=".7" stroke-linecap="round"/>
    <text class="wkt-svgt" x="76" y="51" text-anchor="end" font-size="19" font-weight="800" fill="${GOLD2}">27″</text>
    <rect x="14" y="19" width="66" height="9.5" rx="1.5" fill="${IVORY}" ${S} stroke-width="1.3"/>${stripes}
  </g>
  <rect x="5" y="62" width="110" height="52" rx="3" fill="${INK}"/>
  <g>${holes(65)}${holes(105)}</g>
  <rect x="11" y="71" width="30" height="30" fill="#2a4470"/>
  <path d="M30 78a6 6 0 1 0 5 8a4.5 4.5 0 0 1 -5 -8Z" fill="${GOLD2}"/>${star(18, 80, 2.6, 1.1, '#fff', 0)}${star(24, 90, 2, .9, '#fff', 0)}
  <path d="M11 101V94Q18 88 25 94Q33 98 41 92V101Z" fill="#1c3a2f"/>
  <rect x="45" y="71" width="30" height="30" fill="#fbe3c0"/>
  <circle cx="60" cy="87" r="10" fill="#f58a1f" ${S} stroke-width="1.2"/><path d="M60 77Q62 71 68 72Q66 77 60 77Z" fill="${PINE}" ${S} stroke-width=".9"/><path d="M54 83Q56 80 59 80" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>${spark(70, 78, 3, '#fff')}
  <rect x="79" y="71" width="30" height="30" fill="#f8d3dd"/>
  <path d="M94 71V76" stroke="${INK}" stroke-width="1"/><rect x="89.5" y="76" width="9" height="3" rx="1" fill="${GOLD}" ${S} stroke-width=".8"/><ellipse cx="94" cy="87" rx="6.5" ry="8" fill="${BERRY}" ${S} stroke-width="1"/><rect x="89.5" y="94" width="9" height="3" rx="1" fill="${GOLD}" ${S} stroke-width=".8"/>
  ${petal(84, 96, 30, .7)}${petal(104, 78, -30, .6)}
  <text class="wkt-svgt" x="13" y="76" font-size="5" font-weight="800" fill="#fff">1</text><text class="wkt-svgt" x="47" y="76" font-size="5" font-weight="800" fill="${INK}">2</text><text class="wkt-svgt" x="81" y="76" font-size="5" font-weight="800" fill="${INK}">3</text>`;
  },

  karaoke: () => {
    const mic = (x, y, rot, body) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <path d="M-4.2 -34L4.2 -34L2.6 0L-2.6 0Z" fill="${body}" ${S}/>
      <circle cy="-44" r="9.5" fill="#d9e1ec" ${S}/><path d="M-7 -49Q0 -45 7 -49M-9 -44H9M-7 -39Q0 -43 7 -39M0 -53.5V-34.5" fill="none" stroke="${INK}" stroke-width=".8" opacity=".6"/>
      <rect x="-6" y="-35" width="12" height="4" rx="1.4" fill="${GOLD}" ${S} stroke-width="1.1"/></g>`;
    const note = (x, y, c) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="3.6" ry="2.7" transform="rotate(-20)" fill="${c}"/><path d="M3 -1V-12Q8 -9 8 -5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/></g>`;
    return `${bg('#22385a')}
  <path d="M60 0L24 108H96Z" fill="#fff" opacity=".07"/>
  <path d="M0 0H22Q15 34 0 60Z" fill="${BERRY}" ${S} stroke-width="1.2"/><path d="M7 0Q10 24 0 44M14 0Q16 22 8 44" fill="none" stroke="#7f1229" stroke-width="1.2"/>
  <path d="M120 0H98Q105 34 120 60Z" fill="${BERRY}" ${S} stroke-width="1.2"/><path d="M113 0Q110 24 120 44M106 0Q104 22 112 44" fill="none" stroke="#7f1229" stroke-width="1.2"/>
  <rect x="26" y="16" width="68" height="18" rx="9" fill="${IVORY}" ${S}/>
  <rect x="26" y="16" width="30" height="18" rx="9" fill="${ROSE}" ${S}/><path d="M56 16V34" stroke="${INK}" stroke-width="1.2"/>
  <g stroke="${INK}" stroke-width="2.6" stroke-linecap="round"><path d="M34 25H50" opacity=".9"/><path d="M62 25H70M74 25H88" opacity=".35"/></g>
  <circle cx="56" cy="8" r="3.6" fill="${GOLD2}" ${S} stroke-width="1.2"/><path d="M38 12Q46 2 52 7" fill="none" stroke="${GOLD2}" stroke-width="1.2" stroke-dasharray="1.6 2.4" stroke-linecap="round"/>
  ${heart(60, 50, 1.6, ROSE)}
  ${mic(36, 108, 24, GOLD)}${mic(84, 108, -24, ROSE)}
  <path d="M0 104H120V120H0Z" fill="#14233c"/><path d="M0 104H120" stroke="${GOLD}" stroke-width="2"/>
  ${note(16, 74, GOLD2)}${note(104, 78, ROSE)}${note(98, 52, '#fff')}
  ${spark(40, 48, 4, GOLD2)}${spark(82, 46, 3, '#fff')}${spark(14, 96, 3, '#fff')}${spark(108, 98, 3, GOLD2)}`;
  },

  starwalk: () => {
    const lamp = (x, y0, y1, r) => `<circle cx="${x}" cy="${y0 - r * .4}" r="${r * 2.2}" fill="${GOLD2}" opacity=".26"/><path d="M${x} ${y0}V${y1}" stroke="${INK}" stroke-width="${F(1 + r * .22)}" stroke-linecap="round"/>${star(x, y0 - r * .5, r, r * .46, GOLD2, 1)}`;
    return `${bg('#1f3a63')}
  <rect y="38" width="120" height="30" fill="#2b4b7a"/>
  <path d="M82 20a9 9 0 1 0 8 13a7 7 0 0 1 -8 -13Z" fill="${IVORY}" stroke="${INK}" stroke-width="1"/>
  ${star(18, 14, 2.4, 1, '#fff', 0)}${star(46, 24, 1.8, .8, '#fff', 0)}${star(64, 10, 2.2, 1, '#fff', 0)}${star(108, 18, 1.8, .8, '#fff', 0)}${star(30, 36, 1.6, .7, '#fff', 0)}
  <path d="M8 6L26 15" stroke="${GOLD2}" stroke-width="1.6" stroke-linecap="round" opacity=".9"/><path d="M8 6L18 10.5" stroke="#fff" stroke-width="1" stroke-linecap="round"/>
  <path d="M0 68Q20 58 40 66Q60 58 80 66Q100 58 120 68V120H0Z" fill="#dbe9f4" ${S} stroke-width="1.2"/>
  <g fill="#1f4a3c" stroke="${INK}" stroke-width="1"><path d="M8 66l6 -14 6 14Z"/><path d="M16 66l5 -11 5 11Z"/><path d="M96 66l6 -14 6 14Z"/><path d="M104 66l5 -11 5 11Z"/><path d="M70 66l4 -9 4 9Z"/></g>
  <path d="M54 66H66L102 120H18Z" fill="#f7e7c8" ${S} stroke-width="1.2"/>
  <path d="M60 70V74M60 80V86M60 94V102M60 110V118" stroke="#d9b974" stroke-width="2.4" stroke-linecap="round"/>
  ${lamp(18, 54, 110, 8)}${lamp(40, 64, 88, 5)}${lamp(102, 54, 110, 8)}${lamp(80, 64, 88, 5)}
  <g>
    <path d="M52 86q-1-11 5-12q6 1 4 12Z" fill="${BERRY}" ${S} stroke-width="1.2"/><circle cx="54.5" cy="70" r="4" fill="#f3d2b8" ${S} stroke-width="1.1"/><path d="M50.5 69Q54 62 59 68" fill="#2c1a14" stroke="${INK}" stroke-width="1"/><path d="M51.5 74L58 74" stroke="${GOLD2}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M63 88q-1-9 4-10q5 1 3.5 10Z" fill="${PINE}" ${S} stroke-width="1.2"/><circle cx="66" cy="74.6" r="3.5" fill="#f3d2b8" ${S} stroke-width="1.1"/><path d="M62.7 73.8Q66 67 70 73" fill="#2c1a14" stroke="${INK}" stroke-width="1"/><path d="M59 80Q61 83 64 81" fill="none" stroke="#f3d2b8" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M54 86V94M59 86V94M66 88V95M70 88V95" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
  </g>
  <g fill="#fff" opacity=".9"><circle cx="30" cy="48" r="1"/><circle cx="52" cy="52" r="1"/><circle cx="76" cy="46" r="1"/><circle cx="110" cy="44" r="1"/><circle cx="22" cy="86" r="1"/><circle cx="96" cy="90" r="1"/></g>`;
  },

  chinese: () => `${bg('#f9dfe6')}
  <circle cx="22" cy="104" r="30" fill="#fcebf0"/>
  <rect x="9" y="12" width="102" height="66" rx="4" fill="${PINE}"/>
  <rect x="9" y="12" width="102" height="66" rx="4" fill="none" stroke="${INK}" stroke-width="7.4"/><rect x="9" y="12" width="102" height="66" rx="4" fill="none" stroke="#c58a4b" stroke-width="4.6"/>
  <path d="M16 20L40 20M92 70L102 70" stroke="#fff" stroke-width="1" opacity=".18" stroke-linecap="round"/>
  <text x="33" y="58" text-anchor="middle" font-size="40" font-weight="700" fill="${IVORY}" ${FONT_ZH}>好</text>
  <text class="wkt-svgt" x="78" y="34" text-anchor="middle" font-size="12" font-style="italic" fill="${IVORY}" opacity=".95">hǎo</text>
  <path d="M60 42Q68 46 76 42T92 42" fill="none" stroke="${IVORY}" stroke-width="1.2" stroke-linecap="round" opacity=".75"/>
  <path transform="translate(96 25) scale(.9)" d="M0 4C-6 -1 -10 -5 -6 -9C-3 -11 0 -9 0 -6C0 -9 3 -11 6 -9C10 -5 6 -1 0 4Z" fill="none" stroke="${ROSE}" stroke-width="1.4"/>
  <rect x="12" y="80" width="96" height="5" rx="2" fill="#c58a4b" ${S} stroke-width="1.2"/><rect x="22" y="77" width="12" height="3.2" rx="1.4" fill="#fff"/><rect x="82" y="75" width="14" height="5" rx="1.4" fill="${ROSE}" ${S} stroke-width="1"/>
  <g transform="rotate(-14 86 58)"><circle cx="86" cy="58" r="19" fill="${BERRY}" opacity=".08"/><circle cx="86" cy="58" r="19" fill="none" stroke="${BERRY}" stroke-width="2.4"/><circle cx="86" cy="58" r="15" fill="none" stroke="${BERRY}" stroke-width="1"/>
    <text class="wkt-svgt" x="86" y="63" text-anchor="middle" font-size="14" font-weight="800" fill="${BERRY}">A+++</text>${star(86, 46.5, 3, 1.3, BERRY, 0)}${star(77, 48, 2, .9, BERRY, 0)}${star(95, 48, 2, .9, BERRY, 0)}</g>
  <rect y="94" width="120" height="26" fill="#e9bf91"/><path d="M0 94H120" stroke="${INK}" stroke-width="1.5"/><path d="M0 104H120" stroke="#cf9a68" stroke-width="1"/>
  <circle cx="34" cy="104" r="9.5" fill="#f58a1f" ${S}/><path d="M34 94.8Q36 89 42 90Q40 95 34 94.8Z" fill="${PINE}" ${S} stroke-width="1"/><path d="M28.5 101Q30 98.5 33 98.4" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
  <g transform="rotate(-8 80 108)"><rect x="56" y="104" width="46" height="7" rx="1" fill="#f5c542" ${S} stroke-width="1.3"/><path d="M102 104L110 107.5L102 111Z" fill="#f3d2b8" ${S} stroke-width="1.2"/><path d="M107 106.5L110 107.5L107 108.6Z" fill="${INK}"/><rect x="56" y="104" width="7" height="7" rx="1" fill="${ROSE}" ${S} stroke-width="1.2"/><path d="M68 104V111M74 104V111" stroke="${INK}" stroke-width=".8" opacity=".5"/></g>`,

  lantern: () => {
    const big = `<g transform="translate(60 0)"><path d="M0 0V16" stroke="${INK}" stroke-width="1.6"/>
      <rect x="-14" y="15" width="28" height="7" rx="2.4" fill="${GOLD}" ${S}/>
      <ellipse cx="0" cy="48" rx="28" ry="29" fill="${BERRY}" ${S} stroke-width="1.8"/>
      <ellipse cx="0" cy="48" rx="19" ry="29" fill="none" stroke="${GOLD2}" stroke-width="1.2"/><ellipse cx="0" cy="48" rx="9" ry="29" fill="none" stroke="${GOLD2}" stroke-width="1.2"/>
      <path d="M-28 48Q0 54 28 48" fill="none" stroke="${GOLD2}" stroke-width="1.1"/>
      <ellipse cx="-13" cy="36" rx="5" ry="11" fill="#fff" opacity=".25" transform="rotate(16 -13 36)"/>
      <rect x="-14" y="75" width="28" height="7" rx="2.4" fill="${GOLD}" ${S}/>
      <path d="M0 82V98" stroke="${GOLD2}" stroke-width="1.6"/><path d="M-6 98H6L8 109H-8Z" fill="${GOLD2}" ${S} stroke-width="1.2"/><path d="M-4 99L-5 108M0 99V109M4 99L5 108" stroke="${INK}" stroke-width=".7" opacity=".6"/></g>`;
    const small = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -12V0" stroke="${INK}" stroke-width="${F(1.4 / s)}"/><rect x="-9" y="0" width="18" height="5" rx="2" fill="${GOLD}" ${S} stroke-width="${F(1.4 / s)}"/><ellipse cx="0" cy="22" rx="17" ry="18" fill="${c}" ${S} stroke-width="${F(1.5 / s)}"/><ellipse cx="0" cy="22" rx="8" ry="18" fill="none" stroke="#fff" stroke-width="${F(1 / s)}" opacity=".7"/><rect x="-9" y="39" width="18" height="5" rx="2" fill="${GOLD}" ${S} stroke-width="${F(1.4 / s)}"/><path d="M0 44V54" stroke="${GOLD2}" stroke-width="${F(1.6 / s)}"/></g>`;
    return `${bg('#f5d8d0')}
  <circle cx="60" cy="48" r="52" fill="${GOLD2}" opacity=".35"/><circle cx="60" cy="48" r="38" fill="${GOLD2}" opacity=".3"/>
  <path d="M96 0V16" stroke="${INK}" stroke-width="1.2"/>${small(96, 18, .9, ROSE)}${small(20, 22, .66, '#e8788f')}
  ${big}
  <rect y="104" width="120" height="16" fill="#e8c5a8"/><path d="M0 104H120" stroke="${INK}" stroke-width="1.5"/>
  <path d="M6 110L28 106L44 112L22 117Z" fill="${BERRY}" ${S} stroke-width="1.2"/><path d="M17 108L33 114M28 106L22 117" stroke="#7f1229" stroke-width="1"/>
  <g transform="translate(68 112) rotate(-12)"><ellipse cx="-8" cy="3" rx="4" ry="3" fill="none" stroke="${GOLD}" stroke-width="2.2"/><ellipse cx="-8" cy="-4" rx="4" ry="3" fill="none" stroke="${GOLD}" stroke-width="2.2"/><path d="M-4 2L14 -4M-4 -3L14 -1" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-4 2L14 -4M-4 -3L14 -1" stroke="#dfe6ee" stroke-width="1.2" stroke-linecap="round"/></g>
  <g transform="translate(98 94) rotate(8)"><path d="M0 -4V-9" stroke="${INK}" stroke-width="1"/><path d="M-8 0H8V16H-8Z" fill="${IVORY}" ${S} stroke-width="1.2"/><circle cx="0" cy="3.4" r="1.2" fill="none" stroke="${INK}" stroke-width=".8"/><path d="M-5 8H5M-5 11.5H3" stroke="${BERRY}" stroke-width="1" stroke-linecap="round"/></g>
  ${spark(14, 70, 3, '#fff')}${spark(108, 56, 3.4, '#fff')}`;
  },

  picnic: () => {
    const bands = [72, 80, 88].map((y) => `<path d="M${F(60 - 46 + (y - 70) * 0)} ${y}H106" stroke="${BERRY}" stroke-width="4" opacity=".32"/>`).join('');
    let cols = '';
    for (let xb = 20; xb <= 104; xb += 14) { const xt = 60 + (xb - 60) * 0.76; cols += `<path d="M${F(xt)} 70L${xb} 92" stroke="${BERRY}" stroke-width="4" opacity=".28"/>`; }
    return `${bg('#cfe3f0')}
  <path d="M0 62Q30 54 60 60T120 58V120H0Z" fill="#b3d7a6" ${S} stroke-width="1.2"/>
  <path d="M0 8Q22 8 40 20T76 28" fill="none" stroke="#7a4b2d" stroke-width="3.6" stroke-linecap="round"/><path d="M30 17L36 5M56 26L62 36" stroke="#7a4b2d" stroke-width="2" stroke-linecap="round"/>
  ${flower(14, 14, 8, 10)}${flower(36, 14, 9, 30)}${flower(58, 26, 7.5, 5)}${flower(36, 6, 5, 20, '#fbe0e8')}${flower(70, 32, 6, 40, '#fbe0e8')}${flower(6, 28, 5, 0, '#fbe0e8')}
  ${petal(88, 14, 40, .9)}${petal(104, 30, -20, .8)}${petal(94, 48, 60, .7)}${petal(76, 54, 10, .8)}
  <path d="M26 70H94L106 92H14Z" fill="#fbe4e8" ${S} stroke-width="1.5"/>
  ${bands}${cols}
  <path d="M26 70H94L106 92H14Z" fill="none" ${S} stroke-width="1.5"/>
  <g transform="translate(22 66)"><path d="M3 10H27L24 24H6Z" fill="#d9a66a" ${S}/><path d="M6 14H25M7 18H24M10 10L9 24M16 10V24M22 10L23 24" stroke="#a8743c" stroke-width="1"/><path d="M3 10Q15 -6 27 10" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M3 10Q15 -6 27 10" fill="none" stroke="#d9a66a" stroke-width="1.8" stroke-linecap="round"/><rect x="2" y="8" width="26" height="4" rx="2" fill="#e8bd86" ${S} stroke-width="1.2"/></g>
  <g transform="rotate(-8 74 84)"><path d="M48 84H100" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M48 84H100" stroke="#e9c27a" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="66" cy="84" r="6" fill="#f6a7bc" ${S} stroke-width="1.2"/><circle cx="78" cy="84" r="6" fill="#fff" ${S} stroke-width="1.2"/><circle cx="90" cy="84" r="6" fill="#b9deb0" ${S} stroke-width="1.2"/><path d="M63 82Q65 80 67 80.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none"/></g>
  <g transform="translate(94 62)"><rect x="0" y="2" width="9" height="16" rx="3" fill="${PINE}" ${S} stroke-width="1.3"/><rect x="1" y="-1" width="7" height="4" rx="1.4" fill="${GOLD}" ${S} stroke-width="1"/><path d="M2.5 8H6.5" stroke="${IVORY}" stroke-width="1.4" stroke-linecap="round"/></g>
  ${petal(50, 95, 24, .9)}${petal(30, 99, -30, .8)}${petal(94, 99, 40, .8)}`;
  },

  wishswap: () => `${bg('#26426e')}
  <path d="M0 84Q30 72 60 82T120 76V120H0Z" fill="#1d4a3a" ${S} stroke-width="1.2"/><path d="M0 100Q40 90 80 100T120 96V120H0Z" fill="#163a2e"/>
  <g stroke-linecap="round" fill="none"><path d="M82 30L6 66" stroke="${GOLD2}" stroke-width="3" opacity=".55"/><path d="M82 27L16 52" stroke="${ROSE}" stroke-width="2.2"/><path d="M84 34L22 72" stroke="#fff" stroke-width="1.4" opacity=".8"/></g>
  ${star(88, 28, 14, 6, GOLD2, 1.5)}${star(88, 28, 5, 2.2, '#fff', 0)}
  ${spark(40, 24, 5, '#fff')}${spark(104, 54, 4, GOLD2)}${spark(14, 30, 3, '#fff')}${spark(60, 12, 3, GOLD2)}${star(110, 12, 2, .9, '#fff', 0)}
  <g transform="rotate(-9 38 78)"><rect x="18" y="62" width="40" height="30" rx="3" fill="${IVORY}" ${S}/><path d="M23 70Q27 66 31 70T39 70" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/><path d="M23 76H46M23 81H40" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" opacity=".5"/>${star(49, 83, 4.2, 1.8, GOLD2, 1)}</g>
  <g transform="rotate(8 82 78)"><rect x="62" y="62" width="40" height="30" rx="3" fill="${BLUSH}" ${S}/><path d="M67 70Q71 74 75 70T83 70" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/><path d="M67 76H90M67 81H84" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" opacity=".5"/>${heart(93, 83, .75, BERRY)}</g>
  <circle cx="60" cy="58" r="10" fill="${GOLD}" ${S}/><path d="M54 56H65M62 53L65 56L62 59M66 61H55M58 58L55 61L58 64" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M20 104l5 -12 5 12Z M92 106l4 -10 4 10Z" fill="#0f2c22"/>`,

  tangerine: () => {
    let peel = '', segs = '';
    for (let i = 0; i < 6; i++) peel += `<ellipse cx="0" cy="-12" rx="6.4" ry="9" transform="rotate(${i * 60 + 18})" fill="${TANG}" ${S} stroke-width="1.2"/>`;
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; segs += `<path d="M0 0L${F(7.4 * Math.sin(a))} ${F(-7.4 * Math.cos(a))}"/>`; }
    const card = (x, y, txt, rot) => `<g transform="rotate(${rot} ${x} ${y + 12})"><path d="M${x} ${y + 15}V${y + 42}" stroke="${INK}" stroke-width="1.6"/><rect x="${x - 11}" y="${y}" width="22" height="16" rx="2.4" fill="${IVORY}" ${S} stroke-width="1.3"/><text class="wkt-svgt" x="${x}" y="${y + 12.4}" text-anchor="middle" font-size="${txt.length > 2 ? 9 : 11}" font-weight="800" fill="${BERRY}">${txt}</text></g>`;
    const whole = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f58a1f" ${S}/><path d="M${x - r * .6} ${y - r * .35}Q${x - r * .3} ${y - r * .75} ${x + r * .1} ${y - r * .8}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><circle cx="${x - 3}" cy="${y + 3}" r=".8" fill="#c8600e"/><circle cx="${x + 4}" cy="${y + 1}" r=".8" fill="#c8600e"/><circle cx="${x + 1}" cy="${y + 6}" r=".8" fill="#c8600e"/><path d="M${x} ${y - r}Q${x + 2} ${y - r - 6} ${x + 8} ${y - r - 5}Q${x + 6} ${y - r} ${x} ${y - r}Z" fill="${PINE}" ${S} stroke-width="1.1"/>`;
    return `${bg('#fbd9b5')}
  <circle cx="60" cy="58" r="46" fill="#fde7cd"/>
  <rect y="94" width="120" height="26" fill="#efc59a"/><path d="M0 94H120" stroke="${INK}" stroke-width="1.5"/>
  ${card(28, 8, '9', -8)}${card(60, 2, '10+', 0)}${card(92, 8, '10', 8)}
  <ellipse cx="60" cy="100" rx="54" ry="10" fill="#fff6e8" ${S}/><ellipse cx="60" cy="98" rx="46" ry="6.4" fill="none" stroke="${GOLD}" stroke-width="1.2"/>
  ${whole(26, 84, 13)}${whole(94, 84, 13)}
  <g transform="translate(60 80)">${peel}<circle r="9" fill="#f9b24a" ${S} stroke-width="1.2"/><g stroke="#fff" stroke-width=".9" opacity=".8">${segs}</g></g>
  ${petal(14, 108, 30, .8)}${petal(106, 108, -30, .8)}${spark(10, 40, 3.4, '#fff')}${spark(112, 46, 3, '#fff')}`;
  },

  capybara: () => `${bg('#d6e8f3')}
  <circle cx="22" cy="14" r="2" fill="#fff"/><circle cx="48" cy="8" r="1.6" fill="#fff"/><circle cx="76" cy="16" r="2" fill="#fff"/><circle cx="102" cy="8" r="1.6" fill="#fff"/><circle cx="12" cy="40" r="1.6" fill="#fff"/><circle cx="108" cy="36" r="2" fill="#fff"/><circle cx="90" cy="30" r="1.4" fill="#fff"/>
  <g fill="#1f4a3c" stroke="${INK}" stroke-width="1.2"><path d="M96 56l8-26 8 26Z"/><path d="M92 56l5-16 5 16Z" opacity=".9"/></g><path d="M101 40l3-8 3 8M97 46l7-3" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/>
  <g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"><path d="M26 56q-6-6 0-12t0-12"/><path d="M96 66q-6-6 0-12" opacity=".7"/></g>
  <g transform="translate(14 8) scale(.52)"><path d="M20 0V9" stroke="${INK}" stroke-width="1.4"/><rect x="12" y="8" width="16" height="6" rx="2" fill="${GOLD}" stroke="${INK}" stroke-width="1.3"/><ellipse cx="20" cy="33" rx="16" ry="19" fill="${BERRY}" stroke="${INK}" stroke-width="1.5"/><ellipse cx="20" cy="33" rx="8" ry="19" fill="none" stroke="${GOLD2}" stroke-width="1"/><rect x="12" y="51" width="16" height="6" rx="2" fill="${GOLD}" stroke="${INK}" stroke-width="1.3"/></g>
  <g transform="translate(60 56) scale(1.12)">${capyHead(false)}${tangerine}</g>
  <path d="M6 70Q18 64 30 70T54 70T78 70T102 70T114 68V108Q114 114 108 114H12Q6 114 6 108Z" fill="#7fb6d8" ${S}/>
  <path d="M14 82q8-4 16 0t16 0M60 88q8-4 16 0t16 0M24 98q8-4 16 0t16 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
  <g fill="#cfc6b8" stroke="${INK}" stroke-width="1.2"><ellipse cx="10" cy="104" rx="8" ry="6"/><ellipse cx="16" cy="112" rx="9" ry="5"/><ellipse cx="110" cy="102" rx="8" ry="7"/><ellipse cx="104" cy="112" rx="9" ry="5"/></g>
  ${petal(36, 78, 20, .9)}${petal(84, 96, -30, .9)}${petal(24, 92, 70, .7)}
  <circle cx="94" cy="80" r="7" fill="#f58a1f" ${S} stroke-width="1.3"/><path d="M94 73Q96 68 101 69Q99 73 94 73Z" fill="${PINE}" ${S} stroke-width=".9"/>`,
};

/* ---------- the tickets ---------- */
const TICKETS = [
  { id: 'noodles', tone: '#bcd7ea',
    en: ['Two-Bowl Noodle Night', 'We cook noodles side by side, and each of us hides one surprise topping in the other’s bowl.'],
    zh: ['双碗面条之夜', '我们并排煮面，各自偷偷在对方碗里藏一样惊喜配料。'] },
  { id: 'piano', tone: '#f6c9d4',
    en: ['Teach Me a Phrase', 'You teach me one short piano phrase. I play it back with huge confidence and mostly correct notes.'],
    zh: ['教我弹一小句', '你教我一小句钢琴，我自信满满地弹回来，音大概都对。'] },
  { id: 'tennis', tone: '#cfe5d2',
    en: ['Mini Tennis, Giggle Rules', 'Tiny court, soft balls. Whoever makes the other laugh first scores the point.'],
    zh: ['迷你网球·笑场赛', '小场地，软软的球。谁先把对方逗笑，谁得一分。'] },
  { id: 'film', tone: '#f4e2ad',
    en: ['The 27-Second Movie', 'We film a weekend movie of exactly 27 seconds in 3 little shots. You direct, I act seriously.'],
    zh: ['27秒小电影', '我们拍一部刚好27秒的周末电影，只有3个小镜头。你导演，我认真出演。'] },
  { id: 'karaoke', tone: '#22385a',
    en: ['Private Karaoke for Two', 'One small room, two microphones, zero audience. I pick your duet, you pick mine.'],
    zh: ['两个人的包厢', '一间小包厢，两支麦克风，没有观众。我点你的对唱，你点我的。'] },
  { id: 'starwalk', tone: '#1f3a63',
    en: ['Star-Light Spotting Walk', 'A slow walk to spot star-shaped lights: lamps, signs, tiny bulbs. Most finds picks the snack.'],
    zh: ['找星星灯散步', '慢慢散步，找星星形状的灯：路灯、灯牌、小灯泡。找得最多的人选零食。'] },
  { id: 'chinese', tone: '#f9dfe6',
    en: ['One Phrase, Generous Grade', 'Teach me one Chinese phrase. I will say it back proudly, and you give me a very generous grade.'],
    zh: ['一句中文，宽松打分', '教我一句中文，我骄傲地说回来，你要给我一个非常慷慨的分数。'] },
  { id: 'lantern', tone: '#f5d8d0',
    en: ['Paper Lantern Workshop', 'We fold one small lantern each, write a one-line wish on a tag, then swap lanterns.'],
    zh: ['纸灯笼小作坊', '我们各折一盏小灯笼，各写一句心愿挂上去，最后交换带回家。'] },
  { id: 'picnic', tone: '#cfe3f0',
    en: ['Petal-Pink Picnic', 'A blanket, a warm flask, and only pink snacks. Indoors counts. Every bite gets a dramatic review.'],
    zh: ['粉色花瓣野餐', '一张毯子，一壶热饮，只许带粉色零食。室内也算数。每一口都要认真点评。'] },
  { id: 'wishswap', tone: '#26426e',
    en: ['Shooting-Star Wish Swap', 'We each write one tiny wish on a card and trade. Then we try to grant it before Sunday ends.'],
    zh: ['流星许愿交换', '各写一个小小的愿望，写在卡片上交换。周日结束之前，我们试着帮对方实现。'] },
  { id: 'tangerine', tone: '#fbd9b5',
    en: ['Tangerine Tasting Panel', 'Two serious judges taste tangerines and hold up scorecards. At least one must say 10+.'],
    zh: ['橘子品鉴会', '两位认真的评委品尝橘子，举牌打分。至少有一张牌要写“10+”。'] },
  { id: 'capybara', tone: '#d6e8f3',
    en: ['A Very Capybara Day', 'Blankets, warm tea, a tangerine on each head (optional), and an hour of gloriously doing nothing.'],
    zh: ['水豚式慢日子', '毯子，热茶，头顶一颗橘子（可选），再一起光荣地发呆一小时。'] },
];
const IDS = TICKETS.map((t) => t.id);
const BY_ID = Object.fromEntries(TICKETS.map((t, i) => [t.id, { ...t, n: i + 1 }]));

const TEXT = {
  en: {
    label: 'Weekend ticket machine', go: 'Pull for a weekend ticket', again: 'Pull another ticket', busy: 'Printing…',
    hint: 'Pull me!', lever: 'Pull the lever for a weekend ticket', empty: 'Your ticket slides out here',
    pin: 'Pin this ticket', unpin: 'Unpin this ticket', saved: 'Pinned tickets', closeSaved: 'Back to your ticket',
    savedHead: 'Pinned favorites', none: 'Nothing pinned yet. Tap the heart on a ticket you want to keep.',
    kick: 'An idea, not a booking', admit: 'ADMIT TWO', ticket: 'Ticket', pinned: 'pinned', unpinned: 'unpinned', open: 'Open ticket',
  },
  zh: {
    label: '周末票出票机', go: '拉一张周末票', again: '再拉一张', busy: '出票中…',
    hint: '拉我！', lever: '拉动拉杆，领一张周末票', empty: '票会从这里滑出来',
    pin: '收藏这张票', unpin: '取消收藏', saved: '已收藏的票', closeSaved: '回到当前的票',
    savedHead: '收藏的小票', none: '还没有收藏。看到想留下的票，就点一下爱心。',
    kick: '只是提议，不是预订', admit: '双人入场', ticket: '票', pinned: '已收藏', unpinned: '已取消收藏', open: '打开这张票',
  },
};

const ICON = {
  lever: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 20V12" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="7" cy="9" r="4.4" fill="currentColor"/><path d="M13 7H20M13 12H20M13 17H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="wkt-heart" d="M12 20.4C5.6 15.6 3 12.2 3 8.9C3 6.3 5 4.5 7.3 4.5C9.3 4.5 11 5.7 12 7.5C13 5.7 14.7 4.5 16.7 4.5C19 4.5 21 6.3 21 8.9C21 12.2 18.4 15.6 12 20.4Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  box: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.5 8.5H20.5V10.6A2 2 0 0 0 20.5 14.4V16.5H3.5V14.4A2 2 0 0 0 3.5 10.6Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14.5 8.5V16.5" stroke="currentColor" stroke-width="1.8" stroke-dasharray="1.6 2.2"/></svg>`,
};

let UID = 0;

export function mountDates(root, opts = {}) {
  const { zh = false, sound } = opts || {};
  const doc = root.ownerDocument;
  const win = doc.defaultView || globalThis;
  let mql = null;
  try { mql = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { mql = null; }
  const reduced = !!(opts && opts.reduced) || !!(mql && mql.matches);
  const L = zh ? TEXT.zh : TEXT.en;
  const uid = 'wkt' + ++UID + '-';
  const ac = new AbortController();
  const timers = new Set();
  const anims = new Set();
  let dead = false;

  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms);
    timers.add(id);
  };
  const snd = (kind) => { try { if (typeof sound === 'function') sound(kind); } catch (e) { /* sound is optional */ } };

  /* ----- storage (safe when unavailable) ----- */
  const KEY = 'wkt-dates-v1';
  let ls = null, mem = null;
  try { ls = win.localStorage; ls.getItem(KEY); } catch (e) { ls = null; }
  const load = () => { try { if (ls) { const r = ls.getItem(KEY); return r ? JSON.parse(r) : null; } } catch (e) { /* ignore */ } return mem; };
  const persist = () => {
    mem = { deck: st.deck, pos: st.pos, pins: st.pins, last: st.last };
    try { if (ls) ls.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* ignore */ }
  };
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const st = { deck: [], pos: 0, pins: [], last: null };
  (function restore() {
    const d = load();
    if (!d || typeof d !== 'object') return;
    if (Array.isArray(d.deck) && d.deck.length === IDS.length && IDS.every((i) => d.deck.includes(i))) {
      st.deck = d.deck.slice();
      st.pos = Number.isInteger(d.pos) && d.pos >= 0 && d.pos <= IDS.length ? d.pos : 0;
    }
    if (Array.isArray(d.pins)) st.pins = d.pins.filter((p, i, a) => IDS.includes(p) && a.indexOf(p) === i);
    if (IDS.includes(d.last)) st.last = d.last;
  })();
  function nextId() {
    if (!st.deck.length || st.pos >= st.deck.length) {
      st.deck = shuffle(IDS);
      if (st.deck[0] === st.last && st.deck.length > 1) {
        const j = 1 + Math.floor(Math.random() * (st.deck.length - 1));
        [st.deck[0], st.deck[j]] = [st.deck[j], st.deck[0]];
      }
      st.pos = 0;
    }
    const id = st.deck[st.pos++];
    st.last = id;
    persist();
    return id;
  }

  /* ----- DOM ----- */
  const host = doc.createElement('div');
  host.className = 'wkt-root wkt-new' + (reduced ? ' wkt-still' : '');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', L.label);
  host.setAttribute('lang', zh ? 'zh-Hans' : 'en');
  host.dataset.view = 'empty';
  host.dataset.size = 'm';

  const caps = [[-11, 16, 10], [0, 16, -20], [11, 16, 30], [-16.5, 6, 50], [-5.5, 6, -10], [5.5, 6, 70], [16.5, 6, -40], [-11, -4, 20], [0, -4, -60], [11, -4, 5], [-5.5, -13, 35], [5.5, -13, -25]];
  const capCol = ['#f7b6c8', '#bfe3cf', '#cdbff0', '#f8e3a1', '#bcd9ef', '#f9c8a8'];
  const capSvg = caps.map(([x, y, r], i) => `<g transform="translate(${150 + x} ${116 + y}) rotate(${r})"><g class="wkt-cap" style="--wkt-i:${i}"><circle r="5.8" fill="${capCol[i % 6]}" stroke="${INK}" stroke-width=".9"/><path d="M-5.8 0A5.8 5.8 0 0 0 5.8 0Z" fill="#fff7ee"/><path d="M-5.8 0H5.8" stroke="${INK}" stroke-width=".7"/><circle cx="-2" cy="-2.7" r="1.1" fill="#fff" opacity=".85"/></g></g>`).join('');
  let ridges = '';
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; ridges += `<path d="M${F(100 + 7.2 * Math.cos(a))} ${F(181 + 7.2 * Math.sin(a))}L${F(100 + 10 * Math.cos(a))} ${F(181 + 10 * Math.sin(a))}"/>`; }
  let rivets = '';
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; rivets += `<circle cx="${F(150 + 27 * Math.cos(a))}" cy="${F(116 + 27 * Math.sin(a))}" r="1.15"/>`; }
  let bites = '';
  for (let x = 174; x > 126; x -= 6) bites += `a3 3 0 0 0 -6 0`;
  const lid = `${uid}`;

  const machine = `<svg class="wkt-msvg" viewBox="0 0 300 214" aria-hidden="true" focusable="false">
<defs>
  <linearGradient id="${lid}r" x1="0" x2="1"><stop offset="0" stop-color="#d63a55"/><stop offset=".5" stop-color="#b3243f"/><stop offset="1" stop-color="#8f1b33"/></linearGradient>
  <linearGradient id="${lid}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbc9d6"/><stop offset="1" stop-color="#ee8ea8"/></linearGradient>
  <linearGradient id="${lid}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e29a"/><stop offset=".5" stop-color="#d4a640"/><stop offset="1" stop-color="#a97c1f"/></linearGradient>
  <radialGradient id="${lid}v" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#34507f"/><stop offset="1" stop-color="#14233c"/></radialGradient>
  <clipPath id="${lid}c"><rect x="100" y="181" width="100" height="40"/></clipPath>
</defs>
<ellipse cx="150" cy="204" rx="94" ry="7" fill="${INK}" opacity=".2"/>
<g class="wkt-mbody">
  <g class="wkt-capy" transform="translate(150 44)">
    <g class="wkt-head">${capyHead(true)}${tangerine}</g>
  </g>
  <text class="wkt-svgt wkt-zz" x="112" y="38" font-size="10" font-weight="800" fill="${INK}" opacity=".55">z</text>
  <text class="wkt-svgt wkt-zz wkt-zz2" x="104" y="28" font-size="7.5" font-weight="800" fill="${INK}" opacity=".45">z</text>
  <path d="M92 196H112V203H92ZM188 196H208V203H188Z" fill="${INK}"/>
  <rect x="84" y="76" width="132" height="122" rx="12" fill="url(#${lid}r)" ${S} stroke-width="2"/>
  <rect x="88" y="92" width="3" height="98" rx="1.5" fill="#ff9fb2" opacity=".35"/>
  <path d="M78 82Q78 61 98 61H202Q222 61 222 82Z" fill="url(#${lid}r)" ${S} stroke-width="2"/>
  <path d="M79 74H221V79H79Z" fill="url(#${lid}g)" stroke="${INK}" stroke-width="1.2"/>
  <path d="M94 67Q98 65 108 65H134" fill="none" stroke="#ff9fb2" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>
  <rect x="92" y="86" width="116" height="60" rx="8" fill="url(#${lid}p)" ${S} stroke-width="1.7"/>
  <g fill="url(#${lid}g)" stroke="${INK}" stroke-width=".8"><circle cx="99" cy="93" r="2.4"/><circle cx="201" cy="93" r="2.4"/><circle cx="99" cy="139" r="2.4"/><circle cx="201" cy="139" r="2.4"/></g>
  <circle cx="150" cy="116" r="28.5" fill="url(#${lid}g)" ${S} stroke-width="1.8"/>
  <circle cx="150" cy="116" r="25.4" fill="url(#${lid}v)" ${S} stroke-width="1.4"/>
  <g fill="${IVORY}" stroke="${INK}" stroke-width=".4">${rivets}</g>
  <g class="wkt-caps">${capSvg}</g>
  <path d="M133 100Q139 91 150 90" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <path d="M166 134Q161 138 154 139" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".3"/>
  <rect x="100" y="152" width="100" height="16" rx="5" fill="#7f1229" stroke="url(#${lid}g)" stroke-width="1.8"/>
  <path d="M100 152H200" stroke="${INK}" stroke-width=".6" opacity=".4"/>
  <text class="wkt-svgt" x="150" y="164.4" text-anchor="middle" font-size="12.5" font-weight="800" fill="${GOLD2}" letter-spacing="1.6">2027</text>
  ${spark(116, 160, 4, GOLD2)}${spark(184, 160, 4, GOLD2)}
  <rect x="112" y="173" width="76" height="16" rx="5" fill="url(#${lid}g)" ${S}/>
  <rect x="118" y="178" width="64" height="6" rx="3" fill="#0e1a2e"/>
  <g class="wkt-knob"><circle cx="100" cy="181" r="10.5" fill="url(#${lid}g)" ${S}/><g stroke="${INK}" stroke-width="1.1" stroke-linecap="round">${ridges}</g><circle cx="100" cy="181" r="5.6" fill="#f7e29a" stroke="${INK}" stroke-width="1.1"/><path d="M100 181V175.2" stroke="${BERRY}" stroke-width="2.2" stroke-linecap="round"/></g>
  <circle cx="200" cy="181" r="10" fill="#0e1a2e" stroke="url(#${lid}g)" stroke-width="2.4"/>
  <g class="wkt-gear"><path d="${gearPath(200, 181, 7.6, 5.4, 9)}" fill="url(#${lid}g)" stroke="${INK}" stroke-width=".6"/><circle cx="200" cy="181" r="2" fill="#0e1a2e"/></g>
  <g clip-path="url(#${lid}c)"><g class="wkt-strip">
    <path d="M126 146H174V182${bites}H126Z" fill="#fff6e6" ${S} stroke-width="1.2"/>
    <rect x="126" y="146" width="48" height="8" fill="${ROSE}" stroke="${INK}" stroke-width="1"/>
    ${star(150, 166, 6, 2.7, GOLD, 1)}
    <path d="M130 174H170" stroke="${INK}" stroke-width="1" stroke-dasharray="2 2.6" opacity=".55"/>
  </g></g>
  <ellipse cx="128" cy="61.5" rx="8.5" ry="5.2" fill="#a15a2c" ${S}/><path d="M124 59.4v3.8M128 58.8v4.6M132 59.4v3.8" stroke="#6a3517" stroke-width="1" stroke-linecap="round"/>
  <ellipse cx="172" cy="61.5" rx="8.5" ry="5.2" fill="#a15a2c" ${S}/><path d="M168 59.4v3.8M172 58.8v4.6M176 59.4v3.8" stroke="#6a3517" stroke-width="1" stroke-linecap="round"/>
</g>
<g class="wkt-lever">
  <path d="M218 116L246 74" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M218 116L246 74" stroke="#e8c468" stroke-width="5" stroke-linecap="round"/>
  <circle cx="246" cy="74" r="10.5" fill="${BERRY}" ${S} stroke-width="1.8"/><circle cx="242.8" cy="70.6" r="3.2" fill="#fff" opacity=".55"/>
</g>
<circle cx="218" cy="116" r="8.5" fill="url(#${lid}g)" ${S}/><circle cx="218" cy="116" r="2.6" fill="${INK}"/>
</svg>`;

  const lamps = `<div class="wkt-lamp wkt-lamp-a">${lantern()}</div><div class="wkt-lamp wkt-lamp-b">${lantern()}</div>`;
  const falls = [[8, 0, 9, 1], [24, 2.6, 11, .8], [38, 5, 8.5, 1.1], [62, 1.4, 12, .9], [78, 4, 10, 1], [92, 6.2, 9.5, .85]].map(([x, d, t, s]) => `<i class="wkt-fall" style="--x:${x}%;--d:${d}s;--t:${t}s;--s:${s}"></i>`).join('');
  const sparks = [[16, 56], [26, 22], [70, 14], [88, 48], [8, 30]].map(([x, y], i) => `<svg class="wkt-tw" style="left:${x}%;top:${y}%;--d:${i * .7}s" viewBox="-6 -6 12 12" aria-hidden="true">${spark(0, 0, 5, '#fff')}</svg>`).join('');

  host.innerHTML = `
  <div class="wkt-stage">
    <div class="wkt-deco" aria-hidden="true">${sparks}<i class="wkt-shoot"></i>${lamps}${falls}</div>
    <div class="wkt-machine">
      ${machine}
      <div class="wkt-hint" aria-hidden="true"><span>${L.hint}</span></div>
      <button type="button" class="wkt-lever-btn" aria-label="${L.lever}"><i class="wkt-ring"></i></button>
    </div>
  </div>
  <div class="wkt-controls">
    <button type="button" class="wkt-go"><span class="wkt-go-ico">${ICON.lever}</span><span class="wkt-go-txt">${L.go}</span></button>
    <button type="button" class="wkt-pin" aria-pressed="false" aria-label="${L.pin}" title="${L.pin}" disabled>${ICON.heart}</button>
    <button type="button" class="wkt-box" aria-expanded="false" aria-label="${L.saved}" title="${L.saved}">${ICON.box}<b class="wkt-count" aria-hidden="true">0</b></button>
  </div>
  <div class="wkt-tray" data-state="empty">
    <div class="wkt-empty"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20V5M6 10l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${L.empty}</span></div>
  </div>
  <p class="wkt-sr" role="status" aria-live="polite"></p>
  <div class="wkt-fx" aria-hidden="true"></div>`;

  root.textContent = '';
  root.appendChild(host);

  const $ = (s) => host.querySelector(s);
  const stage = $('.wkt-stage'), tray = $('.wkt-tray'), goBtn = $('.wkt-go'), goTxt = $('.wkt-go-txt');
  const pinBtn = $('.wkt-pin'), boxBtn = $('.wkt-box'), countEl = $('.wkt-count'), leverBtn = $('.wkt-lever-btn');
  const live = $('.wkt-sr'), fx = $('.wkt-fx');

  let current = null, view = 'empty', busy = false, drawn = false;

  const tx = (t) => (zh ? t.zh : t.en);
  function artSvg(id) { return `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">${ILL[id]()}</svg>`; }
  function ticketEl(id) {
    const t = BY_ID[id], [title, body] = tx(t);
    const el = doc.createElement('div');
    el.className = 'wkt-tk-wrap' + (st.pins.includes(id) ? ' wkt-pinned' : '');
    el.dataset.wktId = id;
    el.innerHTML = `<article class="wkt-tk" style="--wkt-tone:${t.tone}" aria-label="${title}">
      <div class="wkt-tk-stub"><div class="wkt-tk-art">${artSvg(id)}</div>
        <p class="wkt-tk-no"><span>${L.admit}</span><b>Nº ${String(t.n).padStart(2, '0')} · 2027</b></p></div>
      <div class="wkt-tk-main"><p class="wkt-tk-kick">${L.kick}</p><h3 class="wkt-tk-title">${title}</h3><p class="wkt-tk-body">${body}</p></div>
      <span class="wkt-tk-flag" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 20.4C5.6 15.6 3 12.2 3 8.9C3 6.3 5 4.5 7.3 4.5C9.3 4.5 11 5.7 12 7.5C13 5.7 14.7 4.5 16.7 4.5C19 4.5 21 6.3 21 8.9C21 12.2 18.4 15.6 12 20.4Z" fill="currentColor"/></svg></span>
    </article>`;
    return el;
  }

  function sync() {
    const pinned = !!current && st.pins.includes(current);
    pinBtn.disabled = !current || view === 'saved';
    pinBtn.setAttribute('aria-pressed', String(pinned));
    pinBtn.setAttribute('aria-label', pinned ? L.unpin : L.pin);
    pinBtn.title = pinned ? L.unpin : L.pin;
    pinBtn.classList.toggle('wkt-on', pinned);
    countEl.textContent = String(st.pins.length);
    countEl.classList.toggle('wkt-show', st.pins.length > 0);
    boxBtn.setAttribute('aria-expanded', String(view === 'saved'));
    boxBtn.setAttribute('aria-label', (view === 'saved' ? L.closeSaved : L.saved) + (st.pins.length ? ` (${st.pins.length})` : ''));
    boxBtn.title = view === 'saved' ? L.closeSaved : L.saved;
    boxBtn.classList.toggle('wkt-on', view === 'saved');
    goTxt.textContent = busy ? L.busy : drawn || current ? L.again : L.go;
    goBtn.setAttribute('aria-disabled', String(busy));
    host.classList.toggle('wkt-busy', busy);
    host.dataset.view = view;
  }
  const say = (m) => { live.textContent = ''; later(() => { live.textContent = m; }, 40); };

  function showTicket(id, animate) {
    current = id; view = 'ticket';
    tray.textContent = '';
    const el = ticketEl(id);
    if (animate && !reduced) el.classList.add('wkt-drop', 'wkt-fresh');
    tray.appendChild(el);
    tray.dataset.state = 'ticket';
    sync();
    return el;
  }
  function showSaved() {
    view = 'saved';
    tray.textContent = '';
    const wrap = doc.createElement('div');
    wrap.className = 'wkt-saved';
    if (!st.pins.length) {
      wrap.innerHTML = `<p class="wkt-none">${L.none}</p>`;
    } else {
      wrap.innerHTML = `<p class="wkt-saved-h">${L.savedHead} · ${st.pins.length}</p><div class="wkt-grid">${st.pins.map((id) => {
        const t = BY_ID[id];
        return `<button type="button" class="wkt-chip" data-wkt-id="${id}" aria-label="${L.open}: ${tx(t)[0]}" title="${tx(t)[0]}">${artSvg(id)}<span class="wkt-chip-n">${String(t.n).padStart(2, '0')}</span></button>`;
      }).join('')}</div>`;
    }
    tray.appendChild(wrap);
    tray.dataset.state = 'saved';
    sync();
  }
  function showBack() {
    if (current) showTicket(current, false);
    else { view = 'empty'; tray.textContent = ''; tray.dataset.state = 'empty'; tray.innerHTML = `<div class="wkt-empty"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20V5M6 10l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${L.empty}</span></div>`; sync(); }
  }

  /* ----- particles: light pink blossoms + gold flecks ----- */
  function burst() {
    if (reduced || !fx.animate) return;
    const fr = fx.getBoundingClientRect(), tr = tray.getBoundingClientRect();
    const cx = tr.left - fr.left + tr.width / 2, cy = tr.top - fr.top + 52;
    const cols = ['#f8c9d6', '#fbd9e2', '#f2a5b8', '#fde8ee'];
    for (let i = 0; i < 26; i++) {
      const el = doc.createElement('i');
      const isPetal = i % 3 !== 0;
      el.className = 'wkt-p ' + (isPetal ? 'wkt-p-petal' : 'wkt-p-fleck');
      if (isPetal) el.style.background = cols[i % cols.length];
      fx.appendChild(el);
      const ang = (-Math.PI * (0.08 + Math.random() * 0.84)), sp = 50 + Math.random() * 120;
      const dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp * 0.9;
      const rot = (Math.random() - 0.5) * 540;
      const a = el.animate([
        { transform: `translate(${cx}px,${cy}px) rotate(0deg) scale(.4)`, opacity: 0 },
        { transform: `translate(${cx + dx * 0.55}px,${cy + dy}px) rotate(${rot * 0.5}deg) scale(1)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${cx + dx + (Math.random() - 0.5) * 30}px,${cy + dy + 90 + Math.random() * 90}px) rotate(${rot}deg) scale(.8)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.35,1)', fill: 'forwards' });
      anims.add(a);
      a.onfinish = () => { anims.delete(a); el.remove(); };
    }
  }

  /* ----- the dispense ----- */
  function draw() {
    if (busy) return;
    busy = true;
    host.classList.remove('wkt-new');
    drawn = true;
    const id = nextId();
    snd('tap');
    if (view === 'saved') showBack();
    if (reduced) {
      showTicket(id, false);
      busy = false; sync();
      snd('good');
      say(`${L.ticket} ${BY_ID[id].n}: ${tx(BY_ID[id])[0]}`);
      return;
    }
    sync();
    stage.classList.add('wkt-pulling');
    later(() => snd('tap'), 560);
    later(() => {
      tray.dataset.state = 'ticket';
      showTicket(id, true);
      busy = true; sync();
      burst();
      snd('good');
    }, 1250);
    later(() => stage.classList.remove('wkt-pulling'), 1700);
    later(() => {
      busy = false; sync();
      say(`${L.ticket} ${BY_ID[id].n}: ${tx(BY_ID[id])[0]}`);
    }, 1900);
  }

  function togglePin() {
    if (!current || view === 'saved') return;
    const i = st.pins.indexOf(current);
    if (i >= 0) st.pins.splice(i, 1); else st.pins.push(current);
    persist();
    const on = i < 0;
    snd(on ? 'good' : 'tap');
    const wrap = tray.querySelector('.wkt-tk-wrap');
    if (wrap) wrap.classList.toggle('wkt-pinned', on);
    sync();
    pinBtn.classList.remove('wkt-pop'); void pinBtn.offsetWidth;
    if (on && !reduced) pinBtn.classList.add('wkt-pop');
    say(`${tx(BY_ID[current])[0]}: ${on ? L.pinned : L.unpinned}`);
  }

  /* ----- events ----- */
  const sig = { signal: ac.signal };
  goBtn.addEventListener('click', draw, sig);
  leverBtn.addEventListener('click', draw, sig);
  pinBtn.addEventListener('click', togglePin, sig);
  boxBtn.addEventListener('click', () => {
    snd('tap');
    if (view === 'saved') showBack(); else showSaved();
  }, sig);
  tray.addEventListener('click', (e) => {
    const chip = e.target.closest && e.target.closest('.wkt-chip');
    if (!chip) return;
    snd('tap');
    showTicket(chip.dataset.wktId, false);
    if (e.detail === 0) pinBtn.focus({ preventScroll: true });
    say(tx(BY_ID[chip.dataset.wktId])[0]);
  }, sig);

  /* size class via ResizeObserver (cleaned up) */
  let ro = null;
  const measure = () => {
    const w = host.clientWidth;
    host.dataset.size = w && w < 322 ? 's' : w >= 400 ? 'l' : 'm';
  };
  measure();
  if (win.ResizeObserver) { ro = new win.ResizeObserver(measure); ro.observe(host); }

  sync();

  return function cleanup() {
    if (dead) return;
    dead = true;
    ac.abort();
    timers.forEach(clearTimeout); timers.clear();
    anims.forEach((a) => { try { a.cancel(); } catch (e) { /* ignore */ } }); anims.clear();
    if (ro) ro.disconnect();
    if (host.parentNode) host.parentNode.removeChild(host);
  };
}
