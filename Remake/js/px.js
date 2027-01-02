'use strict';
// RESONANZ - Pixelwerkzeug.
// Alles im Spiel wird Pixel fuer Pixel gerechnet: keine Kantenglaettung, keine
// weichen Verlaeufe. Uebergaenge laufen ueber feste Farbreihen und ein Bayer-Raster.

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// Farben liegen als 0xAABBGGRR, so wie ImageData sie erwartet.
const hex = s => {
  const n = parseInt(s.slice(1), 16);
  return (0xff000000 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
};
const ramp = s => s.trim().split(/\s+/).map(h => hex('#' + h));
const mixc = (a, b, t) => {
  const r = lerp(a & 255, b & 255, t) | 0, g = lerp(a >> 8 & 255, b >> 8 & 255, t) | 0, l = lerp(a >> 16 & 255, b >> 16 & 255, t) | 0;
  return (0xff000000 | l << 16 | g << 8 | r) >>> 0;
};
const css = c => `rgb(${c & 255},${c >> 8 & 255},${c >> 16 & 255})`;

const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map(v => (v + .5) / 64);
const bay = (x, y) => BAYER[(y & 7) << 3 | x & 7];
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const bay4 = (x, y) => B4[(y & 3) << 2 | x & 3];
// Wert 0..1 auf eine Farbreihe, Zwischenstufen gerastert.
const pick = (r, v, x, y) => r[clamp(Math.floor(v * (r.length - 1) + bay4(x, y)), 0, r.length - 1)];

const hash = (x, y = 0, s = 0) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647 ^ 0x5bd1e995) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b); return ((h ^ h >>> 13) >>> 0) / 4294967296;
};
const noise = (x, y, s = 0, wrap = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  const w = n => wrap ? ((n % wrap) + wrap) % wrap : n;
  return lerp(lerp(hash(w(xi), yi, s), hash(w(xi + 1), yi, s), u), lerp(hash(w(xi), yi + 1, s), hash(w(xi + 1), yi + 1, s), u), v);
};
const fbm = (x, y, s = 0, o = 3, wrap = 0) => {
  let a = .5, r = 0, n = 0;
  for (let i = 0; i < o; i++) { r += a * noise(x, y, s + i * 17, wrap); n += a; x *= 2; y *= 2; wrap *= 2; a *= .5; }
  return r / n;
};
class Rng {
  constructor(s) { this.s = s >>> 0 || 1; }
  f() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  r(a, b) { return a + this.f() * (b - a); }
  i(a, b) { return Math.floor(this.r(a, b + 1)); }
  p(a) { return a[Math.floor(this.f() * a.length)]; }
}

class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  clear() { this.d.fill(0); return this; }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  wset(x, y, c) { x = ((Math.floor(x) % this.w) + this.w) % this.w; y = Math.floor(y); if (y >= 0 && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[(y | 0) * this.w + (x | 0)] : 0; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  line(x0, y0, x1, y1, c, th = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = Math.floor(th / 2);
    for (let i = 0; i <= n; i++) {
      const x = Math.round(lerp(x0, x1, i / n)), y = Math.round(lerp(y0, y1, i / n));
      if (th <= 1) this.set(x, y, c); else for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) this.set(x + a - o, y + b - o, c);
    }
    return this;
  }
  // Strich mit auslaufender Dicke
  taper(x0, y0, x1, y1, r0, r1, c) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let i = 0; i <= n; i++) { const t = i / n; this.disc(lerp(x0, x1, t), lerp(y0, y1, t), lerp(r0, r1, t), c); }
    return this;
  }
  disc(cx, cy, r, c, ry = r) {
    if (r < .6) { this.set(Math.round(cx), Math.round(cy), typeof c === 'function' ? c(0, 0, cx, cy) : c); return this; }
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const u = (x + .5 - cx - .5) / r, v = (y + .5 - cy - .5) / ry;
      if (u * u + v * v <= 1) { const k = typeof c === 'function' ? c(u, v, x, y) : c; if (k) this.set(x, y, k); }
    }
    return this;
  }
  poly(p, c) {
    let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
    for (const [x, y] of p) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    for (let y = Math.floor(y0); y <= y1; y++) {
      const xs = [], yc = y + .5;
      for (let i = 0; i < p.length; i++) {
        const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
        if ((ay <= yc) !== (by <= yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - .5); x + .5 < xs[i + 1]; x++) {
        const k = typeof c === 'function' ? c(x, y) : c; if (k) this.set(x, y, k);
      }
    }
    return this;
  }
  grid(rows, pal, ox = 0, oy = 0, flip = false) {
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) this.set(ox + (flip ? r.length - 1 - x : x), oy + y, c); } });
    return this;
  }
  blit(b, ox, oy, flip = false) {
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = b.d[y * b.w + x]; if (c) this.set(ox + (flip ? b.w - 1 - x : x), oy + y, c); }
    return this;
  }
  outline(c, diag = false) {
    const { w, h, d } = this, s = d.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (s[i]) continue;
      if (x && s[i - 1] || x < w - 1 && s[i + 1] || y && s[i - w] || y < h - 1 && s[i + w] ||
        diag && (x && y && s[i - w - 1] || x < w - 1 && y && s[i - w + 1])) d[i] = typeof c === 'function' ? c(x, y) : c;
    }
    return this;
  }
  map(f) { const { w, h, d } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) d[i] = f(d[i], x, y); } return this; }
  fillf(f) { const { w, h, d } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (c) d[y * w + x] = c; } return this; }
  canvas(into) {
    const c = into || document.createElement('canvas');
    if (!into) { c.width = this.w; c.height = this.h; }
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0);
    return c;
  }
}
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// einfarbige Fassung eines Bildes, fuer Treffer-Aufblitzen
const tinted = (cv, color) => {
  const c = mkCanvas(cv.width, cv.height), g = c.getContext('2d');
  g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c;
};
