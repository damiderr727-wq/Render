'use strict';
// Gelaende. Ein Raum wird als Ganzes gerastert: Abstandsfeld zur Luft, darin
// Steine, Quader oder Kristallflaechen, nach innen ins Dunkel. Kein Kachelmuster.

const T = 16;
const REG = {
  hain: {
    name: 'DER SCHLAFENDE HAIN', style: 'stone',
    ramp: ramp('071019 0b1c25 102c33 19454a 2c6660 4f8a73 84b184 c3d69a'), deep: hex('#071019'),
    top: ramp('1d5a4c 2f8a5c 63b866 b4e07a f2f7b0'), hang: ramp('0e2a30 17453f 2a6b50'),
    thorn: ramp('1d1626 4a2c4e 9a5b7c f0b8c0'), amb: '#a9c9c8', glow: '#fff0a8', acc: ramp('3a7f92 7fe0d8 e8fff0'),
  },
  bruecke: {
    name: 'TAUSENDSCHRITT-BRUECKE', style: 'brick',
    ramp: ramp('2a2b44 3c3f5c 545a78 747c93 979fa8 bcc0b8 dcd9c4 f5eed6'), deep: hex('#2a2b44'),
    top: ramp('4c6b52 6f9458 a3bd66 dcdc8c fff6c0'), hang: ramp('3c5548 557a50 83a860'),
    thorn: ramp('33304a 6a6480 b0acc0 f4f0f0'), amb: '#ffffff', glow: '#fff6d0', acc: ramp('c98a3c ffd070 fff6d0'),
  },
  kathedrale: {
    name: 'KATHEDRALE DER FUGEN', style: 'brick',
    ramp: ramp('0c0a1c 15112c 221b44 352b62 50427f 73629d 9f8dbb d2c2d8'), deep: hex('#0c0a1c'),
    top: ramp('6a4a3c a87848 dcae62 f7dc98 fff6d8'), hang: ramp('221b44 352b62 50427f'),
    thorn: ramp('1a1430 4b3d74 9c86c4 f0e4ff'), amb: '#8f86bd', glow: '#ffcf80', acc: ramp('a85a30 ffb850 fff2c0'),
  },
  kavernen: {
    name: 'RESONANZKAVERNEN', style: 'facet',
    ramp: ramp('050a18 0a1530 10244c 1a3c70 2a6097 4690b8 82c8d4 d4f6ea'), deep: hex('#050a18'),
    top: ramp('2a6097 3f9ec0 7fe0e0 d0fff0 ffffff'), hang: ramp('10244c 1a3c70 2a6097'),
    thorn: ramp('3a1a58 8a3a9c ec78cc ffd8f4'), amb: '#7f94c8', glow: '#9ff0ff', acc: ramp('8a3a9c f078cc ffe0f6'),
  },
  finsternis: {
    name: 'LAND DER SONNENFINSTERNIS', style: 'basalt',
    ramp: ramp('08060c 120d18 1e1624 2f2433 463646 655060 8f7478 c9aa98'), deep: hex('#08060c'),
    top: ramp('463646 7a6468 b89a8c e8cfae fff2d0'), hang: ramp('120d18 1e1624 2f2433'),
    thorn: ramp('140e18 3c2c38 8a6c64 f4d8a4'), amb: '#b9a3a6', glow: '#ffdc90', acc: ramp('a8682c ffc860 fff4c8'),
  },
};

// Nachbarschaftssuche auf einem verwackelten Gitter: naechste Zelle und Kantenabstand
function voro(x, y, s, sd) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s); let a = 1e9, b = 1e9, ax = 0, ay = 0, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const X = gx + i, Y = gy + j, px = (X + .15 + hash(X, Y, sd) * .7) * s, py = (Y + .15 + hash(X, Y, sd + 9) * .7) * s;
    const d = (x - px) * (x - px) + (y - py) * (y - py) * 1.5;
    if (d < a) { b = a; a = d; ax = px; ay = py; id = hash(X, Y, sd + 21); } else if (d < b) b = d;
  }
  return [Math.sqrt(b) - Math.sqrt(a), id, x - ax, y - ay];
}

