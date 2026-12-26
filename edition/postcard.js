const W = 1200;
const H = 800;

const PALETTE = {
  ivory: '#f6edda',
  ivoryDeep: '#e8d9b8',
  paperLight: '#fff8ea',
  berry: '#b83649',
  berryDark: '#852437',
  dustyRose: '#e290a2',
  pineDark: '#164540',
  pineMid: '#215d54',
  pineLight: '#317669',
  goldBright: '#fff1b8',
  gold: '#e8c468',
  goldDeep: '#c2963e',
  snowBright: '#f1f8fa',
  snowMid: '#d5e9ee',
  snowShadow: '#a6c8d6',
  leaf: '#4d8a50',
  leafLight: '#73b06d',
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}

function drawTrackedText(ctx, text, cx, y, tracking = 0) {
  const chars = [...text];
  const widths = chars.map(ch => ctx.measureText(ch).width);
  const advances = chars.map((ch, i) => {
    if (i === chars.length - 1) return widths[i];
    if (ch === '，' || ch === '。') return widths[i] * 0.78;
    return widths[i] + tracking;
  });
  const total = advances.reduce((sum, w) => sum + w, 0);
  let cursor = cx - total / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], cursor, y);
    cursor += advances[i];
  }
  ctx.textAlign = prevAlign;
  return total;
}

function drawFourPointStar(ctx, x, y, outerR, innerR, color, glow = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, glow);
    g.addColorStop(0, 'rgba(255, 238, 174, 0.56)');
    g.addColorStop(0.5, 'rgba(232, 196, 104, 0.16)');
    g.addColorStop(1, 'rgba(232, 196, 104, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, glow, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFivePointStar(ctx, x, y, outerR, innerR, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPaperFrame(ctx, rng) {
  // Warm cotton paper base
  const paperGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 160, W * 0.5, H * 0.5, 760);
  paperGrad.addColorStop(0, '#fbf4e5');
  paperGrad.addColorStop(0.68, '#f3e7ce');
  paperGrad.addColorStop(1, '#e6d4b2');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle cotton paper tooth & warm fibers on outer frame
  ctx.save();
  for (let i = 0; i < 1500; i += 1) {
    const x = rng() * W;
    const y = rng() * H;
    if (x > 46 && x < W - 46 && y > 46 && y < H - 46) continue;
    const warm = rng() > 0.45;
    ctx.fillStyle = warm ? 'rgba(162, 130, 84, 0.095)' : 'rgba(255, 252, 244, 0.28)';
    ctx.fillRect(x, y, rng() * 2 + 0.8, rng() * 2 + 0.8);
  }
  ctx.restore();

  // Restrained vintage collector's airmail border band
  const inset = 14;
  const band = 6;
  ctx.save();
  ctx.beginPath();
  ctx.rect(inset, inset, W - inset * 2, H - inset * 2);
  ctx.rect(inset + band, inset + band, W - (inset + band) * 2, H - (inset + band) * 2);
  ctx.clip('evenodd');

  const step = 34;
  const stripeW = 14;
  let stripeIndex = 0;
  for (let x = -H; x < W + H; x += step) {
    ctx.fillStyle = stripeIndex % 2 === 0 ? 'rgba(182, 52, 71, 0.88)' : 'rgba(24, 56, 84, 0.88)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW - H * 0.55, H);
    ctx.lineTo(x - H * 0.55, H);
    ctx.closePath();
    ctx.fill();
    stripeIndex += 1;
  }
  ctx.restore();

  // Fine antique gold inner rule around paper mat
  ctx.save();
  ctx.strokeStyle = 'rgba(194, 152, 70, 0.68)';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(27, 27, W - 54, H - 54);
  ctx.restore();

  // Delicate corner diamonds in the paper mat
  const corners = [
    [27, 27],
    [W - 27, 27],
    [27, H - 27],
    [W - 27, H - 27],
  ];
  for (const [cx, cy] of corners) {
    drawFourPointStar(ctx, cx, cy, 5.5, 2.2, '#c59c48', 0);
  }
}

function drawAuroraVeil(ctx, plate) {
  const { x, y, w } = plate;
  ctx.save();
  // Painterly feathered northern lights using soft overlapping radial curtains (zero hard banding!)
  const ribbons = [
    { cx: 340, cy: 195, rx: 320, ry: 78, rot: -0.14, inner: 'rgba(98, 198, 182, 0.14)', outer: 'rgba(98, 198, 182, 0)' },
    { cx: 610, cy: 235, rx: 360, ry: 88, rot: 0.08, inner: 'rgba(110, 194, 186, 0.12)', outer: 'rgba(110, 194, 186, 0)' },
    { cx: 830, cy: 185, rx: 280, ry: 74, rot: -0.18, inner: 'rgba(226, 156, 180, 0.095)', outer: 'rgba(226, 156, 180, 0)' },
    { cx: 480, cy: 168, rx: 240, ry: 55, rot: -0.06, inner: 'rgba(246, 218, 146, 0.065)', outer: 'rgba(246, 218, 146, 0)' },
  ];
  for (const r of ribbons) {
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.rot);
    ctx.scale(1, r.ry / r.rx);
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, r.rx);
    g.addColorStop(0, r.inner);
    g.addColorStop(0.55, r.inner.replace(/0\.\d+\)/, m => `${(parseFloat(m) * 0.42).toFixed(3)})`));
    g.addColorStop(1, r.outer);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Subtle gossamer sweep across top sky
  const veil = ctx.createLinearGradient(x, y + 60, x + w, y + 250);
  veil.addColorStop(0, 'rgba(90, 182, 174, 0)');
  veil.addColorStop(0.32, 'rgba(102, 194, 180, 0.055)');
  veil.addColorStop(0.65, 'rgba(222, 154, 176, 0.045)');
  veil.addColorStop(1, 'rgba(90, 182, 174, 0)');
  ctx.fillStyle = veil;
  ctx.fillRect(x, y + 40, w, 260);
  ctx.restore();
}

