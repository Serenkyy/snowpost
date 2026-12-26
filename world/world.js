// Snowpost — New Year 2027 miniature island diorama.
// Single production module. Original procedural art only (no external assets).
// Usage: const w = createWorld(hostDiv, { onPick(id){}, reduced:false });
//        w.setProgress(['catch','pairs','wish']); w.celebrate(); w.pet(); w.pause(true|false);
import * as THREE from "three";

/* ------------------------------------------------------------------ utils */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

const PAL = {
  snow: 0xfbf8f2, snowCool: 0xe4eef8, snowUnder: 0xc9dcef,
  ice: 0xbfe0f2, iceDeep: 0x86bfe3,
  cream: 0xfff3e0, creamDeep: 0xf0dcc0,
  indigo: 0x343c97, indigoHi: 0x4450b0, navy: 0x222a6e, ink: 0x161b4c,
  berry: 0xe2508a, pink: 0xf7a6c3, blush: 0xf58fb0,
  teal: 0x2fa39a, tealDeep: 0x1d7378, tealLight: 0x7fd3c8,
  gold: 0xf3bb4a, amber: 0xffc76a, lavender: 0xc7b9ee,
  red: 0xcf4a45, redDeep: 0xa93a3c, mailRed: 0xe2443f, brick: 0xb65a4b,
  roof: 0x2a5a86,
  fir: 0x2f8574, firLight: 0x4aa98c, firDeep: 0x205f5c,
  wood: 0xa8724c, woodDark: 0x6f4834, woodLight: 0xe6cfae,
  capy: 0xc67f48, capyLight: 0xe7b077, capyDark: 0x9b5a30, muzzle: 0xf7e4c8, muzzleEdge: 0xe8be8c, nose: 0x8e4c46, noseHi: 0xb56d66, noseDeep: 0x4e2b24,
  orange: 0xff8b18, leaf: 0x3ba852, stone: 0xc8cbe4,
};
const _cc = new THREE.Color();
const col = (h) => new THREE.Color(h);

const _q = new THREE.Quaternion(), _eu = new THREE.Euler();
function T(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _eu.set(rx, ry, rz, "YXZ");
  _q.setFromEuler(_eu);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q, new THREE.Vector3(sx, sy, sz));
}

/* ------------------------------------------------------- geometry merging */
const _pv = new THREE.Vector3(), _nv = new THREE.Vector3();
function prep(src, color, m) {
  const g = src.clone();
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "color") g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (color !== null && color !== undefined) {
    const arr = new Float32Array(n * 3);
    if (typeof color === "function") {
      const P = g.attributes.position, N = g.attributes.normal;
      for (let i = 0; i < n; i++) {
        _pv.fromBufferAttribute(P, i); _nv.fromBufferAttribute(N, i);
        const c = color(_pv, _nv, i);
        arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
      }
    } else {
      const c = color.isColor ? color : _cc.set(color);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  } else if (!g.attributes.color) {
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  }
  if (!g.index) {
    const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  if (m) g.applyMatrix4(m);
  return g;
}
function merge(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), cl = new Float32Array(nv * 3);
  const idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  let vo = 0, io = 0;
  for (const g of list) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index, c = P.count;
    for (let i = 0; i < c; i++) {
      const j = (vo + i) * 3;
      pos[j] = P.getX(i); pos[j + 1] = P.getY(i); pos[j + 2] = P.getZ(i);
      nor[j] = N.getX(i); nor[j + 1] = N.getY(i); nor[j + 2] = N.getZ(i);
      cl[j] = C.getX(i); cl[j + 1] = C.getY(i); cl[j + 2] = C.getZ(i);
    }
    for (let i = 0; i < I.count; i++) idx[io + i] = I.getX(i) + vo;
    vo += c; io += I.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.BufferAttribute(cl, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
// A kit is a set of layers (one merged mesh per material) sharing a transform stack.
class Kit {
  constructor() { this.stack = [new THREE.Matrix4()]; this.layers = {}; }
  push(m) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this; }
  pop() { this.stack.pop(); return this; }
  add(layer, geo, color, m) {
    const mm = this.stack[this.stack.length - 1].clone();
    if (m) mm.multiply(m);
    (this.layers[layer] || (this.layers[layer] = [])).push(prep(geo, color, mm));
    return this;
  }
  pt(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.stack[this.stack.length - 1]); }
  mesh(layer, mat, shadows = true) {
    const l = this.layers[layer];
    if (!l || !l.length) return null;
    const me = new THREE.Mesh(merge(l), mat);
    me.castShadow = shadows; me.receiveShadow = shadows;
    return me;
  }
}

/* ------------------------------------------------------ geometry library */
function smoothNormals(g) {
  g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, map = new Map();
  for (let i = 0; i < P.count; i++) {
    const key = Math.round(P.getX(i) * 2e3) + "|" + Math.round(P.getY(i) * 2e3) + "|" + Math.round(P.getZ(i) * 2e3);
    let a = map.get(key); if (!a) { a = []; map.set(key, a); } a.push(i);
  }
  for (const a of map.values()) {
    if (a.length < 2) continue;
    let x = 0, y = 0, z = 0;
    for (const i of a) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); }
    const L = Math.hypot(x, y, z) || 1;
    for (const i of a) N.setXYZ(i, x / L, y / L, z / L);
  }
  return g;
}
function roundedBox(w, h, d, r, seg = 3) {
  r = Math.max(1e-3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
  const S = 2 * seg + 1;
  const g = new THREE.BoxGeometry(1, 1, 1, S, S, S);
  const P = g.attributes.position, N = g.attributes.normal, half = [w / 2, h / 2, d / 2];
  const v = [0, 0, 0], out = [0, 0, 0], inn = [0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    v[0] = P.getX(i); v[1] = P.getY(i); v[2] = P.getZ(i);
    for (let a = 0; a < 3; a++) {
      const k = Math.round((v[a] + 0.5) * S), hi = half[a] - r;
      let x;
      if (k <= seg) x = -hi - r * Math.tan(((seg - k) / seg) * Math.PI / 4);
      else if (k >= S - seg) x = hi + r * Math.tan(((k - (S - seg)) / seg) * Math.PI / 4);
      else x = lerp(-hi, hi, (k - seg) / (S - 2 * seg));
      out[a] = x; inn[a] = clamp(x, -hi, hi);
    }
    let nx = out[0] - inn[0], ny = out[1] - inn[1], nz = out[2] - inn[2];
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    P.setXYZ(i, inn[0] + nx * r, inn[1] + ny * r, inn[2] + nz * r);
    N.setXYZ(i, nx, ny, nz);
  }
  g.deleteAttribute("uv");
  return g;
}
// superellipsoid "blob": q=2 ellipsoid, q>2 pillowy box
function blob(rx, ry, rz, q = 2, ws = 28, hs = 18) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const s = Math.pow(Math.pow(Math.abs(x), q) + Math.pow(Math.abs(y), q) + Math.pow(Math.abs(z), q), -1 / q);
    const X = x * s, Y = y * s, Z = z * s;
    P.setXYZ(i, X * rx, Y * ry, Z * rz);
    let nx = Math.sign(X) * Math.pow(Math.abs(X), q - 1) / rx, ny = Math.sign(Y) * Math.pow(Math.abs(Y), q - 1) / ry, nz = Math.sign(Z) * Math.pow(Math.abs(Z), q - 1) / rz;
    const L = Math.hypot(nx, ny, nz) || 1;
    N.setXYZ(i, nx / L, ny / L, nz / L);
  }
  g.deleteAttribute("uv");
  return g;
}
function roundPts(pts, rad, n = 4) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1, c1, r1] = pts[i], [x2, y2] = pts[i + 1];
    const l1 = Math.hypot(x0 - x1, y0 - y1), l2 = Math.hypot(x2 - x1, y2 - y1);
    const r = Math.min(r1 ?? rad, l1 * 0.5, l2 * 0.5);
    if (r < 1e-4) { out.push(pts[i]); continue; }
    const ax = x1 + (x0 - x1) / l1 * r, ay = y1 + (y0 - y1) / l1 * r, bx = x1 + (x2 - x1) / l2 * r, by = y1 + (y2 - y1) / l2 * r;
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * ax + 2 * u * t * x1 + t * t * bx, u * u * ay + 2 * u * t * y1 + t * t * by, c1]); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function densify(pts, maxLen) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / maxLen));
    for (let k = 1; k <= n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), k === n ? b[2] : a[2]]);
  }
  return out;
}
// pts: [[r, y, colorHex], ...] bottom -> top
function lathe(pts, segs = 48) {
  const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1])), segs);
  const n = pts.length, cols = pts.map((p) => col(p[2] ?? 0xffffff));
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i <= segs; i++) for (let j = 0; j < n; j++) { const k = (i * n + j) * 3, c = cols[j]; arr[k] = c.r; arr[k + 1] = c.g; arr[k + 2] = c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  g.deleteAttribute("uv");
  return g;
}
function roundedCyl(r, h, b, segs = 28, color = 0xffffff) {
  const p = roundPts([[0, -h / 2, color], [r, -h / 2, color, b], [r, h / 2, color, b], [0, h / 2, color]], b, 4);
  return lathe(p, segs);
}
function starGeo(R, r, depth, bevel, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU + Math.PI / 2, rr = i % 2 ? r : R;
    i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: 4, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  g.deleteAttribute("uv");
  return smoothNormals(g);
}
function heartGeo(size, depth) {
  const s = new THREE.Shape();
  s.moveTo(25, 25); s.bezierCurveTo(25, 25, 20, 0, 0, 0); s.bezierCurveTo(-30, 0, -30, 35, -30, 35);
  s.bezierCurveTo(-30, 55, -10, 77, 25, 95); s.bezierCurveTo(60, 77, 80, 55, 80, 35);
  s.bezierCurveTo(80, 35, 80, 0, 50, 0); s.bezierCurveTo(35, 0, 25, 25, 25, 25);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth * 50 / size, bevelEnabled: true, bevelThickness: 9, bevelSize: 8, bevelSegments: 4, curveSegments: 10 });
  g.deleteAttribute("uv");
  g.computeBoundingBox();
  const bb = g.boundingBox, c = new THREE.Vector3(); bb.getCenter(c);
  g.translate(-c.x, -c.y, -c.z);
  g.scale(size / 55, -size / 55, size / 55);
  return smoothNormals(g);
}
function leafGeo(len, wid) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(len * 0.45, wid, len, 0); s.quadraticCurveTo(len * 0.45, -wid, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 8 });
  g.deleteAttribute("uv");
  return smoothNormals(g);
}
function deform(g, fn) {
  const P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); fn(v); P.setXYZ(i, v.x, v.y, v.z); }
  return smoothNormals(g);
}
const mixc = (a, b, t) => _cc.copy(a).lerp(b, clamp(t, 0, 1));

/* --------------------------------------------------------------- textures */
function canvasTex(size, draw) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const radial = (stops) => (x, s) => {
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, s, s);
};

/* ------------------------------------------------------------ island data */
const islandR = (a) => 4.78 + 0.09 * Math.sin(3 * a + 1.3) + 0.06 * Math.sin(5 * a + 0.4) + 0.03 * Math.sin(11 * a + 2.1);
const DRIPS = (() => { const r = rng(11), d = []; for (let i = 0; i < 24; i++) d.push([((i + r() * 0.7) / 24) * TAU, 0.09 + r() * 0.28, 0.035 + r() * 0.045]); return d; })();
function dripAt(a) {
  let m = 0.07;
  for (const [c, depth, w] of DRIPS) { const da = Math.atan2(Math.sin(a - c), Math.cos(a - c)); m = Math.max(m, depth * Math.exp(-(da * da) / (w * w))); }
  return m;
}
const mound = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
function groundH(x, z) {
  const r = Math.hypot(x, z);
  let h = 0.12 * (1 - Math.min(1, (r / 4.68) ** 2));
  h += mound(x, z, -0.4, -3.3, 1.05, 0.2) + mound(x, z, 3.3, -2.6, 0.95, 0.16) + mound(x, z, -3.5, 1.2, 0.85, 0.12) + mound(x, z, 3.75, 1.05, 0.75, 0.1) + mound(x, z, 1.65, 3.45, 0.95, 0.08) + mound(x, z, -2.35, 3.25, 0.75, 0.07);
  h += 0.018 * Math.sin(x * 3.1 + z * 1.7) * Math.sin(z * 2.3 - x * 0.7);
  return h;
}