function renderTerrain(room, R) {
  const W = room.w * T, H = room.h * T, b = new Buf(W, H), d = b.d, sd = room.seed, r = R.ramp;
  const sol = (tx, ty) => room.solid(tx, ty);
  // Abstand in Pixeln bis zur naechsten Luft (Chamfer, zwei Durchgaenge)
  const pad = 2, DW = W + 2 * pad, D = new Float32Array(DW * (H + 2 * pad)).fill(99);
  for (let y = -pad; y < H + pad; y++) { const ty = Math.floor(y / T); for (let x = -pad; x < W + pad; x++) if (!sol(Math.floor(x / T), ty)) D[(y + pad) * DW + x + pad] = 0; }
  for (let y = 1; y < H + 2 * pad; y++) for (let x = 1; x < DW - 1; x++) { const i = y * DW + x; if (D[i]) D[i] = Math.min(D[i], D[i - 1] + 1, D[i - DW] + 1, D[i - DW - 1] + 1.41, D[i - DW + 1] + 1.41); }
  for (let y = H + 2 * pad - 2; y >= 0; y--) for (let x = DW - 2; x > 0; x--) { const i = y * DW + x; if (D[i]) D[i] = Math.min(D[i], D[i + 1] + 1, D[i + DW] + 1, D[i + DW + 1] + 1.41, D[i + DW - 1] + 1.41); }
  const dist = (x, y) => D[(y + pad) * DW + x + pad];
  const fade = R.style === 'brick' ? 34 : 30;
  for (let y = 0; y < H; y++) {
    const ty = y >> 4;
    for (let x = 0; x < W; x++) {
      const m = dist(x, y); if (!m) continue;
      const tx = x >> 4, i = y * W + x;
      const topAir = !sol(tx, ty - 1), up = topAir ? (y & 15) : 99;
      const wob = noise(x * .16, y * .16, sd);
      if (up > 3 && R.style !== 'brick' && m < wob * 3.2 - .4) continue;          // Kanten ausfransen, Lauffläche bleibt
      if (up > 2 && R.style === 'brick' && m < 1.5 && hash(x >> 2, y >> 2, sd) > .86) continue;
      if (m > fade) { d[i] = hash(x >> 1, y >> 1, sd) > .985 ? r[1] : R.deep; continue; }
      let v, ck = false;
      const f = 1 - m / fade;
      if (R.style === 'brick') {
        const rh = 9, row = Math.floor((y + 1) / rh), ly = (y + 1) - row * rh, bw = 15 + Math.floor(hash(row, 3, sd) * 8), xo = x + Math.floor(hash(row, 1, sd) * 40), col = Math.floor(xo / bw), lx = xo - col * bw, id = hash(col, row, sd + 5);
        ck = ly === 0 || lx === 0; v = .40 + id * .20 + (ly === 1 ? .16 : 0) + (lx === 1 ? .07 : 0) - (ly === rh - 1 ? .12 : 0) - (lx === bw - 1 ? .08 : 0);
        v += (noise(x * .3, y * .3, sd + 2) - .5) * .16; if (id > .93) v -= .18;
      } else if (R.style === 'facet') {
        const [e, id, dx, dy] = voro(x, y + x * .25, 17, sd); ck = false;
        v = .30 + id * .34 + (-dx * .6 - dy) * .016; if (e < 1.2) v += (dx + dy < 0) ? .30 : -.20;
      } else {
        const [e, id, dx, dy] = voro(x, y, R.style === 'basalt' ? 13 : 11, sd); ck = e < (R.style === 'basalt' ? 1 : 1.3);
        v = .42 + id * .20 + (-dx * .5 - dy) * .035 + (noise(x * .35, y * .35, sd + 4) - .5) * .18;
      }
      v = v * (.22 + .78 * f * f) + .05 * f;
      if (m <= 1.5) v += .16; if (topAir && up === 0) v += .2;
      if (ck) v *= .45;
      let c = pick(r, clamp(v, 0, 1), x, y);
      if (R.style === 'basalt' && ck && f > .25) { const q = noise(x * .035, y * .035, sd + 31); if (q > .60) c = R.acc[q > .70 && m < 14 ? 1 : 0]; }
      if (R.style === 'facet' && m < 20) { const q = voro(x, y + x * .25, 17, sd)[1]; if (q > .93) c = mixc(c, R.acc[1], .45); }
      d[i] = c;
    }
  }
  // Auflagen: was oben waechst und unten haengt
  const g = R.top, hg = R.hang, st = R.style;
  for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
    if (!sol(tx, ty)) continue;
    const X = tx * T, Y = ty * T, rn = new Rng(hash(tx, ty, sd) * 1e9);
    const thornAbove = room.at(tx, ty - 1) === 2;
    if (!sol(tx, ty - 1) && ty > 0) {
      const L = !sol(tx - 1, ty), Rr = !sol(tx + 1, ty);
      if (st === 'stone' || st === 'brick' && R === REG.bruecke) {
        const thin = R === REG.bruecke;
        for (let x = 0; x < T; x++) {
          const gx = X + x, n = noise(gx * .22, ty, sd + 3), n2 = hash(gx, ty, sd + 8);
          if (thin && noise(gx * .05, ty * 3, sd + 40) < .47) continue;
          const dep = 2 + Math.floor(n * (thin ? 3 : 6)) + (n2 > .8 ? 2 : 0);
          for (let y = 0; y < dep; y++) b.set(gx, Y + y, y === 0 ? g[3] : y === 1 ? g[2] : y < dep - 1 ? g[1] : g[0]);
          const bl = thornAbove ? 0 : n2 > .45 ? 1 + Math.floor(n2 * 4.5 * n + n) : 0, ln = hash(gx, 1, sd) > .5 ? 1 : -1;
          for (let y = 1; y <= bl; y++) b.set(gx + (y > 2 ? ln : 0), Y - y, y === bl ? g[3] : g[2]);
        }
        if (!thornAbove && !thin && rn.f() > .80) { const fx = X + rn.i(2, 13), h = rn.i(4, 8), c = rn.p(R.acc.slice(1)); for (let y = 1; y < h; y++) b.set(fx, Y - y, g[1]); b.set(fx, Y - h, c); b.set(fx - 1, Y - h, R.acc[1]); b.set(fx + 1, Y - h, R.acc[1]); b.set(fx, Y - h - 1, R.acc[2]); }
      } else if (st === 'brick') {
        // Gesims mit Goldfries
        const c = r;
        for (let x = L ? -2 : 0; x < T + (Rr ? 2 : 0); x++) { b.set(X + x, Y, c[7]); b.set(X + x, Y + 1, c[6]); b.set(X + x, Y + 2, c[5]); b.set(X + x, Y + 3, (X + x) % 6 < 3 ? g[2] : g[1]); b.set(X + x, Y + 4, g[0]); b.set(X + x, Y + 5, c[1]); }
      } else if (st === 'facet') {
        for (let x = 0; x < T; x++) { const n = noise((X + x) * .3, ty, sd + 3); b.set(X + x, Y, g[3]); b.set(X + x, Y + 1, n > .4 ? g[2] : g[1]); if (n > .55) b.set(X + x, Y + 2, g[1]); }
        if (!thornAbove && rn.f() > .62) crystal(b, X + rn.i(3, 12), Y + 1, rn.i(6, 15), rn.r(-.5, .5), rn.f() > .7 ? R.acc : [r[4], r[6], r[7]], rn.i(2, 3));
      } else {
        for (let x = 0; x < T; x++) { const n = noise((X + x) * .18, ty, sd + 3); const dep = 1 + Math.floor(n * 4); for (let y = 0; y < dep; y++) b.set(X + x, Y + y, y === 0 ? g[3] : y === 1 ? g[2] : g[1]); if (hash(X + x, ty, sd) > .93) b.set(X + x, Y - 1, g[2]); }
        if (!thornAbove && rn.f() > .72) { const h = rn.i(5, 13), fx = X + rn.i(3, 12), ln = rn.r(-.5, .5); for (let y = 0; y < h; y++) { const w = y < h * .5 ? 2 : 1; for (let k = 0; k < w; k++) b.set(fx + k + ln * y, Y - y, k ? r[2] : r[5]); } }
      }
    }
    if (!sol(tx, ty + 1) && ty < room.h - 1 && room.at(tx, ty + 1) !== 2) {
      const B = Y + T;
      if (st === 'stone' || R === REG.bruecke) { for (let k = 0; k < 3; k++) if (rn.f() > .45) { const x = X + rn.i(0, 15), l = rn.i(3, st === 'stone' ? 20 : 11); for (let y = -2; y < l; y++) { b.set(x + Math.round(Math.sin(y * .5 + x) * .7), B + y, hg[y > l - 4 ? 2 : 1]); if (y % 4 === 2) b.set(x + (y % 8 === 2 ? 1 : -1), B + y, hg[2]); } } }
      else if (st === 'facet' && rn.f() > .5) { const l = rn.i(5, 16), x0 = X + rn.i(3, 12); for (let y = -1; y < l; y++) { const w = Math.round((1 - y / l) * 3); for (let x = -w; x <= w; x++) b.set(x0 + x, B + y, x < 0 ? r[4] : x === 0 ? r[3] : r[2]); } }
      else if (st === 'basalt' && rn.f() > .5) { const l = rn.i(4, 12), x0 = X + rn.i(3, 12); for (let y = -1; y < l; y++) { const w = Math.round((1 - y / l) * 2); for (let x = -w; x <= w; x++) b.set(x0 + x, B + y, x < 0 ? r[3] : r[1]); } }
      else if (st === 'brick') for (let x = 0; x < T; x++) { b.set(X + x, B - 1, r[2]); b.set(X + x, B - 3, r[4]); if ((X + x) % 8 < 4) { b.set(X + x, B, r[3]); b.set(X + x, B + 1, r[2]); } }
    }
  }
  // Dornen
  const th = R.thorn;
  for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) if (room.at(tx, ty) === 2) {
    const X = tx * T, Y = ty * T, rn = new Rng(hash(tx, ty, sd + 77) * 1e9);
    const dir = sol(tx, ty + 1) ? 0 : sol(tx, ty - 1) ? 2 : sol(tx - 1, ty) ? 1 : 3;
    for (let k = 0; k < 4; k++) {
      const p = 2 + k * 4 + rn.i(-1, 1), l = rn.i(9, 14), ln = rn.r(-.25, .25);
      for (let y = -1; y < l; y++) { const w = y < l * .35 ? 2 : y < l * .75 ? 1 : 0; for (let x = -w; x <= w; x++) { const u = Math.round(p + x + ln * y), c = y > l - 3 ? th[3] : x < 0 ? th[2] : x === 0 ? th[1] : th[0];
        if (dir === 0) b.set(X + u, Y + 15 - y, c); else if (dir === 2) b.set(X + u, Y + y, c); else if (dir === 1) b.set(X + y, Y + u, c); else b.set(X + 15 - y, Y + u, c); } }
    }
  }
  return b;
}

// Ein Kristall: zwei Flaechen, Lichtkante, Spitze
function crystal(b, x, y, h, lean, c, w = 3) {
  for (let i = 0; i < h; i++) {
    const t = i / h, ww = t > .72 ? Math.max(0, Math.round(w * (1 - t) / .28)) : w - (t < .1 ? 1 : 0), X = x + lean * i;
    for (let k = -ww; k <= ww; k++) b.set(Math.round(X) + k, y - i, k === -ww ? c[2] : k <= 0 ? c[1] : k === ww ? c[0] : (i + k) % 7 === 0 ? c[1] : c[0]);
  }
}
