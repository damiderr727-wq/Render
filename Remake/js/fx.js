'use strict';
// Licht, Funken, Hiebspuren.

const _light = new Map();
// Lichtkreis in harten, gerasterten Stufen - kein weicher Verlauf
function lightCv(r, col, pow = 1) {
  const k = r + col + pow; let c = _light.get(k); if (c) return c;
  const C = hex(col), b = new Buf(r * 2, r * 2), N = 6;
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
    const q = 1 - Math.hypot(x - r + .5, y - r + .5) / r; if (q <= 0) continue;
    const v = Math.floor(Math.pow(q, pow) * N + bay4(x, y) * .9) / N; if (v > 0) b.d[y * r * 2 + x] = mixc(hex('#000000'), C, Math.min(1, v));
  }
  c = b.canvas(); _light.set(k, c); return c;
}

// Die Hiebspur: eine Sichel, die sich nach vorn zieht und hinten ausfranst.
const _slash = new Map();
function slashCv(dir, alt, fr, wp) {
  const key = dir + alt + fr + wp.id; let c = _slash.get(key); if (c) return c;
  const S = 120, M = 60, b = new Buf(S, S), R = wp.reach, pal = wp.pal.map(hex);
  const p = [.45, .8, 1, 1, 1][fr], tail = [0, .05, .25, .55, .78][fr], thin = [1, 1, .85, .55, .28][fr];
  const base = dir === 's' ? 0 : dir === 'u' ? -Math.PI / 2 : Math.PI / 2, sw = wp.sweep;
  if (wp.thrust && dir === 's' || wp.thrust) {
    const L = R * (.5 + .5 * p), h = 5 * thin; for (let i = 8 + tail * R * .6; i < L; i++) { const u = i / L, w = h * Math.pow(Math.sin(Math.min(1, u * 1.02) * Math.PI * .93), .8); for (let j = -Math.ceil(w); j <= w; j++) { const a = Math.abs(j) / (w + .01); if (u < .35 && bay4(i, j & 3) > u * 2.6) continue; const X = Math.cos(base) * i - Math.sin(base) * j, Y = Math.sin(base) * i + Math.cos(base) * j; b.set(M + X, M + Y, a < .4 ? pal[0] : a < .8 ? pal[1] : pal[2]); } }
  } else for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let dx = x - M + .5, dy = y - M + .5; if (alt) { if (dir === 's') dy = -dy; else dx = -dx; }
    // in das Achsensystem des Hiebs drehen; Mittelpunkt leicht hinter der Hand
    let u = dx * Math.cos(-base) - dy * Math.sin(-base), v = dx * Math.sin(-base) + dy * Math.cos(-base);
    v *= 1.18; u += 4; const r = Math.hypot(u, v), an = Math.atan2(v, u), s = (an + sw) / (sw * 1.9); // 0 Anfang .. 1 Spitze
    if (s < tail || s > p) continue; const q = (s - tail) / (p - tail + .001);
    const rad = (R + 2) * (1 - .30 * Math.pow(Math.abs(s - .46) * 2, 2.3)), th = wp.thick * thin * Math.pow(Math.sin(Math.PI * clamp(q * .96 + .02, 0, 1)), .65);
    const e = (rad - r) / th; if (e < 0 || e > 1) continue; if (q < .4 && bay4(x, y) > q * 2.6 + .05) continue;
    b.d[y * S + x] = e < .16 ? pal[1] : e < .52 ? pal[0] : e < .78 ? pal[1] : pal[2];
  }
  c = b.canvas(); _slash.set(key, c); return c;
}

const FX = {
  p: [], rings: [], add(o) { if (this.p.length < 420) this.p.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, l: .5, t: 0, s: 1, c: ['#fff'], dr: 1 }, o)); },
  burst(x, y, n, o = {}) { for (let i = 0; i < n; i++) { const a = o.a !== undefined ? o.a + (Math.random() - .5) * (o.sp || 1) : Math.random() * TAU, v = (o.v || 90) * (.35 + Math.random() * .8); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g === undefined ? 260 : o.g, l: (o.l || .45) * (.6 + Math.random() * .7), s: o.s || (Math.random() > .6 ? 2 : 1), c: o.c || ['#ffffff', '#8fe8f2', '#3fa6c9'], dr: o.dr || .96 }); } },
  ring(x, y, r, c, l = .35, w = 2) { this.rings.push({ x, y, r, c, l, t: 0, w }); },
  step() {
    for (const q of this.p) { q.t += DT; q.vx *= q.dr; q.vy = q.vy * q.dr + q.g * DT; q.x += q.vx * DT; q.y += q.vy * DT; }
    this.p = this.p.filter(q => q.t < q.l); for (const r of this.rings) r.t += DT; this.rings = this.rings.filter(r => r.t < r.l);
  },
  draw(g, cx, cy) {
    for (const q of this.p) { g.fillStyle = q.c[Math.min(q.c.length - 1, Math.floor(q.t / q.l * q.c.length))]; const s = q.t > q.l * .7 ? 1 : q.s; g.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), s, s); }
    for (const r of this.rings) { const k = smooth(r.t / r.l), R = r.r * k, n = Math.max(12, R * 3 | 0); g.fillStyle = r.c; const w = r.t > r.l * .6 ? 1 : r.w; for (let i = 0; i < n; i++) { if (k > .55 && (i % 5) < (k - .5) * 8) continue; const a = i / n * TAU; g.fillRect(Math.round(r.x - cx + Math.cos(a) * R), Math.round(r.y - cy + Math.sin(a) * R * (r.fy || 1)), w, w); } }
  },
};