function drawNightSky(ctx, plate, rng) {
  const { x, y, w, h } = plate;

  // Deep starry twilight navy to rich Nordic teal gradient
  const sky = ctx.createLinearGradient(x, y, x + w * 0.25, y + h);
  sky.addColorStop(0, '#0a1831');
  sky.addColorStop(0.28, '#112a48');
  sky.addColorStop(0.56, '#1a4256');
  sky.addColorStop(0.75, '#245966');
  sky.addColorStop(0.87, '#132f48');
  sky.addColorStop(1, '#0b1b34');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Soft atmospheric horizon glow behind the miniature island
  const centerGlow = ctx.createRadialGradient(W * 0.5, 470, 30, W * 0.5, 470, 445);
  centerGlow.addColorStop(0, 'rgba(96, 174, 180, 0.30)');
  centerGlow.addColorStop(0.45, 'rgba(54, 120, 134, 0.14)');
  centerGlow.addColorStop(1, 'rgba(12, 28, 54, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(x, y, w, h);

  drawAuroraVeil(ctx, plate);

  // Distant snowy mountain ridge silhouettes low in background
  ctx.save();
  ctx.fillStyle = 'rgba(12, 34, 54, 0.44)';
  ctx.beginPath();
  ctx.moveTo(x, 600);
  ctx.quadraticCurveTo(210, 488, 390, 542);
  ctx.quadraticCurveTo(580, 468, 775, 536);
  ctx.quadraticCurveTo(975, 482, x + w, 575);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Deep velvet twilight footer fade for supreme copy contrast
  const footerShade = ctx.createLinearGradient(0, 610, 0, y + h);
  footerShade.addColorStop(0, 'rgba(9, 20, 40, 0)');
  footerShade.addColorStop(0.32, 'rgba(9, 20, 40, 0.62)');
  footerShade.addColorStop(1, 'rgba(7, 16, 33, 0.92)');
  ctx.fillStyle = footerShade;
  ctx.fillRect(x, 600, w, y + h - 600);
  ctx.restore();

  // Crescent moon (upper-left, balancing the upper-right stamp & postmark)
  drawCrescentMoon(ctx, 158, 152, 34);

  // Starfield: delicate pinprick stars + warm golden sparkles
  for (let i = 0; i < 128; i += 1) {
    const sx = x + 18 + rng() * (w - 36);
    const sy = y + 18 + rng() * 440;
    // Keep clear of crescent moon halo, top ornament corridor, and right stamp/postmark zone
    if (Math.hypot(sx - 158, sy - 152) < 58) continue;
    if (sx > 925 && sy < 268) continue;
    if (sx > 280 && sx < 920 && sy > 70 && sy < 112) continue;
    if (sx > 275 && sx < 915 && sy > 112 && sy < 245 && rng() > 0.28) continue;

    const r = 0.7 + rng() * 1.7;
    const isGold = rng() > 0.6;
    const alpha = 0.35 + rng() * 0.58;
    ctx.fillStyle = isGold
      ? `rgba(246, 217, 134, ${alpha.toFixed(2)})`
      : `rgba(252, 248, 236, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Curated hero 4-point golden stars in the northern sky
  const heroStars = [
    [108, 242, 8.5, 2.2, 22],
    [240, 120, 7, 1.8, 18],
    [252, 290, 10, 2.6, 26],
    [352, 266, 6.5, 1.7, 15],
    [822, 268, 7.5, 2, 18],
    [906, 304, 10.5, 2.7, 28],
    [1074, 286, 8, 2.1, 20],
    [1024, 368, 6.5, 1.6, 16],
    [146, 382, 6.5, 1.7, 16],
  ];
  for (const [sx, sy, or, ir, glow] of heroStars) {
    drawFourPointStar(ctx, sx, sy, or, ir, '#fce8a6', glow);
  }
}

function drawCrescentMoon(ctx, cx, cy, r) {
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.1);
  halo.addColorStop(0, 'rgba(255, 236, 174, 0.32)');
  halo.addColorStop(0.45, 'rgba(240, 205, 116, 0.11)');
  halo.addColorStop(1, 'rgba(240, 205, 116, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy);
  ctx.rotate(-0.32);
  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, '#fff7d4');
  grad.addColorStop(0.55, '#f8dc8c');
  grad.addColorStop(1, '#dfb152');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.arc(0, 0, r, 0.42 * Math.PI, 1.58 * Math.PI, false);
  ctx.bezierCurveTo(-r * 0.25, -r * 0.52, -r * 0.25, r * 0.52, Math.cos(0.42 * Math.PI) * r, Math.sin(0.42 * Math.PI) * r);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 250, 224, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function drawMiniatureIslandBase(ctx, rng) {
  ctx.save();

  // Floating magical snow-island soft underside glow
  const underGlow = ctx.createRadialGradient(600, 616, 40, 600, 616, 415);
  underGlow.addColorStop(0, 'rgba(130, 205, 214, 0.24)');
  underGlow.addColorStop(0.6, 'rgba(62, 134, 152, 0.09)');
  underGlow.addColorStop(1, 'rgba(12, 28, 54, 0)');
  ctx.fillStyle = underGlow;
  ctx.beginPath();
  ctx.ellipse(600, 618, 445, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted island underside (storybook rocky-slate floating plinth)
  const plinthGrad = ctx.createLinearGradient(0, 560, 0, 636);
  plinthGrad.addColorStop(0, '#2b5d6d');
  plinthGrad.addColorStop(0.55, '#193b4f');
  plinthGrad.addColorStop(1, '#0f253c');
  ctx.fillStyle = plinthGrad;
  ctx.beginPath();
  ctx.moveTo(204, 565);
  ctx.bezierCurveTo(222, 616, 406, 636, 600, 636);
  ctx.bezierCurveTo(794, 636, 978, 616, 996, 565);
  ctx.bezierCurveTo(864, 598, 336, 598, 204, 565);
  ctx.closePath();
  ctx.fill();

  // Subtle faceted icy-slate strata on underside
  ctx.fillStyle = 'rgba(142, 204, 216, 0.15)';
  ctx.beginPath();
  ctx.moveTo(288, 586);
  ctx.quadraticCurveTo(445, 618, 595, 615);
  ctx.quadraticCurveTo(465, 630, 316, 604);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(14, 30, 52, 0.28)';
  ctx.beginPath();
  ctx.moveTo(620, 612);
  ctx.quadraticCurveTo(780, 616, 926, 585);
  ctx.quadraticCurveTo(825, 628, 620, 632);
  ctx.closePath();
  ctx.fill();

  // Tiny decorative icicles along the snow lip
  const icicles = [
    [256, 582, 11],
    [272, 586, 7],
    [352, 600, 12],
    [484, 612, 9],
    [716, 611, 10],
    [840, 599, 13],
    [856, 596, 8],
    [938, 581, 10],
  ];
  for (const [ix, iy, len] of icicles) {
    ctx.fillStyle = 'rgba(220, 242, 248, 0.74)';
    ctx.beginPath();
    ctx.moveTo(ix - 3.2, iy);
    ctx.lineTo(ix + 3.2, iy);
    ctx.lineTo(ix, iy + len);
    ctx.closePath();
    ctx.fill();
  }

  // Main plump snow blanket of the island
  const snowGrad = ctx.createLinearGradient(600, 486, 600, 614);
  snowGrad.addColorStop(0, '#eef7f9');
  snowGrad.addColorStop(0.55, '#d6eaf0');
  snowGrad.addColorStop(1, '#aacad7');
  ctx.fillStyle = snowGrad;
  ctx.beginPath();
  ctx.moveTo(198, 562);
  ctx.bezierCurveTo(206, 510, 342, 484, 596, 484);
  ctx.bezierCurveTo(858, 484, 994, 512, 1002, 562);
  ctx.bezierCurveTo(996, 596, 822, 616, 600, 616);
  ctx.bezierCurveTo(378, 616, 204, 596, 198, 562);
  ctx.closePath();
  ctx.fill();

  // Gentle sculpted back snow hill (gives depth behind cottage & pine)
  const backHill = ctx.createLinearGradient(600, 474, 600, 540);
  backHill.addColorStop(0, '#e6f4f7');
  backHill.addColorStop(1, '#c7e0e8');
  ctx.fillStyle = backHill;
  ctx.beginPath();
  ctx.moveTo(240, 544);
  ctx.bezierCurveTo(336, 485, 498, 471, 646, 481);
  ctx.bezierCurveTo(792, 491, 896, 505, 960, 545);
  ctx.bezierCurveTo(846, 558, 358, 558, 240, 544);
  ctx.closePath();
  ctx.fill();

  // Foreground snowdrifts (soft painterly overlapping pillows)
  ctx.fillStyle = '#f5fbfc';
  ctx.beginPath();
  ctx.ellipse(414, 569, 178, 34, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(774, 569, 170, 32, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Winding golden-lit footpath curving from cottage door toward foreground right
  const pathGrad = ctx.createLinearGradient(664, 535, 742, 608);
  pathGrad.addColorStop(0, 'rgba(246, 214, 152, 0.56)');
  pathGrad.addColorStop(0.55, 'rgba(182, 208, 218, 0.52)');
  pathGrad.addColorStop(1, 'rgba(166, 198, 212, 0.22)');
  ctx.fillStyle = pathGrad;
  ctx.beginPath();
  ctx.moveTo(656, 534);
  ctx.bezierCurveTo(672, 554, 694, 574, 712, 606);
  ctx.lineTo(762, 602);
  ctx.bezierCurveTo(734, 568, 702, 550, 694, 534);
  ctx.closePath();
  ctx.fill();

  // Stepping stones along path
  const stones = [
    [680, 548, 10, 4.4],
    [694, 560, 11, 4.8],
    [709, 573, 12, 5.2],
    [725, 587, 13, 5.5],
  ];
  for (const [sx, sy, rx, ry] of stones) {
    ctx.fillStyle = 'rgba(136, 159, 172, 0.54)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm snow sparkle specks
  for (let i = 0; i < 48; i += 1) {
    const sx = 232 + rng() * 736;
    const sy = 518 + rng() * 84;
    ctx.fillStyle = rng() > 0.4 ? 'rgba(255, 255, 255, 0.78)' : 'rgba(255, 236, 178, 0.48)';
    ctx.beginPath();
    ctx.arc(sx, sy, 0.9 + rng() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBackPine(ctx, cx, baseY, scale, shade = 0) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(92, 134, 152, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4e3528';
  ctx.fillRect(-5, -18, 10, 22);

  const tiers = [
    { y: -12, w: 42, h: 46 },
    { y: -40, w: 34, h: 42 },
    { y: -66, w: 25, h: 36 },
  ];
  for (let i = 0; i < tiers.length; i += 1) {
    const t = tiers[i];
    const g = ctx.createLinearGradient(0, t.y - t.h, 0, t.y);
    g.addColorStop(0, shade ? '#1d544c' : '#184944');
    g.addColorStop(1, shade ? '#133a37' : '#0f3231');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, t.y - t.h);
    ctx.quadraticCurveTo(t.w * 0.58, t.y - t.h * 0.35, t.w, t.y);
    ctx.quadraticCurveTo(0, t.y + 8, -t.w, t.y);
    ctx.quadraticCurveTo(-t.w * 0.58, t.y - t.h * 0.35, 0, t.y - t.h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(232, 245, 248, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, t.y - t.h);
    ctx.quadraticCurveTo(t.w * 0.38, t.y - t.h * 0.62, t.w * 0.62, t.y - t.h * 0.38);
    ctx.quadraticCurveTo(t.w * 0.2, t.y - t.h * 0.48, 0, t.y - t.h * 0.52);
    ctx.quadraticCurveTo(-t.w * 0.22, t.y - t.h * 0.45, -t.w * 0.58, t.y - t.h * 0.36);
    ctx.quadraticCurveTo(-t.w * 0.36, t.y - t.h * 0.62, 0, t.y - t.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawNordicCottage(ctx) {
  ctx.save();
  // Positioned cleanly so both lit downstairs windows shine right past Lulu's silhouette
  const cx = 674;
  const baseY = 538;

  // Warm ambient lantern/window glow cast behind & around cottage
  const aura = ctx.createRadialGradient(cx, baseY - 62, 18, cx, baseY - 62, 178);
  aura.addColorStop(0, 'rgba(255, 214, 120, 0.36)');
  aura.addColorStop(0.55, 'rgba(255, 190, 96, 0.12)');
  aura.addColorStop(1, 'rgba(255, 190, 96, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, baseY - 62, 178, 0, Math.PI * 2);
  ctx.fill();

  // Warm light spilled onto the snow in front of the cottage
  const snowSpill = ctx.createRadialGradient(cx, baseY + 12, 8, cx, baseY + 18, 132);
  snowSpill.addColorStop(0, 'rgba(255, 218, 128, 0.52)');
  snowSpill.addColorStop(0.55, 'rgba(248, 196, 102, 0.20)');
  snowSpill.addColorStop(1, 'rgba(248, 196, 102, 0)');
  ctx.fillStyle = snowSpill;
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 16, 136, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft snow shadow right under foundation
  ctx.fillStyle = 'rgba(78, 114, 132, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx + 8, baseY + 4, 116, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cozy curls of chimney smoke drifting gently into the starry twilight sky
  const puffs = [
    [cx + 66, baseY - 208, 11, 0.30],
    [cx + 76, baseY - 229, 15, 0.23],
    [cx + 90, baseY - 252, 19, 0.16],
    [cx + 109, baseY - 274, 22, 0.10],
  ];
  for (const [px, py, pr, pa] of puffs) {
    const sg = ctx.createRadialGradient(px, py, 2, px, py, pr);
    sg.addColorStop(0, `rgba(244, 240, 232, ${pa})`);
    sg.addColorStop(1, 'rgba(244, 240, 232, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brick chimney on right roof slope
  ctx.fillStyle = '#7e303f';
  drawRoundedRect(ctx, cx + 48, baseY - 196, 28, 62, 3);
  ctx.fill();
  ctx.fillStyle = '#602230';
  ctx.fillRect(cx + 66, baseY - 196, 10, 62);
  ctx.fillStyle = '#e7decb';
  drawRoundedRect(ctx, cx + 44, baseY - 200, 36, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#f3f9fb';
  ctx.beginPath();
  ctx.ellipse(cx + 62, baseY - 201, 17, 6, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Cottage side wall (3/4 depth)
  ctx.fillStyle = '#822335';
  ctx.beginPath();
  ctx.moveTo(cx + 78, baseY - 106);
  ctx.lineTo(cx + 114, baseY - 96);
  ctx.lineTo(cx + 114, baseY - 4);
  ctx.lineTo(cx + 78, baseY + 2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(54, 14, 24, 0.34)';
  ctx.lineWidth = 1.2;
  for (let py = baseY - 88; py < baseY - 6; py += 12) {
    ctx.beginPath();
    ctx.moveTo(cx + 78, py);
    ctx.lineTo(cx + 114, py + 4);
    ctx.stroke();
  }

  // Side glowing little window
  ctx.fillStyle = '#ffd97e';
  ctx.fillRect(cx + 90, baseY - 68, 15, 22);
  ctx.strokeStyle = '#efe4cf';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(cx + 90, baseY - 68, 15, 22);
  ctx.beginPath();
  ctx.moveTo(cx + 97.5, baseY - 68);
  ctx.lineTo(cx + 97.5, baseY - 46);
  ctx.moveTo(cx + 90, baseY - 57);
  ctx.lineTo(cx + 105, baseY - 57);
  ctx.stroke();

  // Front facade (Nordic berry-red timber gable wall)
  const frontGrad = ctx.createLinearGradient(cx - 82, baseY - 180, cx + 82, baseY);
  frontGrad.addColorStop(0, '#c43e50');
  frontGrad.addColorStop(0.65, '#ae3144');
  frontGrad.addColorStop(1, '#922638');
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 82, baseY + 2);
  ctx.lineTo(cx - 82, baseY - 102);
  ctx.lineTo(cx, baseY - 176);
  ctx.lineTo(cx + 80, baseY - 102);
  ctx.lineTo(cx + 80, baseY + 2);
  ctx.closePath();
  ctx.fill();

  // Clapboard horizontal timber lines
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(84, 19, 31, 0.25)';
  ctx.lineWidth = 1.2;
  for (let py = baseY - 156; py < baseY; py += 11) {
    ctx.beginPath();
    ctx.moveTo(cx - 86, py);
    ctx.lineTo(cx + 86, py);
    ctx.stroke();
  }
  ctx.restore();

  // Cream Nordic vertical corner trim boards & stone plinth
  ctx.fillStyle = '#f2e6cf';
  ctx.fillRect(cx - 84, baseY - 102, 7, 104);
  ctx.fillRect(cx + 75, baseY - 102, 7, 104);
  ctx.fillStyle = '#536877';
  drawRoundedRect(ctx, cx - 85, baseY - 8, 169, 11, 3);
  ctx.fill();

  // Gable attic circular golden window
  const atticY = baseY - 122;
  const atticGlow = ctx.createRadialGradient(cx, atticY, 2, cx, atticY, 34);
  atticGlow.addColorStop(0, 'rgba(255, 232, 152, 0.60)');
  atticGlow.addColorStop(1, 'rgba(255, 212, 110, 0)');
  ctx.fillStyle = atticGlow;
  ctx.beginPath();
  ctx.arc(cx, atticY, 34, 0, Math.PI * 2);
  ctx.fill();

  const wGrad = ctx.createRadialGradient(cx, atticY - 2, 2, cx, atticY, 17);
  wGrad.addColorStop(0, '#fff4be');
  wGrad.addColorStop(0.65, '#ffcf6c');
  wGrad.addColorStop(1, '#e69d3b');
  ctx.fillStyle = wGrad;
  ctx.beginPath();
  ctx.arc(cx, atticY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f6ebd5';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 14, atticY);
  ctx.lineTo(cx + 14, atticY);
  ctx.moveTo(cx, atticY - 14);
  ctx.lineTo(cx, atticY + 14);
  ctx.stroke();

  // Downstairs left & right lit multipane golden windows
  const winPositions = [cx - 57, cx + 28];
  for (const wx of winPositions) {
    const wy = baseY - 66;
    const wg = ctx.createRadialGradient(wx + 14, wy + 15, 3, wx + 14, wy + 15, 38);
    wg.addColorStop(0, 'rgba(255, 224, 134, 0.48)');
    wg.addColorStop(1, 'rgba(255, 200, 96, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(wx + 14, wy + 15, 38, 0, Math.PI * 2);
    ctx.fill();

    const paneGrad = ctx.createLinearGradient(wx, wy, wx, wy + 34);
    paneGrad.addColorStop(0, '#fff2b6');
    paneGrad.addColorStop(0.55, '#ffd06a');
    paneGrad.addColorStop(1, '#e89d3c');
    ctx.fillStyle = paneGrad;
    drawRoundedRect(ctx, wx, wy, 28, 34, 3);
    ctx.fill();

    ctx.strokeStyle = '#f6ebd6';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx + 14, wy);
    ctx.lineTo(wx + 14, wy + 34);
    ctx.moveTo(wx, wy + 17);
    ctx.lineTo(wx + 28, wy + 17);
    ctx.stroke();

    ctx.fillStyle = '#edf7f9';
    drawRoundedRect(ctx, wx - 4, wy + 32, 36, 7, 3.5);
    ctx.fill();
  }

  // Front arched wooden Post Office door
  const doorX = cx - 16;
  const doorY = baseY - 62;
  ctx.fillStyle = '#5c3127';
  ctx.beginPath();
  ctx.moveTo(doorX, baseY - 4);
  ctx.lineTo(doorX, doorY + 14);
  ctx.arc(cx, doorY + 14, 16, Math.PI, 0, false);
  ctx.lineTo(doorX + 32, baseY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f4e7ce';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.fillStyle = '#ffe088';
  ctx.beginPath();
  ctx.arc(cx, doorY + 15, 7, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0ca66';
  ctx.beginPath();
  ctx.arc(doorX + 25, doorY + 34, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Miniature festive wreath on door
  ctx.strokeStyle = '#2c6f59';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, doorY + 30, 6.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#d84556';
  ctx.beginPath();
  ctx.arc(cx, doorY + 36, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Cream "POST" plaque above door
  ctx.fillStyle = '#f7edd9';
  drawRoundedRect(ctx, cx - 22, baseY - 86, 44, 15, 3);
  ctx.fill();
  ctx.strokeStyle = '#c89e48';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#7f2435';
  ctx.font = '700 9.5px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POST', cx, baseY - 78);

  // Warm porch lantern hanging to right of door
  const lx = cx + 21;
  const ly = baseY - 72;
  const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
  lg.addColorStop(0, 'rgba(255, 240, 170, 0.85)');
  lg.addColorStop(1, 'rgba(255, 212, 108, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(lx, ly, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3be';
  ctx.beginPath();
  ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Side roof slope
  ctx.fillStyle = '#8aaab9';
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 186);
  ctx.lineTo(cx + 38, baseY - 178);
  ctx.lineTo(cx + 128, baseY - 94);
  ctx.lineTo(cx + 90, baseY - 98);
  ctx.closePath();
  ctx.fill();

  // Lush snow blanket on side roof
  const sideSnow = ctx.createLinearGradient(cx + 20, baseY - 186, cx + 110, baseY - 96);
  sideSnow.addColorStop(0, '#eef7fa');
  sideSnow.addColorStop(1, '#bfd9e3');
  ctx.fillStyle = sideSnow;
  ctx.beginPath();
  ctx.moveTo(cx + 2, baseY - 188);
  ctx.quadraticCurveTo(cx + 26, baseY - 188, cx + 44, baseY - 176);
  ctx.lineTo(cx + 130, baseY - 98);
  ctx.quadraticCurveTo(cx + 115, baseY - 88, cx + 92, baseY - 94);
  ctx.closePath();
  ctx.fill();

  // Front gable bargeboard & plump snowy roof
  ctx.strokeStyle = '#6c2030';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 98, baseY - 92);
  ctx.lineTo(cx, baseY - 182);
  ctx.lineTo(cx + 96, baseY - 92);
  ctx.stroke();

  const roofSnow = ctx.createLinearGradient(cx, baseY - 196, cx, baseY - 92);
  roofSnow.addColorStop(0, '#f8fcfd');
  roofSnow.addColorStop(0.7, '#dceef3');
  roofSnow.addColorStop(1, '#b9d6e1');
  ctx.fillStyle = roofSnow;
  ctx.beginPath();
  ctx.moveTo(cx - 103, baseY - 94);
  ctx.quadraticCurveTo(cx - 56, baseY - 146, cx, baseY - 192);
  ctx.quadraticCurveTo(cx + 56, baseY - 146, cx + 102, baseY - 94);
  ctx.quadraticCurveTo(cx + 95, baseY - 82, cx + 82, baseY - 88);
  ctx.quadraticCurveTo(cx + 42, baseY - 130, cx, baseY - 171);
  ctx.quadraticCurveTo(cx - 42, baseY - 130, cx - 83, baseY - 88);
  ctx.quadraticCurveTo(cx - 96, baseY - 82, cx - 103, baseY - 94);
  ctx.closePath();
  ctx.fill();

  // Soft snow drifts tucked along cottage foundation
  ctx.fillStyle = '#eff8fa';
  ctx.beginPath();
  ctx.ellipse(cx - 64, baseY + 3, 36, 11, 0.04, 0, Math.PI * 2);
  ctx.ellipse(cx + 68, baseY + 2, 42, 11, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFestivePine(ctx) {
  ctx.save();
  const cx = 352;
  const baseY = 562;

  ctx.fillStyle = 'rgba(72, 112, 130, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 6, 76, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5a3928';
  drawRoundedRect(ctx, cx - 13, baseY - 34, 26, 40, 4);
  ctx.fill();
  ctx.fillStyle = '#40261a';
  ctx.fillRect(cx + 2, baseY - 34, 11, 40);

  const tiers = [
    { y: baseY - 26, w: 86, h: 68 },
    { y: baseY - 68, w: 74, h: 64 },
    { y: baseY - 110, w: 60, h: 58 },
    { y: baseY - 150, w: 46, h: 52 },
    { y: baseY - 186, w: 30, h: 48 },
  ];

  for (let i = 0; i < tiers.length; i += 1) {
    const t = tiers[i];
    const grad = ctx.createLinearGradient(cx - t.w, t.y - t.h, cx + t.w * 0.5, t.y + 8);
    grad.addColorStop(0, '#307567');
    grad.addColorStop(0.52, '#205b52');
    grad.addColorStop(1, '#123d39');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(cx, t.y - t.h);
    ctx.quadraticCurveTo(cx + t.w * 0.52, t.y - t.h * 0.38, cx + t.w, t.y);
    ctx.quadraticCurveTo(cx + t.w * 0.55, t.y + 12, cx + t.w * 0.25, t.y + 4);
    ctx.quadraticCurveTo(cx, t.y + 14, cx - t.w * 0.25, t.y + 4);
    ctx.quadraticCurveTo(cx - t.w * 0.55, t.y + 12, cx - t.w, t.y);
    ctx.quadraticCurveTo(cx - t.w * 0.52, t.y - t.h * 0.38, cx, t.y - t.h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(236, 247, 250, 0.86)';
    ctx.beginPath();
    ctx.moveTo(cx, t.y - t.h);
    ctx.quadraticCurveTo(cx + t.w * 0.34, t.y - t.h * 0.64, cx + t.w * 0.62, t.y - t.h * 0.34);
    ctx.quadraticCurveTo(cx + t.w * 0.28, t.y - t.h * 0.42, cx, t.y - t.h * 0.5);
    ctx.quadraticCurveTo(cx - t.w * 0.28, t.y - t.h * 0.42, cx - t.w * 0.62, t.y - t.h * 0.34);
    ctx.quadraticCurveTo(cx - t.w * 0.34, t.y - t.h * 0.64, cx, t.y - t.h);
    ctx.closePath();
    ctx.fill();
  }

  // Draped golden garlands & warm fairy bulbs
  const garlands = [
    [cx - 32, baseY - 172, cx + 2, baseY - 154, cx + 34, baseY - 166],
    [cx - 50, baseY - 130, cx, baseY - 108, cx + 52, baseY - 124],
    [cx - 64, baseY - 86, cx + 4, baseY - 62, cx + 66, baseY - 80],
    [cx - 72, baseY - 42, cx, baseY - 22, cx + 74, baseY - 38],
  ];
  ctx.strokeStyle = 'rgba(242, 206, 114, 0.72)';
  ctx.lineWidth = 2;
  for (const [x1, y1, mx, my, x2, y2] of garlands) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    for (let s = 0.16; s <= 0.86; s += 0.22) {
      const bx = (1 - s) * (1 - s) * x1 + 2 * (1 - s) * s * mx + s * s * x2;
      const by = (1 - s) * (1 - s) * y1 + 2 * (1 - s) * s * my + s * s * y2;
      const bg = ctx.createRadialGradient(bx, by, 0.5, bx, by, 7);
      bg.addColorStop(0, 'rgba(255, 244, 184, 0.95)');
      bg.addColorStop(1, 'rgba(255, 214, 112, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6ca';
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Painted ornaments
  const ornaments = [
    [cx - 12, baseY - 190, 5.2, '#e8c468'],
    [cx + 15, baseY - 168, 5.5, '#d64758'],
    [cx - 24, baseY - 144, 6, '#e79aa9'],
    [cx + 6, baseY - 134, 5.5, '#f4e6c8'],
    [cx + 34, baseY - 122, 6, '#e8c468'],
    [cx - 38, baseY - 98, 6.2, '#d64758'],
    [cx - 4, baseY - 90, 6.4, '#e8c468'],
    [cx + 32, baseY - 82, 5.8, '#e79aa9'],
    [cx - 52, baseY - 52, 6.5, '#e8c468'],
    [cx - 16, baseY - 44, 6.5, '#d64758'],
    [cx + 22, baseY - 48, 6.2, '#f4e6c8'],
    [cx + 50, baseY - 40, 6.2, '#d64758'],
  ];
  for (const [ox, oy, or, color] of ornaments) {
    ctx.fillStyle = 'rgba(10, 32, 30, 0.32)';
    ctx.beginPath();
    ctx.arc(ox + 1.5, oy + 2, or, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.beginPath();
    ctx.arc(ox - or * 0.32, oy - or * 0.32, or * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiant golden star topper
  const starY = baseY - 242;
  const starGlow = ctx.createRadialGradient(cx, starY, 3, cx, starY, 38);
  starGlow.addColorStop(0, 'rgba(255, 240, 168, 0.88)');
  starGlow.addColorStop(0.45, 'rgba(242, 202, 102, 0.32)');
  starGlow.addColorStop(1, 'rgba(242, 202, 102, 0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(cx, starY, 38, 0, Math.PI * 2);
  ctx.fill();

  const starGrad = ctx.createLinearGradient(cx, starY - 18, cx, starY + 18);
  starGrad.addColorStop(0, '#fff7cc');
  starGrad.addColorStop(0.55, '#f0cb66');
  starGrad.addColorStop(1, '#cb9638');
  drawFivePointStar(ctx, cx, starY, 17, 7.5, starGrad);

  ctx.restore();
}

function drawParcel(ctx, x, y, w, h, bodyColor, ribbonColor, tilt = 0, isKraft = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  ctx.fillStyle = 'rgba(72, 110, 128, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, h / 2 + 2, w * 0.58, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor;
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 4);
  ctx.fill();

  ctx.fillStyle = 'rgba(18, 28, 44, 0.16)';
  ctx.fillRect(w * 0.18, -h / 2, w * 0.32, h);

  ctx.fillStyle = 'rgba(255, 250, 240, 0.16)';
  ctx.fillRect(-w / 2, -h / 2, w, 6);

  ctx.fillStyle = ribbonColor;
  const rw = isKraft ? 3.5 : 6;
  ctx.fillRect(-rw / 2, -h / 2, rw, h);
  ctx.fillRect(-w / 2, -rw / 2, w, rw);

  ctx.strokeStyle = ribbonColor;
  ctx.lineWidth = isKraft ? 2.4 : 3.2;
  ctx.beginPath();
  ctx.ellipse(-6, -h / 2 - 4, 6, 3.6, -0.35, 0, Math.PI * 2);
  ctx.ellipse(6, -h / 2 - 4, 6, 3.6, 0.35, 0, Math.PI * 2);
  ctx.stroke();

  if (isKraft) {
    ctx.fillStyle = '#faf1de';
    ctx.fillRect(w * 0.14, -h * 0.36, 9, 11);
    ctx.fillStyle = '#b83649';
    ctx.fillRect(w * 0.14 + 2, -h * 0.36 + 2, 5, 7);
  }
  ctx.restore();
}

function drawRedMailbox(ctx) {
  ctx.save();
  const cx = 846;
  const baseY = 568;

  ctx.fillStyle = 'rgba(72, 112, 130, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 5, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334657';
  drawRoundedRect(ctx, cx - 5, baseY - 64, 10, 68, 3);
  ctx.fill();
  ctx.fillStyle = '#4e677a';
  ctx.fillRect(cx - 4, baseY - 64, 3, 66);

  ctx.fillStyle = '#eef7fa';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const boxX = cx - 22;
  const boxY = baseY - 112;
  const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX + 44, boxY + 54);
  boxGrad.addColorStop(0, '#d84a5b');
  boxGrad.addColorStop(0.55, '#b83446');
  boxGrad.addColorStop(1, '#852234');
  ctx.fillStyle = boxGrad;
  ctx.beginPath();
  ctx.moveTo(boxX, boxY + 52);
  ctx.lineTo(boxX, boxY + 20);
  ctx.arc(cx, boxY + 20, 22, Math.PI, 0, false);
  ctx.lineTo(boxX + 44, boxY + 52);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#491421';
  drawRoundedRect(ctx, cx - 14, boxY + 21, 28, 5.5, 2.5);
  ctx.fill();

  // Peeking sealed love letter
  ctx.save();
  ctx.translate(cx - 2, boxY + 22);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#fbf2df';
  drawRoundedRect(ctx, -11, -11, 22, 13, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#d4b57c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-11, -11);
  ctx.lineTo(0, -4);
  ctx.lineTo(11, -11);
  ctx.stroke();
  ctx.fillStyle = '#c83a4d';
  ctx.beginPath();
  ctx.arc(0, -4.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawFourPointStar(ctx, cx, boxY + 39, 6, 2.3, '#f2cf74', 0);

  // Plump snow cap on top of mailbox
  ctx.fillStyle = '#f2f9fb';
  ctx.beginPath();
  ctx.moveTo(cx - 24, boxY + 18);
  ctx.bezierCurveTo(cx - 23, boxY - 4, cx + 23, boxY - 4, cx + 24, boxY + 18);
  ctx.quadraticCurveTo(cx + 12, boxY + 12, cx, boxY + 15);
  ctx.quadraticCurveTo(cx - 12, boxY + 12, cx - 24, boxY + 18);
  ctx.closePath();
  ctx.fill();

  // Gold signal flag
  ctx.strokeStyle = '#e8c468';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(boxX + 44, boxY + 34);
  ctx.lineTo(boxX + 51, boxY + 15);
  ctx.stroke();
  ctx.fillStyle = '#e8c468';
  ctx.beginPath();
  ctx.moveTo(boxX + 51, boxY + 14);
  ctx.lineTo(boxX + 61, boxY + 18);
  ctx.lineTo(boxX + 49, boxY + 22);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawLuluCapybara(ctx, cx, baseY) {
  ctx.save();
  ctx.translate(cx, baseY);

  // Soft snow contact shadow under Lulu
  ctx.fillStyle = 'rgba(66, 106, 126, 0.42)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 76, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Plump Cozy Seated Capybara Body (smooth pear-loaf silhouette, warm cinnamon gouache) ---
  const bodyGrad = ctx.createRadialGradient(-16, -66, 10, 0, -46, 86);
  bodyGrad.addColorStop(0, '#ce8c5e');
  bodyGrad.addColorStop(0.55, '#b06e44');
  bodyGrad.addColorStop(1, '#824b2c');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-64, -10);
  ctx.bezierCurveTo(-72, -52, -52, -102, -4, -106);
  ctx.bezierCurveTo(46, -108, 72, -62, 66, -14);
  ctx.bezierCurveTo(62, 10, 32, 14, 0, 14);
  ctx.bezierCurveTo(-34, 14, -60, 10, -64, -10);
  ctx.closePath();
  ctx.fill();

  // Warm soft backlit rim light from the cottage windows on right shoulder
  ctx.strokeStyle = 'rgba(255, 224, 152, 0.30)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(4, -46, 62, -0.55, 0.42);
  ctx.stroke();

  // Warm plush belly patch
  const bellyGrad = ctx.createRadialGradient(-4, -34, 6, -4, -30, 44);
  bellyGrad.addColorStop(0, 'rgba(238, 198, 158, 0.44)');
  bellyGrad.addColorStop(1, 'rgba(238, 198, 158, 0)');
  ctx.fillStyle = bellyGrad;
  ctx.beginPath();
  ctx.ellipse(-4, -26, 40, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle gouache fur-tuft strokes
  ctx.strokeStyle = 'rgba(98, 54, 30, 0.22)';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  const furStrokes = [
    [-52, -36, -48, -28],
    [-44, -52, -40, -44],
    [46, -40, 50, -32],
    [38, -20, 42, -13],
  ];
  for (const [x1, y1, x2, y2] of furStrokes) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Cute tucked dark-cocoa front paws resting neatly on the snow
  const drawPaw = (px, py, flip) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(flip, 1);
    ctx.fillStyle = '#6f3e24';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 9.5, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5132';
    ctx.beginPath();
    ctx.ellipse(-2, -2, 10, 5.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#472515';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(7, 5);
    ctx.moveTo(-2, 0);
    ctx.lineTo(0, 7);
    ctx.stroke();
    ctx.restore();
  };
  drawPaw(-26, 6, 1);
  drawPaw(24, 6, -1);

  // Tiny sealed New Year envelope resting cutely beside Lulu's left paw
  ctx.save();
  ctx.translate(-65, 5);
  ctx.rotate(-0.16);
  ctx.fillStyle = '#fbf2df';
  drawRoundedRect(ctx, -13, -9, 26, 17, 2);
  ctx.fill();
  ctx.strokeStyle = '#d4b47c';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(0, 0);
  ctx.lineTo(12, -8);
  ctx.stroke();
  ctx.fillStyle = '#c83a4d';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- Cozy Dusty-Pink Knitted Scarf ---
  ctx.save();
  // Fluttering back scarf tail
  ctx.fillStyle = '#c86c82';
  ctx.beginPath();
  ctx.moveTo(28, -74);
  ctx.bezierCurveTo(54, -72, 76, -54, 84, -32);
  ctx.lineTo(64, -22);
  ctx.bezierCurveTo(56, -40, 42, -50, 22, -56);
  ctx.closePath();
  ctx.fill();

  // Front scarf tail draping across right chest
  const tailGrad = ctx.createLinearGradient(20, -74, 60, -10);
  tailGrad.addColorStop(0, '#ee9cb0');
  tailGrad.addColorStop(1, '#d17188');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(22, -72);
  ctx.bezierCurveTo(44, -64, 54, -40, 60, -14);
  ctx.lineTo(37, -10);
  ctx.bezierCurveTo(32, -32, 23, -48, 8, -58);
  ctx.closePath();
  ctx.fill();

  // Soft woven stripe accents
  ctx.strokeStyle = 'rgba(255, 226, 234, 0.58)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(27, -44);
  ctx.lineTo(49, -47);
  ctx.moveTo(34, -22);
  ctx.lineTo(57, -26);
  ctx.stroke();

  // Yarn fringe tassels
  ctx.strokeStyle = '#f5c2ce';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const fx = 39 + t * 19;
    const fy = -10 - t * 4;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 2.5, fy + 9);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i += 1) {
    const t = i / 3;
    const fx = 66 + t * 16;
    const fy = -23 - t * 8;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 6, fy + 6);
    ctx.stroke();
  }

  // Snug knitted neck wrap
  const collarGrad = ctx.createLinearGradient(-54, -84, 54, -56);
  collarGrad.addColorStop(0, '#f2a5b7');
  collarGrad.addColorStop(0.55, '#e1849a');
  collarGrad.addColorStop(1, '#c4667c');
  ctx.fillStyle = collarGrad;
  ctx.beginPath();
  ctx.moveTo(-53, -82);
  ctx.bezierCurveTo(-22, -62, 22, -62, 53, -82);
  ctx.bezierCurveTo(57, -70, 49, -56, 37, -52);
  ctx.bezierCurveTo(14, -44, -16, -44, -39, -52);
  ctx.bezierCurveTo(-51, -56, -57, -70, -53, -82);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 228, 236, 0.44)';
  ctx.lineWidth = 1.6;
  for (let sx = -36; sx <= 36; sx += 11) {
    ctx.beginPath();
    ctx.moveTo(sx, -70 + Math.abs(sx) * 0.08);
    ctx.lineTo(sx - 2, -54 + Math.abs(sx) * 0.08);
    ctx.stroke();
  }
  ctx.restore();

  // --- Authentic Adorable Capybara Head (compact tucked ears, wide gentle cheeks, serene sweet face!) ---
  const headY = -124;

  // Small, compact, gently swept-back capybara ears (NOT big round bear ears!)
  const drawCapyEar = (ex, ey, rot) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(rot);
    ctx.fillStyle = '#975935';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cf8988';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 5.4, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCapyEar(-43, headY - 31, -0.68);
  drawCapyEar(43, headY - 31, 0.68);

  // Signature capybara head silhouette: softly flat-crowned loaf with plush wide cheeks tapering subtly upward
  const headGrad = ctx.createRadialGradient(-14, headY - 16, 8, 0, headY + 4, 68);
  headGrad.addColorStop(0, '#d29365');
  headGrad.addColorStop(0.62, '#b67448');
  headGrad.addColorStop(1, '#8c5130');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(-37, headY - 37);
  // Flat-ish cozy capybara crown
  ctx.bezierCurveTo(-16, headY - 43, 16, headY - 43, 37, headY - 37);
  // Gently widening plush capybara cheeks
  ctx.bezierCurveTo(56, headY - 26, 63, headY + 12, 52, headY + 34);
  ctx.bezierCurveTo(38, headY + 51, -38, headY + 51, -52, headY + 34);
  ctx.bezierCurveTo(-63, headY + 12, -56, headY - 26, -37, headY - 37);
  ctx.closePath();
  ctx.fill();

  // Warm forehead sheen
  ctx.fillStyle = 'rgba(246, 212, 174, 0.24)';
  ctx.beginPath();
  ctx.ellipse(-6, headY - 24, 24, 10, -0.04, 0, Math.PI * 2);
  ctx.fill();

  // Broad, plump, cream-tan capybara snout (distinctively wide, velvety lower muzzle!)
  const snoutGrad = ctx.createRadialGradient(-4, headY + 12, 5, 0, headY + 20, 44);
  snoutGrad.addColorStop(0, '#f6e3c6');
  snoutGrad.addColorStop(0.66, '#e7c69c');
  snoutGrad.addColorStop(1, '#cca377');
  ctx.fillStyle = snoutGrad;
  ctx.beginPath();
  ctx.moveTo(-32, headY + 3);
  ctx.bezierCurveTo(-16, headY - 4, 16, headY - 4, 32, headY + 3);
  ctx.bezierCurveTo(43, headY + 11, 41, headY + 33, 27, headY + 41);
  ctx.bezierCurveTo(12, headY + 47, -12, headY + 47, -27, headY + 41);
  ctx.bezierCurveTo(-41, headY + 33, -43, headY + 11, -32, headY + 3);
  ctx.closePath();
  ctx.fill();

  // Soft rosy dusty-pink cheek blushes
  const drawBlush = bx => {
    const bg = ctx.createRadialGradient(bx, headY + 14, 2, bx, headY + 14, 15);
    bg.addColorStop(0, 'rgba(240, 134, 154, 0.65)');
    bg.addColorStop(1, 'rgba(240, 134, 154, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(bx, headY + 14, 15, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawBlush(-41);
  drawBlush(41);

  // Sweet, calm, unmistakably zen capybara eyes (wide-set gentle horizontal ovals with warm starlight catchlights)
  const drawSweetEye = ex => {
    ctx.fillStyle = '#2a1813';
    ctx.beginPath();
    ctx.ellipse(ex, headY - 6, 6.4, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp warm catchlight + tiny secondary sparkle
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(ex - 2.1, headY - 7.3, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 248, 232, 0.62)';
    ctx.beginPath();
    ctx.arc(ex + 2.1, headY - 4.5, 0.95, 0, Math.PI * 2);
    ctx.fill();
  };
  drawSweetEye(-31);
  drawSweetEye(31);

  // Iconic capybara wide-spaced nostrils & soft dark muzzle tip (instantly capybara, not teddy bear!)
  ctx.fillStyle = '#472a1e';
  ctx.beginPath();
  ctx.ellipse(-8.5, headY + 11.5, 3.3, 2.2, 0.32, 0, Math.PI * 2);
  ctx.ellipse(8.5, headY + 11.5, 3.3, 2.2, -0.32, 0, Math.PI * 2);
  ctx.fill();

  // Gentle soft cocoa bridge hint between nostrils
  ctx.fillStyle = 'rgba(138, 86, 56, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, headY + 10.5, 11.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Classic peaceful inverted-Y / gentle smile capybara mouth
  ctx.strokeStyle = '#4e2f23';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, headY + 16);
  ctx.lineTo(0, headY + 25.5);
  ctx.moveTo(0, headY + 25);
  ctx.quadraticCurveTo(-7, headY + 32, -14, headY + 27);
  ctx.moveTo(0, headY + 25);
  ctx.quadraticCurveTo(7, headY + 32, 14, headY + 27);
  ctx.stroke();

  // --- Signature Mandarin Orange / Tangerine with Leaf Perched on Lulu's Head! ---
  const ty = headY - 54;
  ctx.fillStyle = 'rgba(72, 34, 16, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, headY - 40, 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const tangGrad = ctx.createRadialGradient(-7, ty - 6, 3, 0, ty + 2, 24);
  tangGrad.addColorStop(0, '#ffce72');
  tangGrad.addColorStop(0.45, '#f28b22');
  tangGrad.addColorStop(1, '#c85410');
  ctx.fillStyle = tangGrad;
  ctx.beginPath();
  ctx.ellipse(0, ty, 20.5, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Citrus dimple texture & glossy highlight
  ctx.fillStyle = 'rgba(182, 70, 12, 0.25)';
  for (const [dx, dy] of [[-8, 3], [6, 5], [10, -2], [-2, 8], [2, -6]]) {
    ctx.beginPath();
    ctx.arc(dx, ty + dy, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 246, 214, 0.68)';
  ctx.beginPath();
  ctx.ellipse(-7, ty - 6, 5.8, 2.9, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Tiny dark stem + fresh green mandarin leaves
  ctx.strokeStyle = '#4e341c';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, ty - 14.5);
  ctx.quadraticCurveTo(1, ty - 20.5, 3, ty - 22.5);
  ctx.stroke();

  ctx.fillStyle = PALETTE.leaf;
  ctx.beginPath();
  ctx.moveTo(1, ty - 18.5);
  ctx.bezierCurveTo(10, ty - 30, 25, ty - 26, 25, ty - 16.5);
  ctx.bezierCurveTo(16, ty - 11.5, 6, ty - 13.5, 1, ty - 18.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.leafLight;
  ctx.beginPath();
  ctx.moveTo(1, ty - 18.5);
  ctx.bezierCurveTo(10, ty - 29, 23, ty - 25, 24, ty - 17);
  ctx.bezierCurveTo(15, ty - 18.5, 8, ty - 18.5, 1, ty - 18.5);
  ctx.closePath();
  ctx.fill();

  // Small secondary bud leaf on left
  ctx.fillStyle = '#5c9a59';
  ctx.beginPath();
  ctx.moveTo(0, ty - 17.5);
  ctx.bezierCurveTo(-8, ty - 25.5, -16, ty - 22.5, -14, ty - 15.5);
  ctx.bezierCurveTo(-9, ty - 13.5, -4, ty - 14.5, 0, ty - 17.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFallingSnow(ctx, plate, rng) {
  const { x, y, w, h } = plate;
  ctx.save();
  for (let i = 0; i < 64; i += 1) {
    const sx = x + 16 + rng() * (w - 32);
    const sy = y + 24 + rng() * (h - 90);
    if (sx > 270 && sx < 925 && sy > 74 && sy < 242 && rng() > 0.2) continue;
    if (sx > 925 && sy < 268) continue;
    if (sy > 635) continue;

    const r = 1.2 + rng() * 2.8;
    const alpha = 0.25 + rng() * 0.55;
    ctx.fillStyle = `rgba(244, 250, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate 6-spoke crystalline snowflakes floating in outer margins
  const flakes = [
    [134, 446, 8],
    [222, 344, 6.5],
    [974, 412, 8.5],
    [1046, 514, 7],
    [184, 536, 6],
  ];
  ctx.strokeStyle = 'rgba(235, 247, 252, 0.58)';
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  for (const [fx, fy, fr] of flakes) {
    ctx.save();
    ctx.translate(fx, fy);
    for (let a = 0; a < 3; a += 1) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-fr, 0);
      ctx.lineTo(fr, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawStampAndPostmark(ctx) {
  ctx.save();

  // --- Perforated Collector's Postage Stamp (upper-right inside plate) ---
  const sx = 1028;
  const sy = 64;
  const sw = 104;
  const sh = 120;

  const tracePerforatedStamp = (x, y, w, h, r = 3.7, pitch = 13) => {
    const nx = Math.max(4, Math.round(w / pitch));
    const dx = w / nx;
    const ny = Math.max(4, Math.round(h / pitch));
    const dy = h / ny;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < nx; i += 1) {
      const mx = x + (i + 0.5) * dx;
      ctx.lineTo(mx - r, y);
      ctx.arc(mx, y, r, Math.PI, 0, true);
      ctx.lineTo(x + (i + 1) * dx, y);
    }
    for (let i = 0; i < ny; i += 1) {
      const my = y + (i + 0.5) * dy;
      ctx.lineTo(x + w, my - r);
      ctx.arc(x + w, my, r, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(x + w, y + (i + 1) * dy);
    }
    for (let i = nx - 1; i >= 0; i -= 1) {
      const mx = x + (i + 0.5) * dx;
      ctx.lineTo(mx + r, y + h);
      ctx.arc(mx, y + h, r, 0, Math.PI, true);
      ctx.lineTo(x + i * dx, y + h);
    }
    for (let i = ny - 1; i >= 0; i -= 1) {
      const my = y + (i + 0.5) * dy;
      ctx.lineTo(x, my + r);
      ctx.arc(x, my, r, Math.PI / 2, -Math.PI / 2, true);
      ctx.lineTo(x, y + i * dy);
    }
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(5, 13, 28, 0.48)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#f8f0dc';
  tracePerforatedStamp(sx, sy, sw, sh);
  ctx.fill();
  ctx.restore();

  // Inner crimson collector's stamp face
  const ix = sx + 10;
  const iy = sy + 10;
  const iw = sw - 20;
  const ih = sh - 20;
  const stampGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
  stampGrad.addColorStop(0, '#c23c4e');
  stampGrad.addColorStop(1, '#8c2437');
  ctx.fillStyle = stampGrad;
  drawRoundedRect(ctx, ix, iy, iw, ih, 3);
  ctx.fill();

  ctx.strokeStyle = 'rgba(246, 224, 152, 0.68)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(ix + 4, iy + 4, iw - 8, ih - 8);

  ctx.fillStyle = '#fff5df';
  ctx.font = '700 9.5px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawTrackedText(ctx, 'SNOWPOST', ix + iw / 2, iy + 16, 1.0);

  drawFourPointStar(ctx, ix + iw / 2, iy + 46, 13.5, 4.4, '#f6d884', 0);
  ctx.strokeStyle = '#f6d884';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(ix + iw / 2, iy + 46, 18.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8e094';
  ctx.font = '700 15.5px "Fraunces", Georgia, serif';
  ctx.fillText('2027', ix + iw / 2, iy + 80);

  // --- Circular Postal Cancellation Postmark (100% legible over dark sky, neatly tucked below-left of stamp, well clear of title!) ---
  const pmX = 978;
  const pmY = 206;
  const pmR = 49;

  ctx.save();
  ctx.translate(pmX, pmY);
  ctx.rotate(-0.15);

  const ink = 'rgba(240, 210, 132, 0.86)';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  // Outer & inner concentric rings
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, pmR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, pmR - 5.5, 0, Math.PI * 2);
  ctx.stroke();

  // Center date-bridge bars
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-pmR + 8, -12.5);
  ctx.lineTo(pmR - 8, -12.5);
  ctx.moveTo(-pmR + 8, 12.5);
  ctx.lineTo(pmR - 8, 12.5);
  ctx.stroke();

  // Crisp, comfortably padded postmark text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 9px "Nunito", sans-serif';
  drawTrackedText(ctx, 'SNOWPOST', 0, -24.5, 1.0);
  ctx.font = '700 10.5px "Nunito", sans-serif';
  drawTrackedText(ctx, '27 FEB 2027', 0, 0.5, 0.35);
  ctx.font = '700 8.5px "Nunito", sans-serif';
  drawTrackedText(ctx, 'AIR MAIL', 0, 24.5, 1.2);

  // Wavy cancellation kill lines sweeping cleanly onto the lower stamp face
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = 'rgba(240, 210, 132, 0.72)';
  for (let row = -1; row <= 1; row += 1) {
    const ry = row * 8.5 - 12;
    ctx.beginPath();
    ctx.moveTo(pmR + 4, ry);
    ctx.bezierCurveTo(pmR + 22, ry - 5, pmR + 38, ry + 5, pmR + 56, ry - 1);
    ctx.bezierCurveTo(pmR + 70, ry - 5, pmR + 82, ry + 4, pmR + 92, ry - 1);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

function drawTypography(ctx, zh) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // 1. Tiny tasteful top ornament (English only) with exact measured flanking stars
  ctx.fillStyle = 'rgba(238, 208, 128, 0.94)';
  ctx.font = '700 13px "Nunito", sans-serif';
  const topLabel = 'OUR FIRST NEW YEAR  ·  TOGETHER SINCE 27 FEB 2026';
  const topWidth = drawTrackedText(ctx, topLabel, W / 2, 92, 1.7);
  drawFourPointStar(ctx, W / 2 - topWidth / 2 - 18, 87.5, 4.5, 1.6, '#e8c468', 0);
  drawFourPointStar(ctx, W / 2 + topWidth / 2 + 18, 87.5, 4.5, 1.6, '#e8c468', 0);

  // 2. Main Hero Greeting Title
  ctx.save();
  ctx.shadowColor = 'rgba(6, 15, 34, 0.65)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fff8ea';
  if (zh) {
    ctx.font = '700 58px "Songti SC", "STSong", "Noto Serif SC", "Hiragino Mincho ProN", "Fraunces", serif';
    drawTrackedText(ctx, '自怡，新年快乐！', W / 2 + 10, 160, 2.5);
  } else {
    ctx.font = '700 54px "Fraunces", Georgia, serif';
    ctx.fillText('Happy New Year, ZiYi!', W / 2, 158);
  }
  ctx.restore();

  // 3. Sculpted Gold "2027" with delicate ornamental flanking rules
  const yearY = 236;
  const yearGrad = ctx.createLinearGradient(W / 2, yearY - 62, W / 2, yearY + 6);
  yearGrad.addColorStop(0, '#fff5c8');
  yearGrad.addColorStop(0.45, '#efd078');
  yearGrad.addColorStop(1, '#c6973c');

  ctx.save();
  ctx.shadowColor = 'rgba(7, 16, 36, 0.58)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = yearGrad;
  ctx.font = '700 76px "Fraunces", Georgia, serif';
  drawTrackedText(ctx, '2027', W / 2, yearY, 5);
  ctx.restore();

  const lineY = yearY - 24;
  const leftGrad = ctx.createLinearGradient(340, lineY, 474, lineY);
  leftGrad.addColorStop(0, 'rgba(232, 196, 104, 0)');
  leftGrad.addColorStop(1, 'rgba(232, 196, 104, 0.74)');
  ctx.strokeStyle = leftGrad;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(340, lineY);
  ctx.lineTo(474, lineY);
  ctx.stroke();

  const rightGrad = ctx.createLinearGradient(726, lineY, 860, lineY);
  rightGrad.addColorStop(0, 'rgba(232, 196, 104, 0.74)');
  rightGrad.addColorStop(1, 'rgba(232, 196, 104, 0)');
  ctx.strokeStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(726, lineY);
  ctx.lineTo(860, lineY);
  ctx.stroke();

  drawFourPointStar(ctx, 484, lineY, 5.5, 1.8, '#f4d986', 0);
  drawFourPointStar(ctx, 716, lineY, 5.5, 1.8, '#f4d986', 0);

  // 4. Refined Antique Gold Divider Above Bottom Inscription
  const divY = 650;
  const divGrad = ctx.createLinearGradient(290, divY, 910, divY);
  divGrad.addColorStop(0, 'rgba(232, 196, 104, 0)');
  divGrad.addColorStop(0.24, 'rgba(232, 196, 104, 0.45)');
  divGrad.addColorStop(0.5, 'rgba(232, 196, 104, 0.72)');
  divGrad.addColorStop(0.76, 'rgba(232, 196, 104, 0.45)');
  divGrad.addColorStop(1, 'rgba(232, 196, 104, 0)');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(290, divY);
  ctx.lineTo(910, divY);
  ctx.stroke();
  drawFourPointStar(ctx, W / 2, divY, 5.2, 1.9, '#ecd07c', 0);

  // 5. High-Contrast Bottom Copy & Signature
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 24, 0.78)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#fcf4e1';
  if (zh) {
    ctx.font = '600 26px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Nunito", sans-serif';
    drawTrackedText(ctx, '新的一年，还想和你一起过好多好多个周末。', W / 2 + 5, 694, 1.1);
  } else {
    ctx.font = '700 26px "Nunito", "PingFang SC", sans-serif';
    ctx.fillText('Here’s to so many more weekends together.', W / 2, 693);
  }

  ctx.fillStyle = '#eacc7c';
  ctx.font = '700 16px "Nunito", sans-serif';
  drawTrackedText(ctx, '— for ZiYi · Snowpost', W / 2, 728, 1.2);
  ctx.restore();

  ctx.restore();
}

function drawGouacheTexture(ctx, plate, rng) {
  const { x, y, w, h } = plate;
  ctx.save();
  for (let i = 0; i < 2400; i += 1) {
    const gx = x + rng() * w;
    const gy = y + rng() * h;
    const light = rng() > 0.5;
    ctx.fillStyle = light ? 'rgba(255, 248, 232, 0.028)' : 'rgba(6, 14, 28, 0.032)';
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }
  ctx.restore();
}

export function drawPostcard(canvas, zh = true) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (!canvas.width || !canvas.height) {
    canvas.width = W;
    canvas.height = H;
  }

  const rng = mulberry32(20270227);
  const plate = { x: 42, y: 42, w: W - 84, h: H - 84, r: 20 };

  ctx.save();
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // 1. Warm ivory collector's paper frame + restrained airmail border
  drawPaperFrame(ctx, rng);

  // Subtle recessed mat bevel behind inner plate
  ctx.save();
  ctx.shadowColor = 'rgba(84, 62, 34, 0.24)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#0b1933';
  drawRoundedRect(ctx, plate.x, plate.y, plate.w, plate.h, plate.r);
  ctx.fill();
  ctx.restore();

  // 2. Clipped interior artwork plate
  ctx.save();
  drawRoundedRect(ctx, plate.x, plate.y, plate.w, plate.h, plate.r);
  ctx.clip();

  drawNightSky(ctx, plate, rng);

  // Miniature island vignette (layered back-to-front for painterly storybook depth)
  drawMiniatureIslandBase(ctx, rng);
  drawBackPine(ctx, 256, 540, 0.88, 0);
  drawBackPine(ctx, 902, 538, 0.82, 1);
  drawNordicCottage(ctx);
  drawFestivePine(ctx);
  drawRedMailbox(ctx);

  // Holiday parcels & postal packages tucked warmly around pine & path
  drawParcel(ctx, 290, 566, 36, 28, '#d98c9d', '#f5e8cc', -0.05, false);
  drawParcel(ctx, 328, 575, 28, 22, '#2a6b5f', '#e8c468', 0.04, false);
  drawParcel(ctx, 404, 571, 32, 24, '#c79766', '#b83649', -0.04, true);
  drawParcel(ctx, 786, 567, 34, 24, '#c69564', '#b83649', 0.05, true);
  drawParcel(ctx, 816, 578, 24, 18, '#df91a2', '#f7ecd6', -0.03, false);

  // Hero Lulu the plush cinnamon capybara with pink scarf & mandarin orange on head
  drawLuluCapybara(ctx, 524, 594);

  // Gentle falling snow & crystalline flakes
  drawFallingSnow(ctx, plate, rng);

  // Subtle gouache pigment tooth finish
  drawGouacheTexture(ctx, plate, rng);

  // Collector's perforated postage stamp & circular cancellation postmark
  drawStampAndPostmark(ctx);

  // Crisp editorial typography
  drawTypography(ctx, Boolean(zh));

  ctx.restore();

  // Inner plate double antique-gold trim
  ctx.save();
  drawRoundedRect(ctx, plate.x, plate.y, plate.w, plate.h, plate.r);
  ctx.strokeStyle = 'rgba(202, 162, 82, 0.84)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawRoundedRect(ctx, plate.x + 5, plate.y + 5, plate.w - 10, plate.h - 10, plate.r - 4);
  ctx.strokeStyle = 'rgba(246, 222, 148, 0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
