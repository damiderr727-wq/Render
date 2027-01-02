'use strict';
// Hintergruende: je Gebiet ein stehender Himmel und drei bis vier Ebenen,
// waagerecht nahtlos. wrapY = die Ebene laeuft auch senkrecht weiter (Staemme, Pfeiler).

const BW = 640, BH = 320;
const skyBuf = (w, h, f) => { const b = new Buf(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b.d[y * w + x] = f(x, y); return b; };

function trunk(b, x, w, c, sd, o = {}) {
  // senkrechter Stamm ueber die volle Hoehe, nahtlos in y
  for (let y = 0; y < b.h; y++) {
    const a = y / b.h * TAU, sw = Math.sin(a + sd) * w * .22 + Math.sin(a * 2 + sd * 3) * w * .10, ww = w * (1 + .10 * Math.sin(a * 3 + sd));
    const l = Math.floor(x + sw - ww / 2), r = Math.floor(x + sw + ww / 2);
    for (let X = l; X <= r; X++) {
      const u = (X - l) / (r - l || 1), g = noise(X * .45, y * .05 % 16, sd * 7 | 0);
      let v = u < .12 ? .95 : .62 - u * .62 + (g > .62 ? -.28 : 0) + (g < .25 ? .16 : 0);
      b.wset(X, y, pick(c, clamp(v, 0, 1), X, y));
    }
  }
}
function leaves(b, cx, cy, r, c, sd, n = 26) {
  // Laub als Haufen kleiner Scheiben, Licht von oben
  const rn = new Rng(sd); const L = [];
  for (let i = 0; i < n; i++) { const a = rn.r(0, TAU), q = Math.sqrt(rn.f()) * r; L.push([cx + Math.cos(a) * q * 1.5, cy + Math.sin(a) * q * .7, rn.r(r * .18, r * .38)]); }
  L.sort((p, q) => p[1] < q[1] ? 1 : -1);
  for (const [x, y, q] of L) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q * (.8 + .4 * hash(x + i, y + j, sd))) {
    const v = clamp(.45 - (j * .8 + i * .3) / q * .45 - (y - cy) / r * .28, 0, 1); b.wset(x + i, Math.round(y + j), pick(c, v, Math.round(x + i), Math.round(y + j)));
  }
}
function cloud(b, cx, cy, w, h, c, sd) {
  const rn = new Rng(sd), P = [];
  const n = Math.round(w / 7); for (let i = 0; i < n; i++) { const u = rn.r(-1, 1), env = Math.pow(1 - u * u, .7); P.push([cx + u * w / 2, cy - rn.f() * h * env * .8, 4 + env * h * rn.r(.22, .42)]); }
  for (let y = Math.floor(cy - h * 1.5); y <= cy + 3; y++) for (let x = Math.floor(cx - w * .62); x < cx + w * .62; x++) {
    let best = -1e9, lit = 0; for (const [px, py, r] of P) { const dx = x - px, dy = y - py, q = r * r - dx * dx - dy * dy * (dy > 0 ? 2.2 : 1); if (q > best) { best = q; lit = (-dy * .9 - dx * .25) / r; } }
    if (best < (noise(x * .4, y * .4, sd) - .5) * 18) continue;
    const v = clamp(.50 + lit * .42 - (y - cy + h * .5) / h * .30, 0, 1); b.wset(x, y, pick(c, v, x, y));
  }
}
const ridge = (b, f, c, edge) => { for (let x = 0; x < b.w; x++) { const y0 = Math.round(f(x)); for (let y = Math.max(0, y0); y < b.h; y++) b.d[y * b.w + x] = c(x, y, y - y0); if (edge && y0 >= 0) b.set(x, y0, edge); } };