function snowCapGeo() {
  const NS = 200, rho = 0.3;
  const pos = [], cols = [], idx = [];
  const cTop = col(PAL.snow), cEdge = col(PAL.snowCool), cUnder = col(PAL.snowUnder), tmp = new THREE.Color();
  let NP = 0;
  for (let j = 0; j <= NS; j++) {
    const a = ((j % NS) / NS) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const R = islandR(a), Ri = R - rho, d = dripAt(a);
    const pts = [];
    const NT = 30;
    for (let k = 0; k <= NT; k++) { const r = Ri * (k / NT); pts.push([r * ca, groundH(r * ca, r * sa), r * sa, 0]); }
    const hE = groundH(Ri * ca, Ri * sa);
    for (let k = 1; k <= 8; k++) { const f = (k / 8) * Math.PI / 2, r = Ri + rho * Math.sin(f); pts.push([r * ca, hE - rho * (1 - Math.cos(f)), r * sa, (k / 8) * 0.45]); }
    for (let k = 1; k <= 6; k++) { const u = k / 6, r = R - 0.03 * u; pts.push([r * ca, hE - rho - d * u, r * sa, 0.45 + u * 0.35]); }
    const yb = hE - rho - d, rb = 0.09;
    for (let k = 1; k <= 6; k++) { const ps = (k / 6) * Math.PI, r = R - 0.03 - rb + rb * Math.cos(ps); pts.push([r * ca, yb - rb * Math.sin(ps), r * sa, 0.85]); }
    pts.push([(R - 0.7) * ca, yb + 0.02, (R - 0.7) * sa, 1]);
    NP = pts.length;
    for (const p of pts) {
      pos.push(p[0], p[1], p[2]);
      if (p[3] < 0.45) tmp.copy(cTop).lerp(cEdge, p[3] / 0.45 * 0.6); else tmp.copy(cEdge).lerp(cUnder, (p[3] - 0.45) / 0.55);
      cols.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let j = 0; j < NS; j++) for (let k = 0; k < NP - 1; k++) {
    const a = j * NP + k, b = (j + 1) * NP + k, c = a + 1, d = b + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  return smoothNormals(g);
}

/* ------------------------------------------------------------- parts */
function firTierGeo(rb, h, phase, snowAmt, cLow, cHigh, scallops = 9) {
  let pts = [[0, 0.1, 0], [rb * 0.72, 0.02, 0], [rb, 0.08, 0, 0.09], [rb * 0.6, h * 0.42, 0, 0.3], [rb * 0.24, h * 0.8, 0, 0.2], [0, h, 0]];
  pts = densify(roundPts(pts, 0.1, 4), 0.08);
  const g = lathe(pts, 72);
  const P = g.attributes.position, C = g.attributes.color;
  const cl = col(cLow), ch = col(cHigh), cs = col(PAL.snow), tmp = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
    const w = sstep(h * 0.45, 0.0, y), sc = Math.sin(scallops * a + phase);
    const thr = h * (1 - snowAmt) + 0.07 * Math.sin(5 * a + phase * 2) + 0.03 * Math.sin(13 * a);
    const m = snowAmt > 0 ? sstep(thr - 0.035, thr + 0.035, y) : 0;
    const rr = r * (1 + 0.075 * sc * w) + 0.04 * m;
    const yy = y - 0.06 * (0.5 + 0.5 * sc) * w + 0.015 * m;
    P.setXYZ(i, r > 1e-5 ? (x / r) * rr : 0, yy, r > 1e-5 ? (z / r) * rr : 0);
    tmp.copy(cl).lerp(ch, clamp(y / h, 0, 1) * 0.85).lerp(cs, m);
    C.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  return smoothNormals(g);
}
const tierSurfaceR = (rb, h, y) => {
  if (y <= 0.08) return rb;
  if (y <= h * 0.42) return lerp(rb, rb * 0.6, (y - 0.08) / (h * 0.42 - 0.08));
  if (y <= h * 0.8) return lerp(rb * 0.6, rb * 0.24, (y - h * 0.42) / (h * 0.38));
  return lerp(rb * 0.24, 0, (y - h * 0.8) / (h * 0.2));
};

function addFir(K, x, z, s, phase) {
  const y = groundH(x, z);
  K.push(T(x, y, z, 0, phase, 0, s));
  K.add("clay", roundedCyl(0.11, 0.3, 0.04, 12), PAL.woodDark, T(0, 0.12, 0));
  const tiers = [[0.62, 0.8, 0.2], [0.48, 0.72, 0.62], [0.33, 0.62, 1.0]];
  tiers.forEach(([rb, h, y0], i) => K.add("clay", firTierGeo(rb, h, phase + i * 1.7, 0.45 + i * 0.1, PAL.firDeep, PAL.fir, 7), null, T(0, y0, 0)));
  K.add("clay", blob(0.07, 0.07, 0.07, 2, 10, 8), PAL.snow, T(0, 1.62, 0));
  K.add("clay", blob(0.6, 0.12, 0.6, 2.2, 18, 10), PAL.snow, T(0, 0.02, 0));
  K.pop();
}

function addFenceArc(K, r, a0, a1, rnd) {
  const n = Math.max(2, Math.round((Math.abs(a1 - a0) * r) / 0.34));
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n), x = Math.cos(a) * r, z = Math.sin(a) * r, y = groundH(x, z) - 0.03;
    const yaw = Math.PI / 2 - a;
    K.push(T(x, y, z, 0, yaw, (rnd() - 0.5) * 0.08));
    K.add("clay", roundedBox(0.11, 0.56, 0.07, 0.035, 2), PAL.woodLight, T(0, 0.28, 0));
    K.add("clay", blob(0.075, 0.055, 0.06, 2, 10, 8), PAL.snow, T(0, 0.58, 0));
    K.pop();
    if (prev) {
      const mx = (prev.x + x) / 2, mz = (prev.z + z) / 2, my = (prev.y + y) / 2, L = Math.hypot(x - prev.x, z - prev.z);
      const ry = Math.atan2(-(z - prev.z), x - prev.x);
      for (const hh of [0.18, 0.4]) K.add("clay", roundedBox(L + 0.02, 0.06, 0.045, 0.02, 2), PAL.wood, T(mx, my + hh, mz, 0, ry, 0));
      K.add("clay", roundedBox(L * 0.9, 0.04, 0.06, 0.02, 2), PAL.snow, T(mx, my + 0.45, mz, 0, ry, 0));
    }
    prev = { x, y, z };
  }
}

function addRock(K, x, z, s, rot) {
  const y = groundH(x, z);
  K.push(T(x, y, z, 0, rot, 0, s));
  K.add("clay", blob(0.32, 0.2, 0.26, 2.3, 16, 10), PAL.stone, T(0, 0.08, 0, 0.1, 0, 0.1));
  K.add("clay", blob(0.27, 0.08, 0.22, 2.2, 16, 8), PAL.snow, T(0.02, 0.24, 0, 0.1, 0, 0.1));
  K.pop();
}

/* window w/ frame, layered hearth glow pane, sill box (local +z facing) */
function addWindow(K, w, h) {
  const cCore = col(0xfff4c8), cMid = col(0xffcb72), cEdge = col(0xff9c3e);
  K.add("glow", roundedBox(w, h, 0.04, 0.03, 2), (p) => {
    const dx = p.x / (w * 0.5), dy = (p.y + h * 0.14) / (h * 0.65);
    const d = clamp(Math.hypot(dx * 0.85, dy), 0, 1);
    return d < 0.55 ? _cc.copy(cCore).lerp(cMid, d / 0.55) : _cc.copy(cMid).lerp(cEdge, (d - 0.55) / 0.45);
  }, T(0, 0, 0));
  const fc = PAL.cream, t = 0.068;
  K.add("clay", roundedBox(w + t * 2, t, 0.095, 0.03, 2), fc, T(0, h / 2 + t / 2, 0.022));
  K.add("clay", roundedBox(w + t * 2, t, 0.095, 0.03, 2), fc, T(0, -h / 2 - t / 2, 0.022));
  K.add("clay", roundedBox(t, h, 0.095, 0.03, 2), fc, T(-w / 2 - t / 2, 0, 0.022));
  K.add("clay", roundedBox(t, h, 0.095, 0.03, 2), fc, T(w / 2 + t / 2, 0, 0.022));
  K.add("clay", roundedBox(0.032, h, 0.052, 0.015, 2), fc, T(0, 0, 0.032));
  K.add("clay", roundedBox(w, 0.032, 0.052, 0.015, 2), fc, T(0, 0.03, 0.032));
  // flower box with snow and berries
  K.add("clay", roundedBox(w + 0.2, 0.11, 0.16, 0.04, 2), PAL.tealDeep, T(0, -h / 2 - 0.12, 0.08));
  K.add("clay", roundedBox(w + 0.22, 0.06, 0.18, 0.03, 2), PAL.snow, T(0, -h / 2 - 0.05, 0.08));
  for (let i = 0; i < 3; i++) K.add("gloss", blob(0.03, 0.03, 0.03, 2, 8, 6), PAL.berry, T(-w * 0.3 + i * w * 0.3, -h / 2 - 0.01, 0.12));
  // shutters
  K.add("clay", roundedBox(0.12, h + 0.06, 0.04, 0.03, 2), PAL.teal, T(-w / 2 - 0.15, 0, 0.0));
  K.add("clay", roundedBox(0.12, h + 0.06, 0.04, 0.03, 2), PAL.teal, T(w / 2 + 0.15, 0, 0.0));
  // little snow on top
  K.add("clay", blob(w / 2 + 0.1, 0.05, 0.07, 2.4, 14, 8), PAL.snow, T(0, h / 2 + 0.1, 0.04));
}

function buildHouse(K, lightsOut, rnd) {
  const W = 2.3, D = 1.8, H0 = 0.28, H1 = 1.94, ridge = 0.97, alpha = Math.atan2(ridge, W / 2);
  K.add("clay", roundedBox(W + 0.25, 0.34, D + 0.25, 0.1), PAL.stone, T(0, 0.12, 0));
  K.add("clay", roundedBox(W, H1 - H0, D, 0.08), PAL.red, T(0, (H0 + H1) / 2, 0));
  // siding lines
  for (let y = H0 + 0.2; y < H1 - 0.05; y += 0.17) {
    K.add("clay", roundedBox(W - 0.1, 0.025, 0.02, 0.01, 1), PAL.redDeep, T(0, y, D / 2 + 0.004));
    K.add("clay", roundedBox(W - 0.1, 0.025, 0.02, 0.01, 1), PAL.redDeep, T(0, y, -D / 2 - 0.004));
    K.add("clay", roundedBox(0.02, 0.025, D - 0.1, 0.01, 1), PAL.redDeep, T(W / 2 + 0.004, y, 0));
    K.add("clay", roundedBox(0.02, 0.025, D - 0.1, 0.01, 1), PAL.redDeep, T(-W / 2 - 0.004, y, 0));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.add("clay", roundedBox(0.17, H1 - H0 + 0.04, 0.17, 0.05, 2), PAL.cream, T(sx * W / 2, (H0 + H1) / 2, sz * D / 2));
  // striped band under eaves
  for (let i = 0; i < 12; i++) {
    const x = -W / 2 + 0.1 + i * ((W - 0.2) / 11);
    K.add("clay", roundedBox(0.16, 0.12, 0.05, 0.025, 2), i % 2 ? PAL.cream : PAL.berry, T(x, H1 - 0.06, D / 2 + 0.03));
  }
  // gable prism
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(0, ridge); sh.closePath();
  const prism = new THREE.ExtrudeGeometry(sh, { depth: D - 0.02, bevelEnabled: false }); prism.translate(0, 0, -(D - 0.02) / 2);
  K.add("clay", prism, PAL.red, T(0, H1, 0));
  // gable trim: cream boards
  const L = (W / 2 + 0.34) / Math.cos(alpha);
  for (const s of [-1, 1]) {
    const cx = s * (W / 2 + 0.34) / 2, cy = H1 + ridge - ((W / 2 + 0.34) / 2) * Math.tan(alpha);
    // roof slab
    const nx = s * Math.sin(alpha), ny = Math.cos(alpha);
    K.add("clay", roundedBox(L, 0.13, D + 0.5, 0.05), PAL.roof, T(cx + nx * 0.07, cy + ny * 0.07, 0, 0, 0, -s * alpha));
    // thick snow
    K.add("clay", roundedBox(L - 0.02, 0.24, D + 0.56, 0.11, 3), (p) => mixc(col(PAL.snow), col(PAL.snowCool), p.y < 0 ? 0.6 : 0), T(cx + nx * 0.22, cy + ny * 0.22, 0, 0, 0, -s * alpha));
    // eave drips + icicles
    const ex = s * (W / 2 + 0.36), ey = H1 + ridge - (W / 2 + 0.36) * Math.tan(alpha);
    for (let z = -(D + 0.5) / 2; z <= (D + 0.5) / 2 + 1e-3; z += 0.16) {
      const rr = 0.08 + rnd() * 0.05;
      K.add("clay", blob(rr, rr * 1.1, rr, 2, 10, 8), PAL.snow, T(ex + s * 0.02, ey + 0.08 - rr * 0.5, z));
      if (rnd() < 0.55) K.add("gloss", new THREE.ConeGeometry(0.035, 0.12 + rnd() * 0.22, 6), PAL.ice, T(ex - s * 0.02, ey - 0.1 - rnd() * 0.04, z + 0.06, Math.PI));
    }
    // garland along the front gable edge
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const t = i / n, gx = lerp(s * (W / 2 + 0.3), 0, t), gy = lerp(H1 + ridge - (W / 2 + 0.3) * Math.tan(alpha), H1 + ridge, t) - 0.12;
      K.add("clay", blob(0.085, 0.075, 0.075, 2, 10, 8), i % 2 ? PAL.fir : PAL.firDeep, T(gx, gy, D / 2 + 0.3, rnd(), rnd(), rnd()));
      if (i % 2 === 0 && i < n) lightsOut.push({ p: K.pt(gx, gy - 0.07, D / 2 + 0.38), c: [PAL.amber, 0xff8fb5, 0x9fe0ff, 0xfff1c9][(i / 2) % 4] });
    }
  }
  // ridge snow
  K.add("clay", blob(0.2, 0.15, (D + 0.6) / 2, 2.6, 18, 12), PAL.snow, T(0, H1 + ridge + 0.2, 0));
  // bows at garland ends + ridge
  const bow = (x, y, z, s = 1) => {
    K.add("gloss", new THREE.TorusGeometry(0.07 * s, 0.03 * s, 8, 14), PAL.berry, T(x - 0.07 * s, y, z, 0, 0, 0.5, 1, 0.75, 1));
    K.add("gloss", new THREE.TorusGeometry(0.07 * s, 0.03 * s, 8, 14), PAL.berry, T(x + 0.07 * s, y, z, 0, 0, -0.5, 1, 0.75, 1));
    K.add("gloss", blob(0.045 * s, 0.045 * s, 0.04 * s, 2, 10, 8), PAL.berry, T(x, y, z + 0.01));
    K.add("gloss", roundedBox(0.05 * s, 0.16 * s, 0.025, 0.012, 1), PAL.berry, T(x - 0.04 * s, y - 0.1 * s, z, 0, 0, -0.3));
    K.add("gloss", roundedBox(0.05 * s, 0.16 * s, 0.025, 0.012, 1), PAL.berry, T(x + 0.04 * s, y - 0.1 * s, z, 0, 0, 0.3));
  };
  bow(0, H1 + ridge - 0.12, D / 2 + 0.4, 1.3);
  // chimney
  const chx = 0.62, chz = -0.35, chy = H1 + ridge - chx * Math.tan(alpha) + 0.35;
  K.add("clay", roundedBox(0.38, 1.0, 0.38, 0.05), PAL.brick, T(chx, chy + 0.1, chz));
  for (let k = 0; k < 4; k++) K.add("clay", roundedBox(0.4, 0.02, 0.4, 0.01, 1), 0x8e4238, T(chx, chy + 0.25 + k * 0.13, chz));
  K.add("clay", roundedBox(0.5, 0.12, 0.5, 0.04), PAL.cream, T(chx, chy + 0.64, chz));
  K.add("clay", blob(0.27, 0.08, 0.27, 2.6, 14, 8), PAL.snow, T(chx, chy + 0.72, chz));
  const smokeAt = K.pt(chx, chy + 0.8, chz);
  // front facade: door (arched), frame, knob, wreath
  const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; };
  const ex = (s, d, b) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 16 }); g.deleteAttribute("uv"); return smoothNormals(g); };
  K.add("clay", ex(arch(0.74, 1.12), 0.04, 0.03), PAL.cream, T(0, H0, D / 2));
  K.add("clay", ex(arch(0.56, 0.98), 0.05, 0.025), PAL.teal, T(0, H0, D / 2 + 0.04));
  K.add("clay", roundedBox(0.18, 0.28, 0.03, 0.03, 2), PAL.tealDeep, T(-0.12, H0 + 0.3, D / 2 + 0.12));
  K.add("clay", roundedBox(0.18, 0.28, 0.03, 0.03, 2), PAL.tealDeep, T(0.12, H0 + 0.3, D / 2 + 0.12));
  K.add("glow", new THREE.CircleGeometry(0.12, 20, 0, Math.PI), 0xffd27e, T(0, H0 + 0.72, D / 2 + 0.115));
  K.add("gold", blob(0.04, 0.04, 0.04, 2, 10, 8), PAL.gold, T(0.2, H0 + 0.48, D / 2 + 0.14));
  K.add("gold", roundedBox(0.2, 0.05, 0.02, 0.015, 1), PAL.gold, T(0, H0 + 0.55, D / 2 + 0.125)); // mail slot
  // wreath
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; K.add("clay", blob(0.06, 0.06, 0.05, 2, 8, 6), i % 2 ? PAL.fir : PAL.firDeep, T(Math.cos(a) * 0.13, H0 + 0.78 + Math.sin(a) * 0.13, D / 2 + 0.16)); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; K.add("gloss", blob(0.025, 0.025, 0.025, 2, 8, 6), PAL.berry, T(Math.cos(a) * 0.15, H0 + 0.78 + Math.sin(a) * 0.15, D / 2 + 0.21)); }
  bow(0, H0 + 0.66, D / 2 + 0.2, 0.7);
  // striped awning over door
  for (let i = 0; i < 7; i++) {
    const x = -0.45 + i * 0.15;
    K.add("clay", roundedBox(0.15, 0.04, 0.42, 0.02, 2), i % 2 ? PAL.cream : PAL.red, T(x, H0 + 1.3, D / 2 + 0.2, -0.42));
    K.add("clay", blob(0.075, 0.05, 0.03, 2, 10, 6), i % 2 ? PAL.cream : PAL.red, T(x, H0 + 1.2, D / 2 + 0.4));
  }
  K.add("clay", roundedBox(1.08, 0.08, 0.44, 0.04, 2), PAL.snow, T(0, H0 + 1.36, D / 2 + 0.2, -0.42));
  // windows
  for (const sx of [-1, 1]) { K.push(T(sx * 0.74, 1.08, D / 2 + 0.03)); addWindow(K, 0.42, 0.5); K.pop(); }
  for (const sx of [-1, 1]) { K.push(T(sx * (W / 2 + 0.03), 1.08, 0, 0, sx * Math.PI / 2)); addWindow(K, 0.48, 0.5); K.pop(); }
  K.push(T(0, 1.08, -D / 2 - 0.03, 0, Math.PI)); addWindow(K, 0.48, 0.5); K.pop();
  // envelope emblem medallion in the gable
  K.push(T(0, H1 + 0.38, D / 2 + 0.02));
  K.add("clay", roundedCyl(0.27, 0.06, 0.025, 28), PAL.cream, T(0, 0, 0.03, Math.PI / 2));
  K.add("gold", new THREE.TorusGeometry(0.27, 0.035, 10, 36), PAL.gold, T(0, 0, 0.06));
  K.add("clay", roundedBox(0.3, 0.2, 0.04, 0.03, 2), PAL.mailRed, T(0, 0, 0.08));
  K.add("clay", roundedBox(0.2, 0.03, 0.02, 0.012, 1), PAL.cream, T(-0.07, 0.03, 0.105, 0, 0, -0.55));
  K.add("clay", roundedBox(0.2, 0.03, 0.02, 0.012, 1), PAL.cream, T(0.07, 0.03, 0.105, 0, 0, 0.55));
  K.add("gold", blob(0.035, 0.035, 0.02, 2, 10, 6), PAL.gold, T(0, -0.02, 0.11));
  K.pop();
  // porch step + lantern + parcels
  K.add("clay", roundedBox(0.95, 0.14, 0.4, 0.05), PAL.stone, T(0, 0.07, D / 2 + 0.3));
  K.add("clay", roundedBox(0.95, 0.05, 0.3, 0.025), PAL.snow, T(0, 0.15, D / 2 + 0.33));
  K.push(T(0.48, H0 + 0.95, D / 2 + 0.07));
  K.add("clay", roundedBox(0.04, 0.04, 0.14, 0.015, 1), PAL.ink, T(0, 0.1, 0));
  K.add("glow", roundedBox(0.11, 0.15, 0.11, 0.03, 2), 0xffd27e, T(0, 0, 0.12));
  K.add("clay", new THREE.ConeGeometry(0.1, 0.08, 4), PAL.ink, T(0, 0.12, 0.12, 0, Math.PI / 4));
  K.add("clay", blob(0.07, 0.03, 0.07, 2, 8, 6), PAL.snow, T(0, 0.16, 0.12));
  K.pop();
  const parcel = (x, z, w, h, d, ry, c) => {
    K.push(T(x, h / 2, z, 0, ry));
    K.add("clay", roundedBox(w, h, d, 0.04, 2), c);
    K.add("clay", roundedBox(w + 0.01, h + 0.01, 0.04, 0.015, 1), PAL.cream);
    K.add("clay", roundedBox(0.04, h + 0.01, d + 0.01, 0.015, 1), PAL.cream);
    K.add("clay", blob(w / 2 - 0.02, 0.03, d / 2 - 0.02, 2.4, 10, 6), PAL.snow, T(0, h / 2 + 0.015, 0));
    K.pop();
  };
  parcel(-0.75, D / 2 + 0.42, 0.34, 0.26, 0.3, 0.3, 0xc9935f);
  parcel(-0.72, D / 2 + 0.42, 0.22, 0.18, 0.2, -0.2, 0xd7a774);
  K.layers.clay[K.layers.clay.length - 1].translate(0, 0.27, 0);
  K.layers.clay[K.layers.clay.length - 2].translate(0, 0.27, 0);
  K.layers.clay[K.layers.clay.length - 3].translate(0, 0.27, 0);
  K.layers.clay[K.layers.clay.length - 4].translate(0, 0.27, 0);
  // snow drifts around foundation
  for (const [x, z, s] of [[-1.3, 0.95, 0.35], [1.3, 0.95, 0.3], [-1.3, -0.9, 0.4], [1.25, -0.95, 0.32], [-1.3, 0.1, 0.25], [1.32, 0.2, 0.22]]) K.add("clay", blob(s, s * 0.5, s, 2.2, 14, 10), PAL.snow, T(x, 0.02, z));
  return { smokeAt };
}

/* ------------------------------------------------------------ main tree */
const TREE_TIERS = [[1.48, 1.38, 0.36], [1.18, 1.24, 1.06], [0.89, 1.1, 1.72], [0.6, 0.98, 2.34]]; // rb, h, y0
function buildTree(lights) {
  const K = new Kit();
  K.add("clay", roundedCyl(0.21, 0.52, 0.06, 16), PAL.woodDark, T(0, 0.26, 0));
  K.add("clay", blob(1.1, 0.16, 1.1, 2.2, 24, 12), PAL.snow, T(0, 0.04, 0));
  const bc = [PAL.berry, 0xf7ca62, PAL.ice, 0xfff6e6, PAL.pink, PAL.tealLight];
  const lc = [PAL.amber, 0xff8ab6, 0x9ce8ff, 0xfff4d2, 0x8ef3dc];
  const miniStar = starGeo(0.085, 0.04, 0.025, 0.018);
  TREE_TIERS.forEach(([rb, h, y0], i) => {
    K.add("clay", firTierGeo(rb, h, i * 1.3, i === 3 ? 0.5 : 0.34, PAL.firDeep, PAL.firLight, 9 - i), null, T(0, y0, 0));
    // baubles
    const nb = [9, 8, 6, 4][i];
    for (let k = 0; k < nb; k++) {
      const a = (k / nb) * TAU + i * 0.7, yy = 0.14 + (k % 2) * 0.05, r = tierSurfaceR(rb, h, yy) + 0.065, br = 0.095 + (i < 2 ? 0.024 : 0) - (k % 3) * 0.008;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, c = bc[(k + i * 2) % bc.length];
      K.add("gloss", new THREE.SphereGeometry(br, 16, 12), c, T(x, y0 + yy - 0.05, z));
      K.add("gold", new THREE.CylinderGeometry(br * 0.34, br * 0.34, 0.042, 8), PAL.gold, T(x, y0 + yy - 0.05 + br, z));
    }
    // delicate gold star accents (2 per lower/mid tier, tasteful and uncluttered)
    if (i < 2) {
      for (let k = 0; k < 2; k++) {
        const a = 0.7 + k * Math.PI + i * 1.25, yy = h * 0.42, r = tierSurfaceR(rb, h, yy) + 0.07;
        K.add("gold", miniStar, 0xf8cf68, T(Math.cos(a) * r, y0 + yy, Math.sin(a) * r, 0, Math.PI / 2 - a));
      }
    }
    // gold bead garland (draped swags)
    const nbead = Math.round(rb * 44);
    for (let k = 0; k <= nbead; k++) {
      const t = k / nbead, a = t * TAU + i * 2.1 + 0.6, yy = 0.28 + 0.11 * Math.abs(Math.sin(t * Math.PI * 5)) - 0.1 + h * 0.12;
      const r = tierSurfaceR(rb, h, yy) + 0.038;
      K.add("gold", new THREE.SphereGeometry(0.034, 8, 6), PAL.gold, T(Math.cos(a) * r, y0 + yy, Math.sin(a) * r));
    }
    // light string
    const nl = [16, 13, 10, 7][i];
    for (let k = 0; k < nl; k++) {
      const t = (k + 0.5) / nl, a = t * TAU + i * 0.9, yy = 0.15 + t * h * 0.42;
      const r = tierSurfaceR(rb, h, yy) + 0.048;
      lights.push({ p: new THREE.Vector3(Math.cos(a) * r, y0 + yy, Math.sin(a) * r), c: lc[(k + i) % lc.length] });
    }
  });
  // star mount
  K.add("gold", roundedCyl(0.052, 0.24, 0.02, 10), PAL.gold, T(0, 3.34, 0));
  return K;
}

/* -------------------------------------------------------------- mailbox */
function buildMailbox() {
  const K = new Kit();
  K.add("clay", blob(0.34, 0.1, 0.34, 2.2, 14, 8), PAL.snow, T(0, 0.03, 0));
  K.add("clay", roundedCyl(0.075, 1.0, 0.03, 14), PAL.tealDeep, T(0, 0.5, 0));
  K.add("clay", roundedBox(0.32, 0.06, 0.5, 0.025, 2), PAL.tealDeep, T(0, 0.98, 0));
  const body = blob(0.3, 0.29, 0.46, 3.0, 28, 18);
  deform(body, (v) => { if (v.y < -0.05) v.y = -0.05 + (v.y + 0.05) * 0.75; });
  K.add("clay", body, (p, n) => mixc(col(PAL.mailRed), col(PAL.redDeep), sstep(0.2, -0.8, n.y) * 0.5), T(0, 1.27, 0));
  // front door plate & handle
  K.add("clay", roundedBox(0.5, 0.44, 0.05, 0.12, 3), PAL.redDeep, T(0, 1.27, 0.44));
  K.add("gold", roundedBox(0.12, 0.04, 0.05, 0.02, 2), PAL.gold, T(0, 1.18, 0.48));
  // gold band + post-horn-ish ring emblem on side
  K.add("gold", new THREE.TorusGeometry(0.08, 0.02, 8, 20), PAL.gold, T(-0.305, 1.28, 0.02, 0, Math.PI / 2));
  K.add("gold", blob(0.03, 0.03, 0.03), PAL.gold, T(-0.31, 1.28, 0.02));
  // flag (raised)
  K.add("clay", roundedBox(0.04, 0.42, 0.04, 0.015, 1), PAL.gold, T(0.33, 1.42, -0.1));
  K.add("clay", roundedBox(0.03, 0.16, 0.2, 0.03, 2), PAL.berry, T(0.33, 1.58, -0.0));
  // snow cap with drips
  K.add("clay", blob(0.31, 0.09, 0.47, 2.6, 22, 12), PAL.snow, T(0, 1.55, 0));
  for (let i = 0; i < 7; i++) K.add("clay", blob(0.05, 0.07, 0.05, 2, 8, 6), PAL.snow, T(i % 2 ? 0.27 : -0.27, 1.48, -0.36 + i * 0.12));
  // tiny garland on post
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; K.add("clay", blob(0.045, 0.045, 0.04, 2, 8, 6), i % 2 ? PAL.fir : PAL.firDeep, T(Math.cos(a) * 0.09, 0.72 + Math.sin(a * 1) * 0.0, Math.sin(a) * 0.09)); }
  K.add("gloss", blob(0.04, 0.04, 0.035), PAL.berry, T(0, 0.72, 0.12));
  return K;
}
function buildLetter() {
  const K = new Kit();
  K.add("clay", roundedBox(0.38, 0.26, 0.025, 0.02, 2), PAL.cream);
  K.add("clay", roundedBox(0.24, 0.025, 0.02, 0.01, 1), PAL.creamDeep, T(-0.085, 0.045, 0.014, 0, 0, -0.5));
  K.add("clay", roundedBox(0.24, 0.025, 0.02, 0.01, 1), PAL.creamDeep, T(0.085, 0.045, 0.014, 0, 0, 0.5));
  K.add("gloss", heartGeo(0.075, 0.02), PAL.berry, T(0, -0.01, 0.025));
  return K;
}

/* ---------------------------------------------------------------- gifts */
function buildGifts() {
  const K = new Kit();
  const box = (x, y, z, w, h, d, ry, c, rc) => {
    K.push(T(x, y, z, 0, ry));
    K.add("clay", roundedBox(w, h, d, 0.07, 3), c, T(0, h / 2, 0));
    K.add("clay", roundedBox(w + 0.04, 0.1, d + 0.04, 0.05, 2), c, T(0, h - 0.04, 0)); // lid
    K.add("ribbon", roundedBox(w + 0.06, h + 0.03, 0.09, 0.03, 2), rc, T(0, h / 2 + 0.005, 0));
    K.add("ribbon", roundedBox(0.09, h + 0.03, d + 0.06, 0.03, 2), rc, T(0, h / 2 + 0.005, 0));
    const bs = Math.min(w, d) * 0.9;
    K.add("ribbon", new THREE.TorusGeometry(0.11 * bs, 0.045 * bs, 10, 18), rc, T(-0.11 * bs, h + 0.07 * bs, 0, 0, 0.3, 0.6, 1, 0.8, 1));
    K.add("ribbon", new THREE.TorusGeometry(0.11 * bs, 0.045 * bs, 10, 18), rc, T(0.11 * bs, h + 0.07 * bs, 0, 0, -0.3, -0.6, 1, 0.8, 1));
    K.add("ribbon", blob(0.06 * bs, 0.06 * bs, 0.06 * bs, 2, 10, 8), rc, T(0, h + 0.04, 0));
    K.add("clay", blob(w / 2 - 0.05, 0.035, d / 2 - 0.05, 2.6, 12, 6), PAL.snow, T(w * 0.15, h + 0.02, d * 0.15));
    K.pop();
  };
  K.add("clay", blob(0.9, 0.1, 0.8, 2.2, 18, 8), PAL.snow, T(0, 0.02, 0));
  box(0, 0, 0, 0.78, 0.7, 0.72, 0.1, PAL.ice, PAL.berry);
  box(0.02, 0.7, 0.02, 0.48, 0.42, 0.46, -0.45, PAL.pink, PAL.gold);
  box(0.66, 0, 0.32, 0.42, 0.56, 0.42, 0.5, PAL.cream, PAL.teal);
  box(-0.36, 0, 0.62, 0.3, 0.28, 0.3, -0.3, PAL.lavender, PAL.cream);
  // hat box
  K.push(T(-0.68, 0, 0.0));
  K.add("clay", roundedCyl(0.27, 0.36, 0.05, 28), PAL.teal, T(0, 0.18, 0));
  K.add("clay", roundedCyl(0.29, 0.09, 0.04, 28), PAL.tealDeep, T(0, 0.34, 0));
  K.add("ribbon", roundedCyl(0.282, 0.07, 0.02, 28), PAL.pink, T(0, 0.17, 0));
  K.add("clay", blob(0.24, 0.04, 0.24, 2.4, 14, 6), PAL.snow, T(0, 0.4, 0));
  K.pop();
  return K;
}