const BACK = {
  hain() {
    const S = ramp('0a1f2b 0f3540 175257 2b7772 58a08a 96c79c d6e6ae fbf6cc');
    const sky = skyBuf(BW, BH, (x, y) => { const dx = (x - 400) / 250, dy = (y - 120) / 150, g = Math.exp(-(dx * dx + dy * dy)); return pick(S, clamp(.16 + g * .80 + (fbm(x * .02, y * .03, 4, 2) - .5) * .18, 0, 1), x, y); });
    const a = new Buf(BW, BH), b = new Buf(BW, BH), c = new Buf(BW, BH), r = new Rng(41);
    const c1 = ramp('1f5f62 2c7a74 479284'), c2 = ramp('0f3a44 185058 27706c 4a9482'), c3 = ramp('081a24 0c2832 133c42 1f5a58 3a8070');
    for (let i = 0; i < 15; i++) trunk(a, i * 43 + r.r(0, 20), r.r(7, 15), c1, i * 1.7);
    for (let i = 0; i < 10; i++) leaves(a, r.r(0, BW), r.r(20, 300), r.r(18, 30), c1, 100 + i);
    for (let i = 0; i < 8; i++) { const x = i * 80 + r.r(0, 40); trunk(b, x, r.r(14, 26), c2, 9 + i * 2.3); }
    for (let i = 0; i < 9; i++) leaves(b, r.r(0, BW), r.r(0, 300), r.r(18, 34), c2, 200 + i, 30);
    for (let i = 0; i < 4; i++) { const x = 60 + i * 160 + r.r(-30, 30); trunk(c, x, r.r(30, 46), c3, 30 + i * 1.9); for (let k = 0; k < 3; k++) { const y = r.i(20, 300), s = k % 2 ? 1 : -1; for (let j = 0; j < 46; j++) { const yy = y - j * .55 - Math.sin(j * .12) * 4; for (let w = 0; w < 6 - j / 10; w++) c.wset(x + s * (14 + j), yy + w, c3[w < 1 ? 3 : 1]); } leaves(c, x + s * 60, y - 30, 20, c3, 300 + i * 9 + k, 22); } }
    return { sky, layers: [{ b: a, px: .12, py: .08, wrapY: 1 }, { b: b, px: .28, py: .2, wrapY: 1 }, { b: c, px: .5, py: .42, wrapY: 1 }], rays: '#f6f0b4' };
  },
  bruecke() {
    const S = ramp('2f6fbe 4388cf 62a4dd 8cc0e8 b6d9ee dbebee f6f2e0');
    const sky = skyBuf(BW, BH, (x, y) => { const dx = x - 470, dy = y - 74, q = Math.hypot(dx, dy); if (q < 15) return hex('#fffdf0'); if (q < 17) return hex('#ffeeb8'); return pick(S, clamp(.02 + y / BH * .95 + Math.max(0, .34 - q / 260), 0, 1), x, y); });
    const a = new Buf(BW, BH), b = new Buf(BW, BH), c = new Buf(BW, BH), d = new Buf(BW, BH);
    const C1 = ramp('a9cbe6 c6ddec e2edf0 fbf8ee'), C2 = ramp('8fa9d2 b4c5e0 dadfea fdf3ea ffffff');
    [[60, 120, 130, 30], [250, 88, 90, 22], [400, 140, 170, 34], [560, 100, 100, 24]].forEach(([x, y, w, h], i) => cloud(a, x, y, w, h, C1, 50 + i));
    [[130, 178, 220, 58], [350, 205, 190, 46], [530, 176, 230, 66]].forEach(([x, y, w, h], i) => cloud(b, x, y, w, h, C2, 70 + i));
    const M1 = ramp('7fa6cf 93b8d8 aecde0'), M2 = ramp('5d7fb0 6f95bf 8db0cd b5cfda');
    const wrapN = (x, f, s) => noise(x / BW * f, 2, s, f);
    ridge(c, x => 232 - wrapN(x, 5, 3) * 74 - wrapN(x, 20, 4) * 20, (x, y, k) => pick(M1, clamp(.9 - k / 60 - (noise(x * .11, y * .08, 5) > .55 ? .35 : 0), 0, 1), x, y));
    ridge(d, x => 268 - wrapN(x, 7, 8) * 50 - wrapN(x, 32, 9) * 12, (x, y, k) => pick(M2, clamp(1 - k / 40 - (noise(x * .13, y * .1, 15) > .55 ? .35 : 0), 0, 1), x, y));
    // ferner Aquaedukt
    for (let x = 0; x < BW; x++) { for (let y = 196; y < 203; y++) d.set(x, y, M2[y === 196 ? 3 : y < 199 ? 2 : 1]); const u = x % 32, ar = 203 + Math.sqrt(Math.max(0, 1 - ((u - 16) / 12) ** 2)) * -0; if (u < 5 || u > 27) for (let y = 203; y < 275; y++) d.set(x, y, M2[u < 2 ? 2 : 1]); else { const k = 12 - Math.sqrt(Math.max(0, 144 - (u - 16) ** 2)); for (let y = 203; y < 203 + k; y++) d.set(x, y, M2[1]); } }
    return { sky, layers: [{ b: a, px: .04, py: .03, drift: 3, y: -10 }, { b: c, px: .08, py: .05, y: 20, fill: M1[0] }, { b: b, px: .14, py: .1, drift: 7, y: 30 }, { b: d, px: .24, py: .16, y: 24, fill: M2[0] }] };
  },
  kathedrale() {
    const W = ramp('0e0b20 17122f 241c48 372c66 52438a 7866ab'), sky = skyBuf(BW, BH, (x, y) => pick(W, .22 + .16 * noise(x * .01, y * .01, 3), x, y));
    const a = new Buf(BW, BH), b = new Buf(BW, BH), c = new Buf(BW, BH);
    a.fillf((x, y) => { const ry = y % 12, rx = (x + (Math.floor(y / 12) % 2) * 10) % 20; return pick(W, .30 + (ry === 0 || rx === 0 ? -.10 : 0) + (noise(x * .06 % 38.4, y * .05, 6) - .5) * .14, x, y); });
    // Masswerkfenster mit Glas, das von aussen leuchtet
    const G = [ramp('7a2c5e c25a7c ffa08c ffe2b0'), ramp('1c4a7c 3088b0 6fd0cc dcffe0'), ramp('8a4a24 d08a38 ffcf66 fff6c8'), ramp('432c80 7450b8 b48ae0 f2dcff')];
    for (let k = 0; k < 4; k++) {
      const cx = 80 + k * 160, w = 31, y0 = 40, y1 = 262;
      const inside = (x, y, q) => { const ww = w - q; if (Math.abs(x - cx) > ww) return false; if (y > y1 - q) return false; if (y > y0 + 52) return true; const R = ww * 2, ex = Math.abs(x - cx) + ww, ey = y0 + 52 - y; return ex * ex + ey * ey < R * R; };
      for (let y = 0; y < BH; y++) for (let x = cx - w - 5; x <= cx + w + 5; x++) {
        if (!inside(x, y, -5)) continue;
        if (!inside(x, y, 0)) { a.set(x, y, x < cx ? W[5] : W[3]); continue; }
        if (!inside(x, y, 2)) { a.set(x, y, W[0]); continue; }
        const dx = x - cx, ro = Math.hypot(dx, y - (y0 + 46)), mull = Math.abs(dx) < 2 && y > y0 + 66 || Math.abs(Math.abs(dx) - 15) < 1 && y > y0 + 80;
        if (Math.abs(ro - 20) < 1.5 || mull || y > y0 + 66 && (y - y0) % 44 < 2) { a.set(x, y, W[1]); continue; }
        let g, v;
        if (ro < 20) { const an = Math.atan2(y - y0 - 46, dx), pt = Math.floor((an / TAU + 1) * 8 + .5) % 2; g = G[ro < 7 ? 2 : pt ? (k % 2 ? 1 : 0) : 3]; v = ro < 7 ? .95 : .55 + .3 * hash(Math.floor(an * 3), ro / 6 | 0, k); if (Math.abs((an / TAU + 1) * 8 % 1 - .5) > .46 && ro > 6) { a.set(x, y, W[1]); continue; } }
        else { const e = voro(x, y, 8, 60 + k); if (e[0] < .9) { a.set(x, y, W[1]); continue; } g = G[Math.floor(e[1] * 3.99)]; v = .25 + e[1] * 7 % 1 * .55 + .2 * (1 - (y - y0) / 230); }
        a.set(x, y, pick(g, clamp(v * .86, 0, 1), x, y));
      }
      // Mittelpfeiler der Wand
      const px = (cx + 80) % BW; for (let y = 0; y < BH; y++) for (let x = -9; x <= 9; x++) a.wset(px + x, y, pick(W, clamp(.62 - Math.abs(x + 4) * .05 - (Math.abs(x) % 5 === 4 ? .22 : 0), 0, 1), x & 255, y));
    }
    const col = (B, cx, w, R) => { for (let y = 0; y < BH; y++) { const cap = y > 30 && y < 58 ? Math.round((1 - Math.abs(y - 44) / 14) * 7) : 0; for (let x = -w - cap; x <= w + cap; x++) { const u = (x + w) / (2 * w); let v = .78 - u * .7 - (((x + 60) % 7) < 2 ? .24 : 0); if (cap && (y === 32 || y === 44 || y === 56)) v = .95; B.wset(cx + x, y, pick(R, clamp(v, 0, 1), x & 255, y)); } } };
    const R2 = ramp('0b0919 130f28 1e173c 2f2556 4a3c78'), R3 = ramp('070612 0c0a1c 141029 1f183a');
    for (let k = 0; k < 4; k++) col(b, 20 + k * 160, 15, R2);
    for (let k = 0; k < 4; k++) { const cx = 20 + k * 160; for (let u = 0; u <= 160; u++) { const q = Math.abs(u - 80) / 80, y = 2 + Math.pow(q, 2.6) * 44; for (let j = -6; j < 5; j++) b.wset(cx + u, y + j, R2[j < -4 ? 4 : j < 0 ? 2 : 1]); } }
    for (let k = 0; k < 2; k++) col(c, 130 + k * 320, 24, R3);
    for (let k = 0; k < 4; k++) { const x = 60 + k * 160 + (k % 2) * 30, l = 90 + k * 23 % 70; for (let y = 0; y < l; y++) if (y % 4 < 3) c.wset(x, y, R3[3]); for (let i = -14; i <= 14; i++) { c.wset(x + i, l + Math.round(i * i * .03), hex('#5a3c34')); if (i % 7 === 0) { const Y = l + Math.round(i * i * .03); c.wset(x + i, Y - 1, hex('#f4e4c8')); c.wset(x + i, Y - 2, hex('#f4e4c8')); c.wset(x + i, Y - 3, hex('#ffb850')); c.wset(x + i, Y - 4, hex('#fff2c0')); } } }
    return { sky, layers: [{ b: a, px: .16, py: .10, wrapY: 1 }, { b: b, px: .32, py: .24, wrapY: 1 }, { b: c, px: .55, py: .45, wrapY: 1 }], rays: '#c8a8ff' };
  },
  kavernen() {
    const S = ramp('060c1e 0b1a38 123058 1c5080 347fac 62b4cc a8e6e0'), sky = skyBuf(BW, BH, (x, y) => { const g = Math.exp(-(((x - 300) / 260) ** 2 + ((y - 170) / 120) ** 2)); return pick(S, clamp(.10 + g * .55 + (fbm(x * .02, y * .03, 8, 3) - .5) * .3, 0, 1), x, y); });
    const a = new Buf(BW, BH), b = new Buf(BW, BH), c = new Buf(BW, BH), r = new Rng(77);
    const cave = (B, R, f, sd, lo, hi) => { B.fillf((x, y) => { const F = (Y) => noise(x / BW * f, Y / BH * f * .6, sd, f) * .75 + noise(x / BW * f * 3, Y / BH * f * 2, sd + 5, f * 3) * .25, m = noise(x / BW * f * 3, y / BH * f * 2, sd + 5, f * 3), e = y > BH - 70 ? lerp(F(y), F(y - BH), smooth((y - BH + 70) / 70)) : F(y), ry = Math.abs(y - BH / 2) / BH; const q = e + ry * .55; if (q < lo) return 0; const k = (q - lo) * 9; return pick(R, clamp(k < .16 ? 1 : .75 - k * .5 + (m - .5) * .5, 0, 1), x, y); }); };
    const R1 = ramp('12305a 1a4674 2a6898 4a98b8'), R2 = ramp('0a1a38 102a50 1a4070 2c6494'), R3 = ramp('050b1a 08132a 0d2040 163258');
    cave(a, R1, 8, 11, .58); cave(b, R2, 6, 23, .66); cave(c, R3, 5, 37, .76);
    const cl = (B, n, h, cs, y0, y1) => { for (let i = 0; i < n; i++) { const x = r.r(20, BW - 20), y = r.r(y0, y1), k = r.i(3, 6), cc = r.p(cs), up = r.f() > .3 ? 1 : -1; for (let j = 0; j < k; j++) { const hh = r.r(h * .4, h), t = new Buf(60, Math.ceil(h) + 6); crystal(t, 30, h + 3, hh, (j - k / 2) * .22 + r.r(-.1, .1), cc, r.i(2, 4)); for (let yy = 0; yy < t.h; yy++) for (let xx = 0; xx < 60; xx++) { const q = t.d[yy * 60 + xx]; if (q) B.wset(x - 30 + xx + (j - k / 2) * 4, up > 0 ? y - t.h + yy : y + t.h - yy, q); } } } };
    cl(a, 12, 40, [ramp('2a6898 58b0cc b0ecec'), ramp('5a3c90 a070c8 e8b8f0')], 180, 300);
    cl(b, 9, 54, [ramp('1c5080 3c98c0 a0f0f0'), ramp('7a2c8c d860b8 ffc0e8')], 200, 310);
    return { sky, layers: [{ b: a, px: .12, py: .1, wrapY: 1 }, { b: b, px: .26, py: .22, wrapY: 1 }, { b: c, px: .48, py: .4, wrapY: 1 }] };
  },
  finsternis() {
    const S = ramp('0a0812 15101e 261b30 3f2c44 634656 946a66 cc9a78 f6d4a0');
    const cx = 320, cy = 96, sky = skyBuf(BW, BH, (x, y) => {
      const dx = x - cx, dy = y - cy, q = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
      if (q < 40) return q > 38.6 ? hex('#fff6d8') : hex('#050308'); if (q < 42) return hex('#ffe9b0');
      const ray = .5 + .5 * noise(an * 9 + 40, 3, 5), co = Math.exp(-(q - 42) / (14 + ray * 34));
      const st = q > 110 && hash(x, y, 9) > .9975 ? .6 : 0;
      return pick(S, clamp(.06 + co * .95 + Math.pow(y / BH, 2.4) * .62 + st, 0, 1), x, y);
    });
    const a = new Buf(BW, BH), b = new Buf(BW, BH), c = new Buf(BW, BH), r = new Rng(13);
    const wn = (x, f, s) => noise(x / BW * f, 2, s, f), A = ramp('3a2a3e 4e384a 735058'), B = ramp('1e1626 2c2032 46323f 6c4c50'), C = ramp('0c0912 14101c 20182a');
    // Ruinenstadt der Alten: schiefe Tuerme, Bogen, zerbrochene Ringe
    const tower = (G, x, y, w, h, R, tilt) => { for (let j = 0; j < h; j++) { const ww = w * (1 - j / h * .35), X = x + tilt * j; for (let i = -ww / 2; i < ww / 2; i++) { const u = (i + ww / 2) / ww; if (j > h - 8 && hash(Math.floor((X + i) / 3), x | 0, 4) * 8 < j - h + 8) continue; if (j % 17 > 6 && j % 17 < 13 && Math.abs(i) < 1.5) { G.wset(X + i, y - j, R[0]); continue; } G.wset(X + i, y - j, pick(R, clamp(.9 - u * .9 + (j % 17 < 1 ? .3 : 0), 0, 1), X + i & 1023, y - j)); } } };
    for (let i = 0; i < 16; i++) tower(a, i * 40 + r.r(0, 25), 270, r.r(8, 18), r.r(50, 130), A, r.r(-.1, .1)); ridge(a, x => 236 - wn(x, 6, 3) * 26, (x, y, k) => pick(A, clamp(.5 - k / 60, 0, 1), x, y));
    for (let i = 0; i < 8; i++) tower(b, i * 80 + r.r(0, 50), 300, r.r(16, 34), r.r(80, 170), B, r.r(-.16, .16));
    for (const [x, y, q] of [[170, 210, 54], [500, 190, 70]]) for (let an = 0; an < TAU; an += .006) { if (noise(an * 3, x, 5) > .66) continue; for (let w = 0; w < 9; w++) b.wset(x + Math.cos(an) * (q - w), y + Math.sin(an) * (q - w), B[w < 2 ? 3 : w < 6 ? 2 : 1]); }
    ridge(b, x => 262 - wn(x, 7, 6) * 30, (x, y, k) => pick(B, clamp(.55 - k / 50, 0, 1), x, y));
    ridge(c, x => 296 - wn(x, 9, 9) * 34 - (hash(x >> 1, 1, 3) > .93 ? 14 : 0), (x, y, k) => C[k < 2 ? 2 : k < 9 ? 1 : 0]);
    return { sky, layers: [{ b: a, px: .1, py: .06, y: 4, fill: A[0] }, { b: b, px: .24, py: .16, y: 10, fill: B[0] }, { b: c, px: .46, py: .34, y: 16, fill: C[0] }] };
  },
};