/* -------------------------------------------------------------- lamp */
function buildLamp(K, rnd) {
  const p = roundPts([[0, 0, PAL.ink], [0.2, 0, PAL.ink, 0.04], [0.19, 0.12, PAL.ink, 0.04], [0.09, 0.22, PAL.ink, 0.03], [0.055, 0.4, PAL.ink], [0.05, 1.9, PAL.ink], [0.09, 1.95, PAL.ink, 0.02], [0.1, 2.02, PAL.ink, 0.02], [0, 2.02, PAL.ink]], 0.05, 3);
  K.add("clay", lathe(p, 18), null);
  K.add("gold", new THREE.TorusGeometry(0.07, 0.022, 8, 18), PAL.gold, T(0, 0.45, 0, Math.PI / 2));
  K.add("gold", new THREE.TorusGeometry(0.065, 0.02, 8, 18), PAL.gold, T(0, 1.75, 0, Math.PI / 2));
  // lantern
  K.add("glow", roundedBox(0.26, 0.34, 0.26, 0.06, 2), (p) => {
    const d = clamp(Math.hypot(p.x / 0.14, (p.y + 0.03) / 0.18), 0, 1);
    return mixc(col(0xfffbe2), col(0xffa94a), d * 0.88);
  }, T(0, 2.22, 0));
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) K.add("clay", roundedBox(0.035, 0.38, 0.035, 0.012, 1), PAL.ink, T(x * 0.13, 2.22, z * 0.13));
  K.add("clay", roundedBox(0.34, 0.05, 0.34, 0.02, 2), PAL.ink, T(0, 2.04, 0));
  const roof = roundPts([[0, 2.4, PAL.ink], [0.25, 2.4, PAL.ink, 0.03], [0.06, 2.6, PAL.ink, 0.03], [0, 2.64, PAL.ink]], 0.03, 3);
  K.add("clay", lathe(roof, 4), null, T(0, 0, 0, 0, Math.PI / 4));
  K.add("gold", blob(0.05, 0.05, 0.05), PAL.gold, T(0, 2.7, 0));
  K.add("clay", blob(0.22, 0.07, 0.22, 2.2, 14, 8), PAL.snow, T(0, 2.48, 0));
  // wreath on post
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; K.add("clay", blob(0.06, 0.06, 0.05, 2, 8, 6), i % 2 ? PAL.fir : PAL.firDeep, T(Math.cos(a) * 0.15, 1.25 + Math.sin(a) * 0.15, 0.08, rnd(), rnd(), rnd())); }
  K.add("gloss", new THREE.TorusGeometry(0.06, 0.025, 8, 14), PAL.berry, T(-0.06, 1.12, 0.14, 0, 0, 0.5, 1, 0.75, 1));
  K.add("gloss", new THREE.TorusGeometry(0.06, 0.025, 8, 14), PAL.berry, T(0.06, 1.12, 0.14, 0, 0, -0.5, 1, 0.75, 1));
  K.add("gloss", blob(0.035, 0.035, 0.03), PAL.berry, T(0, 1.12, 0.16));
  K.add("clay", blob(0.3, 0.09, 0.3, 2.2, 14, 8), PAL.snow, T(0, 0.02, 0));
}

/* ------------------------------------------------------------ capybara */
function buildCapybara(mats) {
  const cFur = col(PAL.capy), cLight = col(PAL.capyLight), cDark = col(PAL.capyDark);
  const cMuz = col(PAL.muzzle), cMuzE = col(PAL.muzzleEdge), cNose = col(PAL.nose), cNoseHi = col(PAL.noseHi);
  const furFn = (p, n) => { _cc.copy(cFur); _cc.lerp(cLight, sstep(0.05, 0.9, n.z) * sstep(0.65, -0.45, n.y) * 0.72); _cc.lerp(cDark, sstep(0.48, 1.0, n.y) * 0.28); return _cc; };
  const group = new THREE.Group();
  const bodyG = new THREE.Group(); group.add(bodyG);
  // body (preserve core chunky cinnamon loaf proportions + gentle asymmetric paw stance)
  const KB = new Kit();
  const torso = blob(0.68, 0.6, 0.78, 2.25, 44, 30);
  deform(torso, (v) => {
    const tz = clamp((v.z / 0.78 + 1) / 2, 0, 1);
    v.x *= lerp(1.08, 0.86, tz);
    v.y = v.y * lerp(0.95, 1.12, tz) + tz * tz * 0.28;
    if (v.y < -0.42) v.y = -0.42 + (v.y + 0.42) * 0.25;
  });
  KB.add("fur", torso, furFn, T(0, 0.55, 0));
  for (const s of [-1, 1]) {
    const fwd = s === 1 ? 0.05 : -0.02;
    const pawYaw = s === 1 ? -0.14 : 0.08;
    KB.add("fur", blob(0.3, 0.32, 0.38, 2.1, 20, 14), furFn, T(s * 0.44, 0.34, -0.26));
    KB.add("fur", blob(0.132, 0.22, 0.145, 2.2, 14, 10), furFn, T(s * 0.25, 0.2, 0.5 + fwd * 0.6));
    KB.add("fur", blob(0.142, 0.075, 0.175, 2.3, 14, 8), PAL.capyDark, T(s * 0.26, 0.055, 0.6 + fwd, 0, pawYaw));
    KB.add("fur", blob(0.15, 0.075, 0.26, 2.3, 14, 8), PAL.capyDark, T(s * 0.52, 0.055, -0.02, 0, s * -0.25));
    for (let k = -1; k <= 1; k++) {
      KB.add("fur", blob(0.04, 0.035, 0.04, 2, 8, 6), 0x7b4425, T(s * 0.26 + k * 0.072, 0.04, 0.75 + fwd));
      KB.add("fur", blob(0.04, 0.035, 0.04, 2, 8, 6), 0x7b4425, T(s * 0.52 + k * 0.075 - s * 0.06, 0.04, 0.23));
    }
  }
  // chunky knit scarf ring
  {
    const R = 0.47, r = 0.155, g = new THREE.TorusGeometry(R, r, 16, 72);
    const P = g.attributes.position, arr = new Float32Array(P.count * 3);
    const c1 = col(PAL.berry), c2 = col(PAL.pink), c3 = col(PAL.cream);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), th = Math.atan2(y, x), cx = Math.cos(th) * R, cy = Math.sin(th) * R;
      const ox = x - cx, oy = y - cy, rad = ox * Math.cos(th) + oy * Math.sin(th), ph = Math.atan2(z, rad);
      const rib = 1 + 0.08 * Math.cos(ph * 8) + 0.032 * Math.cos(th * 60);
      P.setXYZ(i, cx + ox * rib, cy + oy * rib, z * rib);
      const f = ((th + Math.PI) / (TAU / 12)) % 1, band = Math.floor((th + Math.PI) / (TAU / 12)) % 2;
      const c = f < 0.15 ? c3 : band ? c2 : c1;
      arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    smoothNormals(g);
    KB.add("fur", g, null, T(0, 1.02, 0.3, Math.PI / 2 + 0.31, 0, 0.04, 1, 1, 1));
  }
  const body = KB.mesh("fur", mats.fur);
  bodyG.add(body);
  // scarf tails (pivot at chunky knot)
  const tails = new THREE.Group(); tails.position.set(-0.37, 0.99, 0.58); bodyG.add(tails);
  {
    const KT = new Kit();
    const stripeFn = (p) => (Math.floor((p.y + 1) / 0.1) % 2 ? col(PAL.pink) : col(PAL.berry));
    KT.add("fur", blob(0.12, 0.105, 0.105, 2.2, 14, 10), PAL.berry, T(0, 0, 0));
    for (const [ox, rz, len, rx] of [[0.035, 0.14, 0.54, -0.32], [-0.11, -0.24, 0.45, -0.18]]) {
      KT.push(T(ox, -0.02, 0.02, rx, 0, rz));
      KT.add("fur", roundedBox(0.205, len, 0.082, 0.036, 2), stripeFn, T(0, -len / 2, 0));
      for (let k = 0; k < 4; k++) KT.add("fur", roundedCyl(0.018, 0.095, 0.008, 6), PAL.cream, T(-0.075 + k * 0.05, -len - 0.045, 0));
      KT.pop();
    }
    const m = KT.mesh("fur", mats.fur); tails.add(m);
  }
  // head (endearing rounded face, soft cream snout, low tiny pink-brown nose, gentle smile, warm blush)
  const headG = new THREE.Group(); headG.position.set(0, 1.16, 0.39); bodyG.add(headG);
  const HC = [0, 0.16, 0.08];
  const KH = new Kit();
  KH.push(T(HC[0], HC[1], HC[2]));
  const headFn = (p, n) => { _cc.copy(cFur); _cc.lerp(cDark, sstep(0.55, 1.0, n.y) * 0.24); _cc.lerp(cLight, sstep(0.25, -0.75, n.y) * 0.38); return _cc; };
  // main rounded loaf head + squishy lower cheeks
  KH.add("fur", blob(0.5, 0.44, 0.54, 2.35, 40, 28), headFn);
  for (const s of [-1, 1]) KH.add("fur", blob(0.24, 0.20, 0.23, 2.0, 18, 12), headFn, T(s * 0.29, -0.11, 0.24));
  // soft warm biscuit bridge smoothly connecting forehead to snout
  KH.add("fur", blob(0.22, 0.13, 0.18, 2.2, 20, 14), (p, n) => mixc(cMuzE, cFur, sstep(0.35, -0.2, n.z) * 0.6), T(0, 0.015, 0.39));
  // soft cream rounded snout
  KH.add("fur", blob(0.325, 0.235, 0.245, 2.2, 34, 22), (p, n) => mixc(cMuz, cMuzE, sstep(0.55, -0.35, n.z) * 0.72), T(0, -0.105, 0.44));
  // tiny pink-brown button nose low down on the cream snout (no dark nostril blobs)
  const noseGeo = blob(0.088, 0.062, 0.056, 2.25, 22, 14);
  deform(noseGeo, (v) => { if (v.y < 0) v.x *= Math.max(0.55, 1 + v.y * 4.2); });
  KH.add("gloss", noseGeo, (p, n) => mixc(cNose, cNoseHi, sstep(0.1, 0.9, n.y) * 0.65), T(0, -0.055, 0.675, 0.12));
  // gentle upturned smile directly beneath nose
  KH.add("fur", roundedBox(0.014, 0.052, 0.016, 0.006, 1), PAL.noseDeep, T(0, -0.118, 0.678));
  for (const s of [-1, 1]) {
    KH.add("fur", new THREE.TorusGeometry(0.048, 0.0135, 8, 16, Math.PI * 0.92), PAL.noseDeep, T(s * 0.047, -0.145, 0.67, 0.08, s * 0.12, Math.PI + s * 0.14));
  }
  // soft rosy cheek blush tucked neatly beneath outer eye corners
  for (const s of [-1, 1]) KH.add("fur", blob(0.095, 0.054, 0.03, 2.0, 16, 10), PAL.blush, T(s * 0.355, 0.015, 0.405, 0, s * 0.56, -s * 0.08));
  KH.pop();
  const head = KH.mesh("fur", mats.fur); headG.add(head);
  const noseMesh = KH.mesh("gloss", mats.gloss); if (noseMesh) headG.add(noseMesh);
  // warm expressive eyes clearly above snout + bright unlit warm-cream catchlight glints
  const eyes = [], happy = [];
  for (const s of [-1, 1]) {
    const eyeG = new THREE.Group();
    eyeG.position.set(HC[0] + s * 0.242, HC[1] + 0.132, HC[2] + 0.478);
    eyeG.rotation.set(-0.04, s * 0.27, 0, "YXZ");
    const KE = new Kit();
    KE.add("eye", blob(0.072, 0.082, 0.06, 2.0, 20, 16), 0x1e110c);
    KE.add("glint", new THREE.SphereGeometry(0.025, 12, 10), 0xfff8ea, T(-0.018, 0.028, 0.049));
    KE.add("glint", new THREE.SphereGeometry(0.012, 10, 8), 0xffe8c2, T(0.022, -0.025, 0.049));
    const eBall = KE.mesh("eye", mats.eye);
    const eGlint = KE.mesh("glint", mats.glow, false);
    if (eBall) eyeG.add(eBall);
    if (eGlint) eyeG.add(eGlint);
    headG.add(eyeG); eyes.push(eyeG);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.017, 8, 16, Math.PI), mats.eye);
    h.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(h.geometry.attributes.position.count * 3).fill(0.04), 3));
    h.position.copy(eyeG.position); h.position.z += 0.024; h.rotation.copy(eyeG.rotation); h.visible = false;
    headG.add(h); happy.push(h);
  }
  // tiny round ears (slightly asymmetric soulful tilt, clearly visible in hero view)
  const ears = [];
  for (const s of [-1, 1]) {
    const KR = new Kit();
    KR.add("fur", blob(0.112, 0.118, 0.064, 2.05, 16, 12), PAL.capyDark, T(0, 0.082, 0));
    KR.add("fur", blob(0.064, 0.07, 0.028, 2.0, 12, 8), 0xf2a3a0, T(0, 0.08, 0.044));
    const ear = KR.mesh("fur", mats.fur);
    ear.position.set(HC[0] + s * 0.325, HC[1] + 0.33, HC[2] - 0.06);
    ear.rotation.set(-0.08, s * 0.36, -s * (s === 1 ? 0.28 : 0.38), "YXZ");
    headG.add(ear); ears.push(ear);
  }
  // juicy mandarin + vivid green leaves clearly perched on top of head
  const mandarin = new THREE.Group(); mandarin.position.set(HC[0] + 0.025, HC[1] + 0.405, HC[2] + 0.02); mandarin.rotation.set(0.06, 0, -0.1); headG.add(mandarin);
  {
    const KM = new Kit();
    const m = new THREE.SphereGeometry(0.215, 32, 22);
    deform(m, (v) => { const n = v.clone().normalize(); const d = 1 + 0.014 * Math.sin(n.x * 38) * Math.sin(n.y * 35) * Math.sin(n.z * 41); v.multiplyScalar(d); v.y *= 0.80; });
    KM.add("mandarin", m, (p, n) => {
      _cc.set(PAL.orange).lerp(col(0xffbe3d), sstep(0.05, 0.95, n.y) * 0.5);
      _cc.lerp(col(0xd95e0c), sstep(-0.1, -0.9, n.y) * 0.45);
      return _cc;
    }, T(0, 0.168, 0));
    KM.add("clay", roundedCyl(0.024, 0.065, 0.01, 8), 0x45732e, T(0, 0.345, 0));
    KM.add("clay", blob(0.055, 0.018, 0.055, 2, 10, 6), 0x4f8636, T(0, 0.332, 0));
    KM.add("clay", leafGeo(0.29, 0.108), PAL.leaf, T(0.01, 0.365, 0.015, 0.15, -0.25, 0.42));
    KM.add("clay", leafGeo(0.19, 0.075), 0x5cc464, T(-0.015, 0.358, 0.01, 0.12, 2.55, 0.48));
    const mf = KM.mesh("mandarin", mats.mandarin); if (mf) mandarin.add(mf);
    const ml = KM.mesh("clay", mats.clay); if (ml) mandarin.add(ml);
  }
  return { group, bodyG, body, headG, head, eyes, happy, ears, mandarin, tails };
}

/* ================================================================ WORLD */
export function createWorld(host, opts = {}) {
  if (!host) throw new Error("Snowpost world: host element required");
  const onPick = typeof opts.onPick === "function" ? opts.onPick : () => {};
  const reduced = !!opts.reduced;

  // ---------- renderer (throws when WebGL unavailable -> parent fallback)
  const canvas = document.createElement("canvas");
  let gl = null;
  try { gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" }); } catch (e) { gl = null; }
  if (!gl) throw new Error("Snowpost world: WebGL2 unavailable");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true, premultipliedAlpha: true }); }
  catch (e) { throw new Error("Snowpost world: WebGL init failed"); }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", width: "100%", height: "100%", display: "block", touchAction: "pan-y", userSelect: "none", webkitUserSelect: "none", webkitTapHighlightColor: "transparent", outline: "none", cursor: "grab" });
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(23, 1, 1, 120);
  const camTarget = new THREE.Vector3(0, 0.72, 0);
  const EL = 0.41, DIST = 34;
  camera.position.set(0, camTarget.y + Math.sin(EL) * DIST, Math.cos(EL) * DIST);
  camera.lookAt(camTarget);

  // ---------- environment (procedural PMREM; soft studio dome + crisp specular panels)
  {
    const pm = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    const dome = new THREE.SphereGeometry(10, 32, 16), P = dome.attributes.position, arr = new Float32Array(P.count * 3);
    const top = col(0xd5e6ff), hor = col(0xffebd0), bot = col(0x2b2f66), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 10; if (y > 0) c.copy(hor).lerp(top, Math.pow(y, 0.6)); else c.copy(hor).lerp(bot, Math.pow(-y, 0.5)); arr.set([c.r, c.g, c.b], i * 3); }
    dome.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    es.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const panel = (x, y, z, w, h, color, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col(color).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
    panel(-5, 6, 5, 5.2, 4.2, 0xfff2de, 5.6);
    panel(6, 3.5, -6, 4.2, 6, 0xa5ccff, 2.9);
    panel(0, 8.2, 1, 5.5, 5.5, 0xedf4ff, 1.7);
    panel(4, 5, 6, 2.2, 2.2, 0xfff8e8, 3.2);
    scene.environment = pm.fromScene(es, 0.04).texture;
    pm.dispose();
  }

  // ---------- lights
  const hemi = new THREE.HemisphereLight(0xe5eeff, 0x5c5798, 0.88); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1de, 2.55);
  key.position.set(-6, 11, 8); key.castShadow = true;
  key.shadow.camera.left = -6.8; key.shadow.camera.right = 6.8; key.shadow.camera.top = 6.8; key.shadow.camera.bottom = -6.8;
  key.shadow.camera.near = 2; key.shadow.camera.far = 32;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3; key.shadow.intensity = 0.76;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xa5c8ff, 1.55); rim.position.set(7, 5, -9); scene.add(rim);
  const front = new THREE.DirectionalLight(0xffe6d2, 0.42); front.position.set(2, 3, 12); scene.add(front);

  // ---------- materials
  const M = {
    clay: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.73, metalness: 0, envMapIntensity: 0.58 }),
    gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.04, envMapIntensity: 1.35 }),
    gold: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.88, envMapIntensity: 1.45 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    fur: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, sheen: 0.72, sheenRoughness: 0.54, sheenColor: new THREE.Color(0xffd8b2), envMapIntensity: 0.62 }),
    mandarin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0, envMapIntensity: 1.15 }),
    eye: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, envMapIntensity: 1.65 }),
  };
  const treeGloss = M.gloss.clone(); treeGloss.emissive = new THREE.Color(0xffd9a0); treeGloss.emissiveIntensity = 0;
  const ribbonMat = M.gloss.clone(); ribbonMat.emissive = new THREE.Color(0xffc977); ribbonMat.emissiveIntensity = 0;
  const giftClay = M.clay.clone(); giftClay.emissive = new THREE.Color(0xfff0d8); giftClay.emissiveIntensity = 0;
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffce54, roughness: 0.2, metalness: 0.84, envMapIntensity: 1.55, emissive: new THREE.Color(0xffb436), emissiveIntensity: 0.14 });

  const glowTex = canvasTex(128, radial([[0, 1], [0.18, 0.62], [0.45, 0.2], [1, 0]]));
  const softTex = canvasTex(128, radial([[0, 1], [0.35, 0.75], [0.7, 0.25], [1, 0]]));
  const sparkTex = canvasTex(128, (x, s) => {
    radial([[0, 1], [0.12, 0.7], [0.3, 0.12], [1, 0]])(x, s);
    x.globalCompositeOperation = "lighter";
    for (const [w, a] of [[s * 0.06, 0], [s * 0.035, Math.PI / 4]]) {
      x.save(); x.translate(s / 2, s / 2); x.rotate(a);
      const g = x.createLinearGradient(-s / 2, 0, s / 2, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, s / 2, w / 2, 0, 0, TAU); x.fill();
      x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, 0, s / 2, w / 2, 0, 0, TAU); x.fill(); x.restore();
    }
  });
  const rayTex = canvasTex(256, (x, s) => {
    x.translate(s / 2, s / 2);
    for (let i = 0; i < 16; i++) {
      const L = i % 2 ? s * 0.32 : s * 0.48, w = i % 2 ? 0.05 : 0.08;
      const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, "rgba(255,255,255,0.8)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(L, -L * w); x.lineTo(L, L * w); x.closePath(); x.fill(); x.rotate(TAU / 16);
    }
  });

  // ---------- hierarchy
  const floatG = new THREE.Group(); scene.add(floatG);
  const spinG = new THREE.Group(); floatG.add(spinG);
  const content = new THREE.Group(); spinG.add(content);
  const rnd = rng(2027);

  // ---------- static environment kit
  const SK = new Kit();
  SK.add("clay", snowCapGeo(), null);
  // pedestal (broadened to match lush snow rim, gracefully proportioned music-box profile)
  {
    const pts = roundPts([
      [0, -1.94, PAL.navy, 0], [3.38, -1.94, PAL.navy, 0.07], [3.56, -1.82, PAL.navy, 0.05],
      [3.78, -1.70, PAL.indigo, 0.06], [3.85, -1.58, PAL.indigo, 0.05], [4.10, -1.48, PAL.navy, 0.07],
      [4.18, -0.78, PAL.navy, 0.07], [4.10, -0.72, PAL.indigo, 0.03], [4.34, -0.66, PAL.indigo, 0.07],
      [4.34, -0.30, PAL.indigoHi, 0.07], [4.10, -0.24, PAL.indigo, 0], [0, -0.24, PAL.indigo, 0],
    ], 0.07, 4);
    SK.add("clay", lathe(pts, 128), null);
    SK.add("gold", new THREE.TorusGeometry(4.16, 0.058, 10, 160), PAL.gold, T(0, -0.73, 0, Math.PI / 2));
    SK.add("gold", new THREE.TorusGeometry(4.13, 0.048, 10, 160), PAL.gold, T(0, -1.48, 0, Math.PI / 2));
    SK.add("gold", new THREE.TorusGeometry(3.78, 0.07, 10, 160), PAL.gold, T(0, -1.70, 0, Math.PI / 2));
    // bead row
    for (let i = 0; i < 76; i++) { const a = (i / 76) * TAU; SK.add("gold", new THREE.SphereGeometry(0.052, 10, 8), PAL.gold, T(Math.cos(a) * 3.91, -1.58, Math.sin(a) * 3.91)); }
    // scallop frosting under the top tier
    for (let i = 0; i < 68; i++) { const a = (i / 68) * TAU; SK.add("clay", blob(0.2, 0.095, 0.08, 2, 12, 8), PAL.ice, T(Math.cos(a) * 4.16, -0.82, Math.sin(a) * 4.16, 0, Math.PI / 2 - a)); }
    // stars & snowflakes on the main frieze
    const sg = starGeo(0.165, 0.074, 0.03, 0.028);
    for (let i = 0; i < 16; i++) {
      const a = Math.PI / 2 + (i / 16) * TAU;
      if (i === 0) continue;
      const x = Math.cos(a) * 4.2, z = Math.sin(a) * 4.2;
      if (i % 2) SK.add("gold", sg, PAL.gold, T(x, -1.14, z, 0, Math.PI / 2 - a));
      else {
        SK.push(T(x, -1.14, z, 0, Math.PI / 2 - a));
        for (let k = 0; k < 3; k++) SK.add("gloss", roundedBox(0.33, 0.038, 0.03, 0.015, 1), PAL.ice, T(0, 0, 0, 0, 0, (k * Math.PI) / 3));
        for (let k = 0; k < 6; k++) SK.add("gloss", new THREE.SphereGeometry(0.028, 8, 6), PAL.ice, T(Math.cos((k * Math.PI) / 3) * 0.165, Math.sin((k * Math.PI) / 3) * 0.165, 0));
        SK.pop();
      }
    }
    // front plaque: gold oval with envelope relief
    SK.push(T(0, -1.13, 4.18));
    SK.add("clay", roundedCyl(0.34, 0.08, 0.03, 40), PAL.ink, T(0, 0, 0.02, Math.PI / 2, 0, 0, 1.78, 1, 1));
    SK.add("gold", new THREE.TorusGeometry(0.34, 0.044, 10, 48), PAL.gold, T(0, 0, 0.07, 0, 0, 0, 1.78, 1, 1));
    SK.add("clay", roundedBox(0.38, 0.24, 0.05, 0.035, 2), PAL.cream, T(0, 0.075, 0.08));
    SK.add("clay", roundedBox(0.24, 0.03, 0.02, 0.012, 1), PAL.creamDeep, T(-0.085, 0.115, 0.11, 0, 0, -0.5));
    SK.add("clay", roundedBox(0.24, 0.03, 0.02, 0.012, 1), PAL.creamDeep, T(0.085, 0.115, 0.11, 0, 0, 0.5));
    SK.add("gloss", heartGeo(0.07, 0.02), PAL.berry, T(0, 0.055, 0.115));
    for (const x of [-0.24, 0, 0.24]) SK.add("gold", new THREE.TorusGeometry(0.054, 0.016, 8, 18), PAL.gold, T(x, -0.17, 0.08));
    for (const x of [-0.55, 0.55]) SK.add("gold", starGeo(0.068, 0.03, 0.02, 0.015), PAL.gold, T(x, 0, 0.08));
    SK.pop();
  }
  // house
  const HOUSE = { x: -1.86, z: -0.92, ry: 0.44 };
  SK.push(T(HOUSE.x, groundH(HOUSE.x, HOUSE.z) - 0.04, HOUSE.z, 0, HOUSE.ry));
  const houseLights = [];
  const houseInfo = buildHouse(SK, houseLights, rnd);
  SK.pop();
  // lamp
  const LAMP = { x: 0.42, z: -1.68 };
  SK.push(T(LAMP.x, groundH(LAMP.x, LAMP.z) - 0.02, LAMP.z, 0, -0.2)); buildLamp(SK, rnd); SK.pop();
  // firs, fence, rocks, stones, prints
  addFir(SK, -0.25, -3.28, 1.22, 0.4);
  addFir(SK, 1.02, -3.35, 0.95, 1.9);
  addFir(SK, 3.38, -2.35, 1.15, 2.8);
  addFir(SK, -3.52, -2.2, 0.9, 1.1);
  addFir(SK, 4.02, 0.85, 0.72, 0.2);
  addFir(SK, -3.82, 0.55, 0.82, 2.2);
  addFenceArc(SK, 4.24, (122 * Math.PI) / 180, (158 * Math.PI) / 180, rnd);
  addFenceArc(SK, 4.24, (-38 * Math.PI) / 180, (-2 * Math.PI) / 180, rnd);
  addFenceArc(SK, 4.26, (238 * Math.PI) / 180, (302 * Math.PI) / 180, rnd);
  addRock(SK, 1.42, 3.5, 0.9, 0.4);
  addRock(SK, 3.82, 2.15, 0.7, 1.2);
  addRock(SK, -3.52, 2.38, 0.65, 2.0);
  for (const [x, z, s, r] of [[-1.18, 0.82, 1, 0.3], [-1.04, 1.46, 0.9, -0.2], [-1.04, 2.1, 1.05, 0.5], [-1.18, 2.74, 0.92, 0.1], [-1.36, 3.36, 0.85, -0.4]]) {
    SK.add("clay", blob(0.22 * s, 0.05, 0.17 * s, 2.6, 16, 8), (p, n) => mixc(col(PAL.stone), col(PAL.snow), sstep(0.7, 1, n.y) * 0.5), T(x, groundH(x, z) + 0.005, z, 0, r));
  }
  // paw prints (capybara wandered from the tree)
  for (let i = 0; i < 7; i++) {
    const t = i / 6, x = lerp(1.52, 0.96, t) + Math.sin(t * 3) * 0.1, z = lerp(-0.02, 0.78, t), side = i % 2 ? 1 : -1;
    const px = x + side * 0.1, pz = z;
    SK.push(T(px, groundH(px, pz) - 0.006, pz, 0, -0.55));
    SK.add("clay", blob(0.065, 0.012, 0.08, 2, 10, 6), 0xc6d6ec);
    for (let k = -1; k <= 1; k++) SK.add("clay", blob(0.025, 0.01, 0.025, 2, 8, 5), 0xc6d6ec, T(k * 0.045, 0, 0.1 - Math.abs(k) * 0.015));
    SK.pop();
  }
  // tiny sled with parcel by the house
  {
    const sx = -3.15, sz = -0.1;
    SK.push(T(sx, groundH(sx, sz), sz, 0, 1.0));
    for (const s of [-1, 1]) {
      SK.add("clay", roundedBox(0.04, 0.04, 0.8, 0.02, 1), PAL.redDeep, T(s * 0.2, 0.03, 0));
      SK.add("clay", new THREE.TorusGeometry(0.08, 0.02, 6, 12, Math.PI), PAL.redDeep, T(s * 0.2, 0.11, 0.4, 0, Math.PI / 2, Math.PI / 2));
      SK.add("clay", roundedBox(0.04, 0.12, 0.04, 0.015, 1), PAL.redDeep, T(s * 0.2, 0.08, -0.2));
      SK.add("clay", roundedBox(0.04, 0.12, 0.04, 0.015, 1), PAL.redDeep, T(s * 0.2, 0.08, 0.2));
    }
    for (let k = 0; k < 4; k++) SK.add("clay", roundedBox(0.5, 0.035, 0.15, 0.015, 1), PAL.woodLight, T(0, 0.15, -0.28 + k * 0.18));
    SK.add("clay", roundedBox(0.32, 0.24, 0.3, 0.04, 2), 0xc9935f, T(0, 0.3, -0.05, 0, 0.2));
    SK.add("clay", roundedBox(0.33, 0.25, 0.04, 0.015, 1), PAL.berry, T(0, 0.3, -0.05, 0, 0.2));
    SK.add("clay", blob(0.14, 0.03, 0.13, 2.4, 10, 6), PAL.snow, T(0, 0.43, -0.05, 0, 0.2));
    SK.pop();
  }
  const staticMeshes = [SK.mesh("clay", M.clay), SK.mesh("gloss", M.gloss), SK.mesh("gold", M.gold), SK.mesh("glow", M.glow, false)].filter(Boolean);
  staticMeshes.forEach((m) => content.add(m));

  // ---------- delicate crystalline snow sparkles on sunlit snow & roof
  const SSN = 34;
  const ssPos = new Float32Array(SSN * 3), ssCol = new Float32Array(SSN * 3), ssPh = [], ssSp = [], ssTint = [];
  {
    const sr = rng(20279);
    const roofPts = [
      [-1.7, 2.75, -0.5], [-2.2, 2.55, -0.8], [-1.3, 2.45, -0.4], [-2.5, 2.2, -1.2], [-1.45, 2.95, -1.0],
    ];
    for (let i = 0; i < SSN; i++) {
      let x, y, z;
      if (i < roofPts.length) {
        [x, y, z] = roofPts[i];
      } else {
        const a = sr() * TAU, r = 0.75 + Math.sqrt(sr()) * 3.55;
        x = Math.cos(a) * r; z = Math.sin(a) * r;
        y = groundH(x, z) + 0.055;
      }
      ssPos[i * 3] = x; ssPos[i * 3 + 1] = y; ssPos[i * 3 + 2] = z;
      ssPh.push(sr() * TAU); ssSp.push(0.9 + sr() * 1.4);
      ssTint.push(i % 3 === 0 ? col(0xfff5db) : i % 2 ? col(0xd8f0ff) : col(0xffffff));
    }
  }
  const ssGeo = new THREE.BufferGeometry();
  ssGeo.setAttribute("position", new THREE.BufferAttribute(ssPos, 3));
  ssGeo.setAttribute("color", new THREE.BufferAttribute(ssCol, 3));
  const ssMat = new THREE.PointsMaterial({ size: 0.22, map: sparkTex, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const snowSparkles = new THREE.Points(ssGeo, ssMat);
  snowSparkles.renderOrder = 3;
  content.add(snowSparkles);

  // ---------- decals: soft contact shadows + warm light pools (2 draw calls)
  function decalMesh(items, tex, blending, renderOrder) {
    const N = 6, pos = [], uv = [], cl = [], idx = [];
    for (const it of items) {
      const base = pos.length / 3, c = col(it.c ?? 0xffffff), cr = Math.cos(it.r || 0), sr = Math.sin(it.r || 0);
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        const u = i / N, v = j / N, lx = (u - 0.5) * it.sx, lz = (v - 0.5) * it.sz;
        const x = it.x + lx * cr - lz * sr, z = it.z + lx * sr + lz * cr;
        pos.push(x, groundH(x, z) + 0.03, z); uv.push(u, v); cl.push(c.r, c.g, c.b, it.a ?? 1);
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = base + i * (N + 1) + j, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 4));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, blending, side: THREE.DoubleSide, toneMapped: blending !== THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.renderOrder = renderOrder;
    return m;
  }
  const CAPY = { x: 0.08, z: 1.56, ry: 0.34, s: 1.24 };
  const TREE = { x: 2.32, z: -0.82 };
  const GIFTS = { x: 2.52, z: 1.66, ry: -0.40, s: 1.06 };
  const MAIL = { x: -2.68, z: 1.58, ry: 0.58, s: 1.07 };
  const shadowC = 0x232a6a;
  content.add(decalMesh([
    { x: CAPY.x + 0.05, z: CAPY.z - 0.05, sx: 2.35, sz: 2.05, r: -CAPY.ry, c: shadowC, a: 0.55 },
    { x: TREE.x, z: TREE.z, sx: 3.55, sz: 3.55, c: shadowC, a: 0.42 },
    { x: HOUSE.x + 0.1, z: HOUSE.z, sx: 4.0, sz: 3.5, r: -HOUSE.ry, c: shadowC, a: 0.42 },
    { x: GIFTS.x, z: GIFTS.z, sx: 2.15, sz: 1.9, c: shadowC, a: 0.45 },
    { x: MAIL.x, z: MAIL.z, sx: 1.05, sz: 1.05, c: shadowC, a: 0.45 },
    { x: LAMP.x, z: LAMP.z, sx: 0.85, sz: 0.85, c: shadowC, a: 0.4 },
  ], softTex, THREE.NormalBlending, 1));
  const doorWorld = new THREE.Vector3(0, 0, 1.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), HOUSE.ry).add(new THREE.Vector3(HOUSE.x, 0, HOUSE.z));
  const pools = decalMesh([
    { x: LAMP.x, z: LAMP.z + 0.2, sx: 2.9, sz: 2.9, c: 0xffb862, a: 0.52 },
    { x: doorWorld.x, z: doorWorld.z, sx: 2.4, sz: 2.0, r: -HOUSE.ry, c: 0xffa852, a: 0.58 },
  ], glowTex, THREE.AdditiveBlending, 2);
  content.add(pools);

  // ---------- glow sprites (windows, lamp)
  function sprite(tex, color, size, opacity, pos, parent = content) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.scale.set(size, size, 1); s.position.copy(pos); parent.add(s); return s;
  }
  const lampGlow = sprite(glowTex, 0xffbe68, 2.25, 0.78, new THREE.Vector3(LAMP.x, groundH(LAMP.x, LAMP.z) + 2.2, LAMP.z));
  const hm = T(HOUSE.x, groundH(HOUSE.x, HOUSE.z) - 0.04, HOUSE.z, 0, HOUSE.ry);
  const winGlows = [[-0.74, 1.08, 1.0], [0.74, 1.08, 1.0], [0, 1.0, 1.05], [0.48, 1.23, 1.15]].map(([x, y, z], i) => sprite(glowTex, 0xffb25e, i === 3 ? 0.62 : 1.18, i === 2 ? 0.38 : 0.56, new THREE.Vector3(x, y, z).applyMatrix4(hm)));
  const underGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6f8cff, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  underGlow.scale.set(9.8, 2.2, 1); underGlow.position.set(0, -2.05, 0); floatG.add(underGlow);
  const lampLight = new THREE.PointLight(0xffb462, 5.2, 4.8, 1.6); lampLight.position.set(LAMP.x, 2.0, LAMP.z + 0.25); content.add(lampLight);
  const doorLight = new THREE.PointLight(0xffa44e, 3.6, 3.6, 1.6); doorLight.position.copy(doorWorld).setY(0.95); content.add(doorLight);

  // ---------- light strings (instanced bulbs + additive halo points)
  const bulbGeo = new THREE.SphereGeometry(1, 10, 8);
  function lightString(list, parent, size) {
    const n = list.length;
    const im = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    const m4 = new THREE.Matrix4(), cc = new THREE.Color();
    list.forEach((l, i) => { m4.compose(l.p, new THREE.Quaternion(), new THREE.Vector3(size, size * 1.25, size)); im.setMatrixAt(i, m4); im.setColorAt(i, cc.set(l.c)); });
    parent.add(im);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap((l) => [l.p.x, l.p.y, l.p.z]), 3));
    pg.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const pmat = new THREE.PointsMaterial({ size: size * 9, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true });
    const pts = new THREE.Points(pg, pmat); parent.add(pts);
    const base = list.map((l) => col(l.c)), phase = list.map(() => Math.random() * TAU), speed = list.map(() => 1.5 + Math.random() * 2.5);
    return {
      pmat, baseSize: size * 9,
      update(t, level, animate) {
        const ca = pg.attributes.color;
        for (let i = 0; i < n; i++) {
          const tw = animate ? 0.55 + 0.45 * Math.max(0, Math.sin(t * speed[i] + phase[i])) : 0.85;
          const k = lerp(0.32, 1.0, level) * lerp(1, tw * 1.15, level);
          cc.copy(base[i]).multiplyScalar(Math.min(1.0, k)); im.setColorAt(i, cc);
          cc.copy(base[i]).multiplyScalar(level * tw * 0.75); ca.setXYZ(i, cc.r, cc.g, cc.b);
        }
        im.instanceColor.needsUpdate = true; ca.needsUpdate = true;
      },
    };
  }
  const houseString = lightString(houseLights, content, 0.042);

  // ---------- smoke puffs (instanced clay balls)
  const smokeN = 7;
  const smoke = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf2f5fc, roughness: 1, envMapIntensity: 0.5, transparent: false }), smokeN);
  smoke.castShadow = false; content.add(smoke);
  const smokeBase = houseInfo.smokeAt;
  let smokeBoost = 0;

  // ---------- pickable groups
  const pickables = []; // {id, group, proxy, boing:{x,v}}
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  function addPick(id, group, proxyGeo, proxyMatrix) {
    const proxy = new THREE.Mesh(proxyGeo, proxyMat); proxy.applyMatrix4(proxyMatrix); proxy.userData.id = id;
    group.add(proxy);
    const p = { id, group, proxy, boing: { x: 0, v: 0 }, hover: 0 }; pickables.push(p); return p;
  }
  // tree
  const treeG = new THREE.Group(); treeG.position.set(TREE.x, groundH(TREE.x, TREE.z) - 0.03, TREE.z); treeG.rotation.y = 0.3; content.add(treeG);
  const treeLights = [];
  const TK = buildTree(treeLights);
  [TK.mesh("clay", M.clay), TK.mesh("gloss", treeGloss), TK.mesh("gold", M.gold)].forEach((m) => m && treeG.add(m));
  const treeString = lightString(treeLights, treeG, 0.05);
  const pTree = addPick("catch", treeG, new THREE.ConeGeometry(1.52, 3.35, 12), T(0, 1.68, 0));
  // star (child of tree)
  const starG = new THREE.Group(); starG.position.set(0, 3.66, 0); treeG.add(starG);
  const starMesh = new THREE.Mesh(starGeo(0.41, 0.185, 0.1, 0.075), starMat); starMesh.castShadow = true; starG.add(starMesh);
  const starHalo = sprite(glowTex, 0xffc662, 2.5, 0.18, new THREE.Vector3(), starG);
  const starRays = sprite(rayTex, 0xffd882, 2.9, 0, new THREE.Vector3(), starG);
  starRays.material.rotation = 0;
  const pStar = addPick("wish", starG, new THREE.SphereGeometry(0.75, 12, 8), T(0, 0, 0));
  // gifts (generous phone/touch hotspot)
  const giftsG = new THREE.Group(); giftsG.position.set(GIFTS.x, groundH(GIFTS.x, GIFTS.z) - 0.03, GIFTS.z); giftsG.rotation.y = GIFTS.ry; giftsG.scale.setScalar(GIFTS.s); content.add(giftsG);
  const GK = buildGifts();
  [GK.mesh("clay", giftClay), GK.mesh("ribbon", ribbonMat)].forEach((m) => m && giftsG.add(m));
  const pGifts = addPick("pairs", giftsG, new THREE.SphereGeometry(1, 14, 10), T(0, 0.62, 0.12, 0, 0, 0, 1.32, 1.08, 1.25));
  const giftSparkGeo = new THREE.BufferGeometry();
  const gsN = 12, gsPos = [], gsPh = [];
  for (let i = 0; i < gsN; i++) { const a = (i / gsN) * TAU; gsPos.push(Math.cos(a) * (0.7 + (i % 3) * 0.15), 0.3 + ((i * 7) % 10) / 10 * 1.0, Math.sin(a) * (0.6 + (i % 2) * 0.2)); gsPh.push(Math.random() * TAU); }
  giftSparkGeo.setAttribute("position", new THREE.Float32BufferAttribute(gsPos, 3));
  giftSparkGeo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(gsN * 3), 3));
  const giftSparkMat = new THREE.PointsMaterial({ size: 0.42, map: sparkTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const giftSparks = new THREE.Points(giftSparkGeo, giftSparkMat); giftsG.add(giftSparks);
  // mailbox (generous phone/touch hotspot)
  const mailG = new THREE.Group(); mailG.position.set(MAIL.x, groundH(MAIL.x, MAIL.z) - 0.03, MAIL.z); mailG.rotation.y = MAIL.ry; mailG.scale.setScalar(MAIL.s); content.add(mailG);
  const MK = buildMailbox();
  [MK.mesh("clay", M.clay), MK.mesh("gold", M.gold), MK.mesh("gloss", M.gloss)].forEach((m) => m && mailG.add(m));
  const letterG = new THREE.Group(); letterG.position.set(0, 1.36, 0.5); letterG.rotation.set(-0.35, 0, 0.18); mailG.add(letterG);
  const LK = buildLetter();
  [LK.mesh("clay", M.clay), LK.mesh("gloss", M.gloss)].forEach((m) => m && letterG.add(m));
  const pMail = addPick("letter", mailG, new THREE.SphereGeometry(1, 14, 10), T(0, 0.98, 0.08, 0, 0, 0, 0.96, 1.24, 0.96));
  // capybara
  const capy = buildCapybara(M);
  capy.group.position.set(CAPY.x, groundH(CAPY.x, CAPY.z) - 0.02, CAPY.z); capy.group.rotation.y = CAPY.ry; capy.group.scale.setScalar(CAPY.s);
  content.add(capy.group);
  capy.group.traverse((o) => { if (o.isMesh && o.material !== M.glow) { o.castShadow = true; o.receiveShadow = true; } });
  capy.happy.forEach((h) => { h.castShadow = false; });
  const pCapy = addPick("pet", capy.group, new THREE.SphereGeometry(1, 14, 10), T(0, 1.0, 0.2, 0, 0, 0, 0.94, 1.2, 1.08));
  // island body proxy (clicks on the island that miss everything => no-op, not sky)
  const islandProxy = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 3.85, 2.35, 24), proxyMat); islandProxy.position.y = -0.92; content.add(islandProxy);
  const houseProxy = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.4, 2.4), proxyMat); houseProxy.applyMatrix4(hm); houseProxy.position.y += 1.55; content.add(houseProxy);
  const otherProxies = [islandProxy, houseProxy];

  // progress gems on the plaque
  const gemColors = [PAL.tealLight, PAL.pink, PAL.gold];
  const gems = [-0.24, 0, 0.24].map((x, i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 1), new THREE.MeshStandardMaterial({ color: gemColors[i], roughness: 0.2, metalness: 0.1, emissive: col(gemColors[i]), emissiveIntensity: 0.05, flatShading: true }));
    m.position.set(x, -1.30, 4.29); content.add(m);
    m.userData.glow = sprite(glowTex, gemColors[i], 0.5, 0, m.position.clone().add(new THREE.Vector3(0, 0, 0.05)));
    return m;
  });

  // ---------- hearts (pet)
  const heartGeom = heartGeo(0.2, 0.07);
  const hearts = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(heartGeom, new THREE.MeshStandardMaterial({ color: 0xff6fa3, roughness: 0.3, emissive: new THREE.Color(0xff4f8f), emissiveIntensity: 0.35, transparent: true, opacity: 0 }));
    m.visible = false; capy.group.add(m); return { m, life: -1, x0: 0, d: 1 };
  });

  // ---------- sparks (additive burst particles)
  const SPN = 220;
  const spGeo = new THREE.BufferGeometry();
  const spPos = new Float32Array(SPN * 3), spCol = new Float32Array(SPN * 3);
  spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute("color", new THREE.BufferAttribute(spCol, 3));
  const spMat = new THREE.PointsMaterial({ size: 0.34, map: sparkTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const sparks = new THREE.Points(spGeo, spMat); sparks.frustumCulled = false; content.add(sparks);
  const spData = Array.from({ length: SPN }, () => ({ life: 0, max: 1, v: new THREE.Vector3(), c: new THREE.Color() }));
  let spCursor = 0;
  function burst(center, count, colors, speed = 1.6, up = 1.2) {
    for (let i = 0; i < count; i++) {
      const d = spData[spCursor]; const k = spCursor; spCursor = (spCursor + 1) % SPN;
      spPos[k * 3] = center.x; spPos[k * 3 + 1] = center.y; spPos[k * 3 + 2] = center.z;
      const a = Math.random() * TAU, e = Math.random() * 0.9 + 0.1;
      d.v.set(Math.cos(a) * e * speed, up * (0.5 + Math.random()) , Math.sin(a) * e * speed);
      if (reduced) d.v.multiplyScalar(0.15);
      d.max = 0.9 + Math.random() * 0.8; d.life = d.max; d.c.set(colors[i % colors.length]);
    }
    wake(2200);
  }

  // ---------- confetti (celebrate)
  const CFN = 160;
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.07), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, envMapIntensity: 0.8 }), CFN);
  confetti.frustumCulled = false; confetti.count = 0; content.add(confetti);
  const cfColors = [PAL.berry, PAL.gold, PAL.ice, PAL.teal, PAL.cream, PAL.pink, PAL.lavender];
  const cfData = Array.from({ length: CFN }, (_, i) => { confetti.setColorAt(i, col(cfColors[i % cfColors.length])); return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), life: 0 }; });
  let confettiActive = 0;

  // ---------- local falling snow (soft, few)
  const SNN = reduced ? 0 : 110;
  const snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(Math.max(1, SNN) * 3), snowSeed = [];
  for (let i = 0; i < SNN; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 6; snowPos.set([Math.cos(a) * r, -2 + Math.random() * 8.5, Math.sin(a) * r], i * 3); snowSeed.push([Math.random() * TAU, 0.25 + Math.random() * 0.35]); }
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ size: 0.11, map: softTex, color: 0xf4f8ff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const snowPts = new THREE.Points(snowGeo, snowMat); snowPts.frustumCulled = false; if (SNN) floatG.add(snowPts);

  // ---------- state
  const S = {
    t: 0, yaw: 0, yawV: 0, dragging: false, idle: 10, entry: reduced ? 1.6 : 0,
    blinkT: 2.0, blink: 0, earT: 3, ear: 0, petT: 9, hop: 9, celebT: 9, starSpin: 0,
    mand: { x: 0, v: 0 }, lookX: 0, lookY: 0, lookTX: 0, lookTY: 0,
    level: { catch: 0, pairs: 0, wish: 0 }, target: { catch: 0, pairs: 0, wish: 0 },
    progressSet: false, lastPet: -9,
  };

  // ---------- sizing / framing (main geometry strictly within 12%-88% canvas height, dominant ~720x530 in ~700h desktop stage)
  let W = 1, H = 1;
  const fitPts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    fitPts.push(
      new THREE.Vector3(Math.cos(a) * 3.55, -1.94, Math.sin(a) * 3.55),
      new THREE.Vector3(Math.cos(a) * 4.38, -0.68, Math.sin(a) * 4.38),
      new THREE.Vector3(Math.cos(a) * 4.92, 0.08, Math.sin(a) * 4.92),
    );
  }
  for (const da of [-0.22, 0, 0.22]) {
    fitPts.push(new THREE.Vector3(TREE.x, 4.14, TREE.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), da));
    fitPts.push(new THREE.Vector3(HOUSE.x + 0.35, 3.58, HOUSE.z - 0.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), da));
  }
  fitPts.push(
    new THREE.Vector3(HOUSE.x, 3.25, HOUSE.z),
    new THREE.Vector3(CAPY.x, 2.95, CAPY.z),
    new THREE.Vector3(MAIL.x - 0.45, 1.75, MAIL.z),
    new THREE.Vector3(GIFTS.x + 0.75, 1.35, GIFTS.z),
  );
  const _v = new THREE.Vector3();
  function fit() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width || host.clientWidth || 1100)); H = Math.max(1, Math.round(r.height || host.clientHeight || 570));
    const dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    const ms = W * dpr > 1400 ? 2048 : 1024;
    if (key.shadow.mapSize.x !== ms) { key.shadow.mapSize.set(ms, ms); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } }
    camera.aspect = W / H; camera.zoom = 1; camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of fitPts) { _v.copy(p).project(camera); x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y); }
    const portrait = W / H < 1;
    // Keep main geometry cleanly inside 12%-88% canvas height (0.745 leaves ~0.7% bobbing cushion inside 12%-88%)
    const mx = portrait ? 0.95 : 0.88, my = 0.745;
    const zoom = Math.min(mx / ((x1 - x0) / 2), my / ((y1 - y0) / 2));
    const cx = ((x0 + x1) / 2) * zoom, cy = ((y0 + y1) / 2) * zoom;
    camera.zoom = zoom;
    camera.setViewOffset(W, H, (cx * W) / 2, (-cy * H) / 2, W, H);
    camera.updateProjectionMatrix();
    treeString.pmat.size = treeString.baseSize * zoom; houseString.pmat.size = houseString.baseSize * zoom;
    spMat.size = 0.34 * zoom; giftSparkMat.size = 0.42 * zoom; snowMat.size = 0.11 * zoom; ssMat.size = 0.22 * zoom;
    wake(400);
  }

  // ---------- interaction (smart foreground priority + generous phone touch hotspots for mailbox & gifts)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), _hp = new THREE.Vector3();
  let down = null, hoverId = null, lastHoverCheck = 0;
  const softTargets = [
    { pick: pMail, local: new THREE.Vector3(0, 1.02, 0.12), rTouch: 48, rMouse: 28 },
    { pick: pGifts, local: new THREE.Vector3(0, 0.62, 0.14), rTouch: 52, rMouse: 32 },
    { pick: pStar, local: new THREE.Vector3(0, 0, 0), rTouch: 36, rMouse: 24 },
    { pick: pCapy, local: new THREE.Vector3(0, 1.0, 0.22), rTouch: 46, rMouse: 26 },
  ];
  function hit(clientX, clientY, isTouch = false) {
    const r = canvas.getBoundingClientRect();
    const lx = clientX - r.left, ly = clientY - r.top;
    ndc.set((lx / r.width) * 2 - 1, -(ly / r.height) * 2 + 1);
    scene.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables.map((p) => p.proxy), false);
    if (hits.length) {
      const hitPicks = hits.map((h) => pickables.find((p) => p.proxy === h.object)).filter(Boolean);
      // Foreground / small-target priority so gifts/star/mailbox/capybara aren't masked by the big tree behind them
      for (const prio of ["wish", "pairs", "letter", "pet"]) {
        const found = hitPicks.find((p) => p.id === prio);
        if (found) return found;
      }
      return hitPicks[0];
    }
    const generous = isTouch || W < 620;
    let best = null, bestD = Infinity;
    for (const t of softTargets) {
      _hp.copy(t.local).applyMatrix4(t.pick.group.matrixWorld).project(camera);
      if (_hp.z < -1 || _hp.z > 1) continue;
      const sx = (_hp.x * 0.5 + 0.5) * r.width, sy = (-_hp.y * 0.5 + 0.5) * r.height;
      const rad = generous ? t.rTouch : t.rMouse;
      const d = Math.hypot(lx - sx, ly - sy);
      if (d <= rad && d < bestD) { bestD = d; best = t.pick; }
    }
    if (best) return best;
    if (ray.intersectObjects(otherProxies, false).length) return "island";
    return null;
  }
  function onDown(e) {
    if (e.button !== undefined && e.button > 0) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, lt: performance.now(), moved: false, type: e.pointerType };
    S.yawV = 0;
    wake(1000);
  }
  function onMove(e) {
    if (down && e.pointerId === down.id) {
      const dx = e.clientX - down.lx, tot = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (!down.moved && tot > 7) {
        if (down.type !== "mouse" && Math.abs(e.clientY - down.y) > Math.abs(e.clientX - down.x) * 1.2) { down = null; return; } // vertical swipe: let page scroll
        down.moved = true; S.dragging = true; canvas.style.cursor = "grabbing";
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      }
      if (down.moved) {
        const now = performance.now(), dt = Math.max(1, now - down.lt) / 1000;
        const k = (TAU * 0.55) / Math.max(320, W);
        S.yaw += dx * k; S.yawV = lerp(S.yawV, (dx * k) / dt, 0.5);
        down.lx = e.clientX; down.lt = now; S.idle = 0;
        wake(1200);
      }
      return;
    }
    if (e.pointerType === "mouse") {
      const r = canvas.getBoundingClientRect();
      S.lookTX = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1); S.lookTY = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      const now = performance.now();
      if (now - lastHoverCheck > 60) {
        lastHoverCheck = now;
        const h = hit(e.clientX, e.clientY);
        const id = h && h !== "island" ? h.id : null;
        if (id !== hoverId) { hoverId = id; canvas.style.cursor = id ? "pointer" : "grab"; }
      }
      if (!reduced) wake(300);
    }
  }
  function onUp(e) {
    if (!down || e.pointerId !== down.id) return;
    const wasDrag = down.moved, isTouch = down.type !== "mouse"; down = null; S.dragging = false; canvas.style.cursor = hoverId ? "pointer" : "grab";
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
    if (wasDrag) { wake(2500); return; }
    const h = hit(e.clientX, e.clientY, isTouch);
    if (h === "island") { // fun: poking the house makes the chimney puff
      smokeBoost = 1; wake(2500); return;
    }
    if (!h) { onPick("sky"); return; }
    h.boing.v += 7; wake(1500);
    if (h.id === "pet") petInternal();
    onPick(h.id);
  }
  function onCancel() { down = null; S.dragging = false; }
  function onLeave() { S.lookTX = 0; S.lookTY = 0; if (hoverId) { hoverId = null; canvas.style.cursor = "grab"; } }
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---------- animation
  function petInternal() {
    const now = performance.now();
    if (now - S.lastPet < 280) return;
    S.lastPet = now;
    S.petT = 0; S.mand.v += reduced ? 0 : 6; S.ear = 1;
    let spawned = 0;
    for (const h of hearts) {
      if (h.life >= 0 && h.life < 1.6) continue;
      h.life = -spawned * 0.18; h.x0 = (spawned - 1) * 0.28 + (Math.random() - 0.5) * 0.1; h.d = spawned % 2 ? 1 : -1; h.m.visible = false;
      if (++spawned >= 3) break;
    }
    wake(2200);
  }
  const _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  const entryCurve = (t) => 1 - Math.exp(-3.6 * t) * Math.cos(5.2 * t);
  function update(dt) {
    const anim = !reduced;
    if (anim) S.t += dt;
    const t = S.t;
    // entry settle
    if (S.entry < 1.6) S.entry += dt;
    const ep = reduced ? 1 : entryCurve(Math.min(S.entry, 1.6) / 1.0);
    const eDone = reduced || S.entry >= 1.6;
    // yaw: drag + inertia + gentle return to the hero view
    S.idle += dt;
    if (!S.dragging) {
      S.yaw += S.yawV * dt; S.yawV *= Math.exp(-dt * 3.2);
      if (Math.abs(S.yawV) < 0.05 && S.idle > 3.5) {
        const target = Math.round(S.yaw / TAU) * TAU;
        S.yaw += (target - S.yaw) * (1 - Math.exp(-dt * 1.1));
      }
    }
    const sway = anim ? Math.sin(t * 0.23) * 0.05 * (eDone ? 1 : ep) : 0;
    spinG.rotation.y = S.yaw + sway + (1 - ep) * -1.1;
    floatG.position.y = (1 - ep) * 3.0 + (anim ? Math.sin(t * 0.9) * 0.045 : 0);
    floatG.rotation.z = anim ? Math.sin(t * 0.6) * 0.008 - clamp(S.yawV, -3, 3) * 0.01 : 0;
    floatG.rotation.x = anim ? Math.sin(t * 0.47) * 0.006 : 0;
    const es = reduced ? 1 : 0.75 + 0.25 * ep; floatG.scale.setScalar(es);

    // progress levels
    for (const k of ["catch", "pairs", "wish"]) S.level[k] += (S.target[k] - S.level[k]) * (1 - Math.exp(-dt * (reduced ? 30 : 2.5)));
    const celeb = S.celebT < 3.5 ? Math.sin(Math.min(1, S.celebT / 3.5) * Math.PI) : 0;
    S.celebT += dt;
    const Lc = Math.max(S.level.catch, celeb), Lp = Math.max(S.level.pairs, celeb * 0.8), Lw = Math.max(S.level.wish, celeb);
    treeString.update(t, Lc, anim);
    houseString.update(t, 1, anim);
    treeGloss.emissiveIntensity = Lc * 0.14;
    ribbonMat.emissiveIntensity = Lp * 0.45; giftClay.emissiveIntensity = Lp * 0.06;
    const gc = giftSparkGeo.attributes.color;
    for (let i = 0; i < gsN; i++) { const k = Lp * Math.max(0, Math.sin((anim ? t : 1) * 2.2 + gsPh[i])) ** 3; gc.setXYZ(i, 1.0 * k, 0.82 * k, 0.5 * k); }
    gc.needsUpdate = true; giftSparks.visible = Lp > 0.01;
    // delicate crystalline snow sparkles
    const ssc = ssGeo.attributes.color;
    for (let i = 0; i < SSN; i++) {
      const tw = anim ? Math.pow(Math.max(0, Math.sin(t * ssSp[i] + ssPh[i])), 6) : ((i % 4 === 0) ? 0.55 : 0.08);
      const tc = ssTint[i];
      ssc.setXYZ(i, tc.r * tw * 0.9, tc.g * tw * 0.9, tc.b * tw * 0.9);
    }
    ssc.needsUpdate = true;
    starMat.emissiveIntensity = 0.14 + Lw * 0.85;
    starHalo.material.opacity = 0.18 + Lw * (0.72 + (anim ? Math.sin(t * 2.1) * 0.15 : 0));
    starRays.material.opacity = Lw * 0.62; starRays.material.rotation = anim ? t * 0.15 : 0;
    starHalo.visible = true; starRays.visible = Lw > 0.01;
    gems.forEach((g, i) => { const L = [S.level.catch, S.level.pairs, S.level.wish][i]; g.material.emissiveIntensity = 0.06 + L * 1.4; g.userData.glow.material.opacity = L * 0.82; });
    // star motion
    S.starSpin *= Math.exp(-dt * 1.6);
    starG.rotation.y = (anim ? Math.sin(t * 0.7) * 0.45 : 0) + S.starSpin;
    starG.position.y = 3.66 + (anim ? Math.sin(t * 1.3) * 0.035 : 0);
    // window flicker / lamp
    const flick = anim ? 0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1) : 1;
    lampGlow.material.opacity = 0.74 * flick; lampLight.intensity = 5.2 * flick;
    winGlows.forEach((g, i) => { g.material.opacity = (i === 2 ? 0.38 : 0.56) * (anim ? 0.94 + 0.06 * Math.sin(t * 2 + i) : 1); });
    // smoke
    smokeBoost *= Math.exp(-dt * 0.8);
    for (let i = 0; i < smokeN; i++) {
      const life = anim ? ((t * (0.28 + smokeBoost * 0.3) + i / smokeN) % 1) : (i / smokeN);
      const s = Math.sin(Math.min(1, life * 1.3) * Math.PI) * (0.085 + life * 0.14) * (1 + smokeBoost * 0.45);
      _p.set(smokeBase.x + life * 0.5 + Math.sin(life * 6 + i) * 0.05, smokeBase.y + life * 1.25, smokeBase.z - life * 0.18);
      _m.compose(_p, _q2.identity(), _s.set(s, s * 0.9, s)); smoke.setMatrixAt(i, _m);
    }
    smoke.instanceMatrix.needsUpdate = true;

    // pickable boing + hover
    for (const p of pickables) {
      const b = p.boing; const a = -b.x * 170 - b.v * 9; b.v += a * dt; b.x += b.v * dt;
      if (reduced) { b.x *= 0.5; b.v = 0; }
      p.hover += ((hoverId === p.id ? 1 : 0) - p.hover) * (1 - Math.exp(-dt * 10));
    }
    const sq = (p, base = 1) => { const x = clamp(p.boing.x * 0.1, -0.25, 0.25), hv = p.hover * 0.035; p.group.scale.set(base * (1 + x * 0.6 + hv), base * (1 - x + hv), base * (1 + x * 0.6 + hv)); };
    sq(pTree, 1); sq(pGifts, GIFTS.s); sq(pMail, MAIL.s);
    { const x = clamp(pStar.boing.x * 0.12, -0.3, 0.3), hv = pStar.hover * 0.12; starG.scale.setScalar(1 + Lw * 0.1 + hv - x); if (pStar.boing.v > 3) S.starSpin += dt * 6; }
    letterG.position.y = 1.36 + (anim ? Math.sin(t * 1.6) * 0.025 : 0) + pMail.hover * 0.06;
    letterG.rotation.z = 0.18 + (anim ? Math.sin(t * 1.1) * 0.04 : 0);

    // ---- capybara (soulful asymmetric lean + curious warm gaze)
    const breath = anim ? Math.sin(t * 2.0) : 0;
    S.petT += dt; S.hop += dt;
    const pt = S.petT;
    const petSquash = pt < 1.2 ? Math.sin(pt * 13) * Math.exp(-pt * 4.5) * 0.12 : 0;
    const hopY = S.hop < 0.7 ? Math.sin((S.hop / 0.7) * Math.PI) * 0.45 : 0;
    const cx = clamp(pCapy.boing.x * 0.08, -0.2, 0.2);
    capy.bodyG.scale.set(1 + 0.012 * breath + petSquash * 0.6 + cx * 0.5 + pCapy.hover * 0.02, 1 + 0.022 * breath - petSquash - cx + pCapy.hover * 0.02, 1 + 0.012 * breath + petSquash * 0.6 + cx * 0.5 + pCapy.hover * 0.02);
    capy.bodyG.position.y = hopY;
    capy.bodyG.rotation.z = 0.032 + (anim ? Math.sin(t * 0.9) * 0.022 + (pt < 1.2 ? Math.sin(pt * 9) * Math.exp(-pt * 3) * 0.08 : 0) : 0);
    S.lookX += (S.lookTX - S.lookX) * (1 - Math.exp(-dt * 3)); S.lookY += (S.lookTY - S.lookY) * (1 - Math.exp(-dt * 3));
    const happyNow = pt < 1.1;
    capy.headG.rotation.set(
      0.02 + (anim ? Math.sin(t * 0.9 + 1) * 0.028 : 0) + S.lookY * 0.08 - (happyNow ? 0.12 * Math.sin(Math.min(1, pt * 4) * Math.PI * 0.5) : 0),
      -0.25 + S.lookX * 0.22 + (anim ? Math.sin(t * 0.31) * 0.075 : 0),
      0.075 + (anim ? Math.sin(t * 0.6) * 0.042 : 0) + (happyNow ? Math.sin(pt * 8) * Math.exp(-pt * 2.5) * 0.12 : 0), "YXZ");
    // blink
    if (anim) { S.blinkT -= dt; if (S.blinkT <= 0) { S.blink = 0.0001; S.blinkT = 2.2 + Math.random() * 3.2; if (Math.random() < 0.25) S.blinkT = 0.28; } }
    let lid = 1;
    if (S.blink > 0) { S.blink += dt; const b = S.blink / 0.16; lid = b < 1 ? 1 - Math.sin(b * Math.PI) * 0.92 : 1; if (b >= 1) S.blink = 0; }
    capy.eyes.forEach((e) => { e.scale.set(1, lid, 1); e.visible = !happyNow; });
    capy.happy.forEach((h) => { h.visible = happyNow; });
    // ears
    if (anim) { S.earT -= dt; if (S.earT <= 0) { S.ear = 1; S.earT = 3 + Math.random() * 5; } }
    S.ear = Math.max(0, S.ear - dt * 2.2);
    capy.ears.forEach((e, i) => { const s = i ? 1 : -1; const baseRz = -s * (s === 1 ? 0.28 : 0.38); e.rotation.z = baseRz + s * Math.sin(S.ear * 18) * 0.22 * S.ear; });
    // mandarin wobble (spring)
    const m = S.mand; const ma = -m.x * 90 - m.v * 4.5; m.v += ma * dt; m.x += m.v * dt;
    if (anim && Math.random() < dt * 0.15) m.v += (Math.random() - 0.5) * 2.5;
    capy.mandarin.rotation.z = -0.1 + m.x * 0.08 + (anim ? Math.sin(t * 1.4) * 0.03 : 0);
    capy.mandarin.rotation.x = 0.06 + m.x * 0.05;
    // scarf tails
    capy.tails.rotation.set(anim ? Math.sin(t * 1.2) * 0.06 : 0, 0, anim ? Math.sin(t * 1.5 + 1) * 0.07 + petSquash * 0.5 : 0);
    // hearts
    capy.group.updateMatrixWorld();
    _q2.copy(capy.group.getWorldQuaternion(new THREE.Quaternion())).invert().multiply(camera.quaternion);
    for (const h of hearts) {
      if (h.life < -0.9 || h.life > 1.7) { h.m.visible = false; continue; }
      h.life += dt;
      if (h.life < 0) { h.m.visible = false; continue; }
      const L = h.life / 1.6;
      h.m.visible = L < 1;
      const pop = Math.min(1, h.life / 0.18);
      h.m.scale.setScalar((0.6 + 0.5 * Math.sin(pop * Math.PI * 0.5) + 0.1 * Math.sin(h.life * 10) * (1 - L)) * 1.0);
      h.m.position.set(h.x0 + Math.sin(h.life * 4) * 0.08 * h.d, 2.35 + (reduced ? 0.15 : L * 1.1), 0.45);
      h.m.quaternion.copy(_q2);
      h.m.material.opacity = L < 0.7 ? 1 : 1 - (L - 0.7) / 0.3;
      if (L >= 1) h.life = 9;
    }
    // sparks
    for (let i = 0; i < SPN; i++) {
      const d = spData[i];
      if (d.life <= 0) { if (spCol[i * 3] !== 0 || spCol[i * 3 + 1] !== 0) { spCol[i * 3] = spCol[i * 3 + 1] = spCol[i * 3 + 2] = 0; } continue; }
      d.life -= dt; d.v.y -= dt * 1.4; d.v.multiplyScalar(Math.exp(-dt * 1.2));
      spPos[i * 3] += d.v.x * dt; spPos[i * 3 + 1] += d.v.y * dt; spPos[i * 3 + 2] += d.v.z * dt;
      const k = Math.max(0, d.life / d.max) * (0.7 + 0.3 * Math.sin(d.life * 30));
      spCol[i * 3] = d.c.r * k; spCol[i * 3 + 1] = d.c.g * k; spCol[i * 3 + 2] = d.c.b * k;
    }
    spGeo.attributes.position.needsUpdate = true; spGeo.attributes.color.needsUpdate = true;
    // confetti
    if (confettiActive > 0) {
      confettiActive -= dt;
      let alive = 0;
      for (let i = 0; i < CFN; i++) {
        const c = cfData[i]; if (c.life <= 0) continue; c.life -= dt;
        c.v.y -= dt * 3.2; c.v.multiplyScalar(Math.exp(-dt * 1.4)); c.p.addScaledVector(c.v, dt);
        c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt;
        const s = Math.min(1, c.life * 2);
        _m.compose(c.p, _q2.setFromEuler(c.r), _s.set(s, s, s)); confetti.setMatrixAt(i, _m); alive++;
      }
      confetti.instanceMatrix.needsUpdate = true;
      if (alive === 0) confettiActive = 0;
    }
    confetti.visible = confettiActive > 0;
    // snow
    if (SNN && anim) {
      for (let i = 0; i < SNN; i++) {
        const [ph, sp] = snowSeed[i];
        let y = snowPos[i * 3 + 1] - sp * dt;
        if (y < -2.6) y = 6.5;
        snowPos[i * 3 + 1] = y; snowPos[i * 3] += Math.sin(t * 0.8 + ph) * dt * 0.08;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
  }

  // ---------- loop
  let raf = 0, last = 0, paused = false, hidden = document.hidden, activeUntil = 0, disposed = false, visibleInView = true;
  function wake(ms) { activeUntil = Math.max(activeUntil, performance.now() + ms); schedule(); }
  function schedule() {
    if (raf || paused || hidden || disposed || !visibleInView) return;
    if (reduced && performance.now() > activeUntil && !S.dragging) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (paused || hidden || disposed) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    update(dt);
    renderer.render(scene, camera);
    if (!reduced || now < activeUntil || S.dragging || Math.abs(S.yawV) > 0.02) raf = requestAnimationFrame(frame);
  }
  function onVis() { hidden = document.hidden; if (!hidden) schedule(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  document.addEventListener("visibilitychange", onVis);
  let io = null;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver((ents) => { const e = ents[ents.length - 1]; visibleInView = e.isIntersecting; if (visibleInView) schedule(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } });
    io.observe(host);
  }
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { fit(); renderOnce(); }) : null;
  if (ro) ro.observe(host); else window.addEventListener("resize", fit);
  function renderOnce() { if (disposed) return; update(0); renderer.render(scene, camera); }

  fit();
  // warm up shaders, then go
  try { renderer.compile(scene, camera); } catch (e) { /* noop */ }
  renderOnce();
  wake(reduced ? 300 : 2000);

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (raf) cancelAnimationFrame(raf); raf = 0; }, false);
  canvas.addEventListener("webglcontextrestored", () => { fit(); renderOnce(); schedule(); }, false);

  // ---------- public API
  const POS = {
    catch: () => new THREE.Vector3(TREE.x, 2.0, TREE.z),
    pairs: () => new THREE.Vector3(GIFTS.x, 1.0, GIFTS.z),
    wish: () => new THREE.Vector3(TREE.x, 3.7, TREE.z),
  };
  const BURST_COL = { catch: [PAL.amber, 0x8fe3ff, 0xff7fae, 0xfff0c8], pairs: [PAL.pink, PAL.gold, PAL.ice, 0xffffff], wish: [PAL.gold, 0xfff0c8, PAL.amber] };
  return {
    setProgress(ids) {
      const set = new Set(Array.isArray(ids) ? ids : []);
      for (const k of ["catch", "pairs", "wish"]) {
        const on = set.has(k) ? 1 : 0;
        if (on && !S.target[k] && S.progressSet) {
          burst(POS[k](), 26, BURST_COL[k], 1.4, 1.1);
          const p = k === "catch" ? pTree : k === "pairs" ? pGifts : pStar; p.boing.v += 6;
          if (k === "wish") S.starSpin += TAU;
        }
        S.target[k] = on;
        if (!S.progressSet) S.level[k] = on;
      }
      S.progressSet = true;
      wake(2500);
    },
    celebrate() {
      S.celebT = 0; S.hop = 0; S.starSpin += TAU * 2; S.mand.v += 8;
      for (const p of pickables) p.boing.v += 4;
      if (!reduced) {
        for (let i = 0; i < CFN; i++) {
          const c = cfData[i], a = Math.random() * TAU, e = 0.6 + Math.random() * 2.2;
          c.p.set(Math.cos(a) * 0.6, 2.4 + Math.random() * 0.8, Math.sin(a) * 0.6 + 0.6);
          c.v.set(Math.cos(a) * e, 4 + Math.random() * 3.5, Math.sin(a) * e);
          c.r.set(Math.random() * TAU, Math.random() * TAU, 0); c.w.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 6);
          c.life = 2.6 + Math.random() * 1.4;
        }
        confetti.count = CFN; if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
        confettiActive = 4.5;
      }
      burst(POS.wish(), 40, BURST_COL.wish, 1.8, 1.4);
      burst(POS.pairs(), 24, BURST_COL.pairs, 1.4, 1.2);
      burst(new THREE.Vector3(CAPY.x, 2.6, CAPY.z), 24, [PAL.pink, 0xffffff, PAL.gold], 1.6, 1.4);
      wake(4800);
    },
    pet() { petInternal(); },
    pause(b) {
      paused = !!b;
      if (paused) { if (raf) cancelAnimationFrame(raf); raf = 0; } else { wake(reduced ? 200 : 1000); }
    },
    dispose() {
      disposed = true; if (raf) cancelAnimationFrame(raf); raf = 0;
      if (ro) ro.disconnect(); if (io) io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
      renderer.dispose(); canvas.remove();
    },
  };
}
