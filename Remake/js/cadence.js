'use strict';
// Cadence. Rot gehoert in dieser Welt nur ihr - daran findet man sie in jedem Bild.
// Kopf: gesetztes Raster. Mantel: ein Stoffstueck mit echter Traegheit, das jedes
// Bild neu gerastert wird. Darum gibt es keine "Bilder", sondern Haltungen.

const CAD_PAL = {
  n: hex('#f3e3bd'), m: hex('#b9986c'),
  P: hex('#f2604c'), K: hex('#cc2b3a'), Q: hex('#8c1a33'), M: hex('#54102b'),
  W: hex('#fff8ea'), w: hex('#dcc6c0'), v: hex('#b095a8'),
  F: hex('#f8dcc6'), f: hex('#d9a798'), E: hex('#1b0e1f'), e: hex('#ffffff'), o: hex('#f29a8a'),
  s: hex('#ffc46b'), S: hex('#c9803f'),
  L: hex('#54415e'), l: hex('#33263f'), B: hex('#7c5a4a'), b: hex('#4c3236'),
  k: hex('#e6ffff'), j: hex('#8fe8f2'), J: hex('#3fa6c9'), G: hex('#2b6b9c'), g: hex('#f0b75a'), h: hex('#8a4f32'),
};
const CAD_OUT = hex('#1c0a1b');
const CAD_HEAD = [
  '......n.....n.....',
  '....n.n.....n.n...',
  '.....nn.....nn....',
  '.P....n.....n.....',
  '.KP....m...m...P..',
  '.KoP...PPPPP..PK..',
  '.QKoPPPPKKKKPPoK..',
  '..QKKPKKKKKKKKKQ..',
  '..QKKKKKKWWWWKKP..',
  '..QKKKKWWWWWWWWKP.',
  '.MQKKKWWWWWWWFWWP.',
  '.MQKKWWWWFWFFFFWP.',
  '.MQKKWWwFEEFFFEFP.',
  '.MQKKWWwFEEFFFEFP.',
  '.MQKKWWwFEEFFFEF..',
  '..MQKKWwfFFFFFFf..',
  '..MMQKWWwffFFFf...',
  '....MQKWWw........',
];

class Cloth {
  constructor() { this.n = 5; this.p = []; for (let i = 0; i < this.n; i++) this.p.push({ x: -i, y: i * 3, ox: -i, oy: i * 3 }); this.seg = 3.4; }
  // Weltbewegung kommt als Gegenwind an
  step(ax, ay, wx, wy, t) {
    const p = this.p; p[0].x = ax; p[0].y = ay;
    for (let i = 1; i < this.n; i++) {
      const q = p[i], vx = (q.x - q.ox) * .80, vy = (q.y - q.oy) * .80; q.ox = q.x; q.oy = q.y;
      q.x += vx + wx * (.4 + i * .18) + Math.sin(t * 3.1 + i) * .03 - .05;
      q.y += vy + .30 + wy * (.3 + i * .16);
    }
    for (let k = 0; k < 4; k++) for (let i = 1; i < this.n; i++) {
      const a = p[i - 1], q = p[i], dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - this.seg) / d;
      if (i === 1) { q.x -= dx * f; q.y -= dy * f; } else { q.x -= dx * f * .5; q.y -= dy * f * .5; a.x += dx * f * .5; a.y += dy * f * .5; }
    }
  }
}

const segd = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};

// Haltung: {run, air, vy, lean, crouch, attack, atkT, dash, wall, sit, blink, t}
const CW = 72, CH = 72, CX = 34, CY = 62;
function drawCadence(b, o, cloth) {
  const p = CAD_PAL; b.clear();
  const t = o.t || 0, ph = (o.run || 0);
  let bob = 0, lean = o.lean || 0, near = [1.5, 0], far = [-2, 0], kn = 0;
  if (o.mode === 'run') {
    // acht Phasen: Abdruck, Flug, Aufsatz, Durchgang
    const a = ph * TAU, c = Math.cos(a), s = Math.sin(a);
    near = [c * 5, -Math.max(0, s) * 4]; far = [-c * 5 - .5, -Math.max(0, -s) * 4];
    bob = -Math.abs(Math.sin(a + .5)) * 2 + .5; lean += 2;
  } else if (o.mode === 'air') {
    const f = clamp(o.vy / 200, -1, 1);
    near = [2.5 + f, -2 - (f < 0 ? 2 : 0)]; far = [-3.5, f < 0 ? 0 : -3]; lean += f < 0 ? 1 : 0;
  } else if (o.mode === 'wall') { near = [3, -3]; far = [1, 1]; lean = -2; }
  else if (o.mode === 'dash') { near = [-5, -4]; far = [-7, -2]; lean = 6; bob = 3; }
  else if (o.mode === 'sit') { bob = 5; near = [4, 0]; far = [2, 0]; }
  else if (o.mode === 'dead') { bob = 7; near = [5, 0]; far = [-5, 0]; lean = 3; }
  else { bob = Math.sin(t * 2.4) > .2 ? 0 : 1; }
  if (o.land) bob += 2;
  const atk = o.atk; // {dir:'s'|'u'|'d', t:0..1}
  if (atk && atk.dir === 's') lean += atk.t < .25 ? -1 : 3;
  if (atk && atk.dir === 'd') lean += 1;
  if (atk && atk.dir === 'u') lean -= 1;

  const hy = CY - 6 + Math.min(bob, 3), sy = CY - 17 + Math.round(bob), sx = CX + lean * .7, hx = CX + lean * .15;
  // Schwert auf dem Ruecken
  const blade = (x0, y0, x1, y1, w = 1) => {
    const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a), L = Math.hypot(x1 - x0, y1 - y0);
    const pt = (u, s) => [x0 + (x1 - x0) * u + nx * s, y0 + (y1 - y0) * u + ny * s];
    b.poly([pt(.18, -1.6 * w), pt(.8, -2 * w), pt(1, 0), pt(.8, 2 * w), pt(.18, 1.6 * w)], (x, y) => {
      const s = (x + .5 - x0) * nx + (y + .5 - y0) * ny, u = ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / L / L;
      return s < -.4 ? p.k : s < .7 ? (Math.floor(u * 7) % 3 === 1 ? p.k : p.j) : u > .55 ? p.J : p.G;
    });
    b.line(...pt(.17, -2.6), ...pt(.17, 2.6), p.g); b.line(...pt(0, 0), ...pt(.13, 0), p.h, 2); b.set(...pt(-.02, 0).map(Math.round), p.g);
  };
  const back = !atk && !o.noSword;
  if (back) { const d = o.mode === 'dash' ? 4 : 0; blade(sx + 1, sy - 5 + d, sx - 13, sy + 10 - d * 2); }

  // Beine
  const leg = (ox, [fx, fy], c, bc) => {
    const ax = hx + ox, ay = hy, ex = CX + ox * .5 + fx, ey = CY - 2 + fy, mx = (ax + ex) / 2 + 1.2, my = (ay + ey) / 2;
    b.line(ax, ay, mx, my, c, 2); b.line(mx, my, ex, ey, c, 2);
    const X = Math.round(ex), Y = Math.round(ey); b.rect(X - 1, Y, 3, 2, bc); b.set(X + 2, Y + 1, bc);
  };
  leg(-1.5, far, p.l, p.b); leg(1, near, p.L, p.B);

  // Mantel
  const q = cloth.p, off = [CX, CY];
  const backL = q.map(k => [k.x + off[0], k.y + off[1]]);
  const fh = o.mode === 'air' ? clamp(-o.vy / 90, -2, 3) : 0;
  const fx = Math.max(hx + 4.5 + (o.mode === 'run' ? Math.max(0, near[0]) * .35 : 0), sx + 1), fy = Math.min(CY - 3, hy + 3.5) + fh * .5;
  const front = [[sx + 3.5, sy + 1], [Math.max(sx, hx) + 5, sy + 6], [fx + 1, fy]];
  const tail = backL[backL.length - 1];
  const poly = [[sx - 3, sy], ...front, ...[[lerp(fx, tail[0], .4), lerp(fy, tail[1], .4) + 1.2]], tail, ...backL.slice(1, -1).reverse(), [sx - 4, sy + 1]];
  const hemA = [fx + 1, fy], hemB = tail, top = [sx, sy];
  const hemL = Math.hypot(hemA[0] - hemB[0], hemA[1] - hemB[1]) || 1;
  b.poly(poly, (x, y) => {
    const X = x + .5, Y = y + .5;
    let df = Math.min(segd(X, Y, ...front[0], ...front[1]), segd(X, Y, ...front[1], ...front[2])), db = 99;
    for (let i = 1; i < backL.length; i++) db = Math.min(db, segd(X, Y, ...backL[i - 1], ...backL[i]));
    const dh = Math.min(segd(X, Y, ...hemA, lerp(fx, tail[0], .4), lerp(fy, tail[1], .4) + 1.2), segd(X, Y, lerp(fx, tail[0], .4), lerp(fy, tail[1], .4) + 1.2, ...hemB));
    const u = df / (df + db), v = Math.hypot(X - top[0], Y - top[1]);
    if (dh < 1.15 && v > 7) return u > .7 ? p.S : p.s;
    if (u < .14) return p.P;
    const k = (u * 3.1 + Math.sin(t * 2 + v * .25) * .06) % 1;
    if (u > .84) return p.M; if (v > 4 && k > .74) return u > .5 ? p.M : p.Q;
    if (v > 4 && k < .16 && u < .6) return p.P;
    return u > .58 ? p.Q : p.K;
  });
  // Kragen: hier bricht die Silhouette ein
  b.line(sx - 3, sy, sx + 3, sy, p.M); b.set(Math.round(sx + 2), sy + 1, p.s); b.set(Math.round(sx + 1), sy + 1, p.S);
  // die lange Straehne
  const st = Math.sin(t * 2.1) * .5 + cloth.p[2].x * .1;
  for (let i = 0; i < 8; i++) { const X = Math.round(sx - .5 + st * i * .15 + (i > 5 ? -1 : 0)); b.set(X, sy + i, i < 6 ? p.W : p.w); if (i < 6) b.set(X - 1, sy + i, p.w); }

  // Kopf
  const nod = (o.mode === 'sit' ? 1 : 0) + (o.look || 0), hx0 = Math.round(sx + lean * .25) - 9, hy0 = sy - 17 + nod;
  b.grid(CAD_HEAD, p, hx0, hy0);
  if (o.blink || o.mode === 'sit' || o.mode === 'dead') {
    for (const [ex, n] of [[9, 2], [14, 1]]) for (let i = 0; i < n; i++) { b.set(hx0 + ex + i, hy0 + 12, p.F); b.set(hx0 + ex + i, hy0 + 13, p.F); b.set(hx0 + ex + i, hy0 + 14, p.E); }
  } else if (o.glow) { for (const [ex, n] of [[9, 2], [14, 1]]) for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) b.set(hx0 + ex + i, hy0 + 12 + j, p.k); }
  else { b.set(hx0 + 10, hy0 + 12, p.e); }

  // Hand und Klinge im Schlag
  if (atk) {
    const k = smooth(Math.min(1, atk.t * 2.6));
    const [a0, a1] = atk.dir === 's' ? (atk.alt ? [1.5, -1.1] : [-2.5, .95]) : atk.dir === 'u' ? [.5, -2.5] : [-.4, 2.3];
    const a = lerp(a0, a1, k), hxx = sx + 2 + Math.cos(a) * 5, hyy = sy + 5 + Math.sin(a) * 4;
    b.line(sx + 1, sy + 4, hxx, hyy, p.Q, 2); b.disc(hxx, hyy, 1, p.F);
    blade(hxx, hyy, hxx + Math.cos(a) * 17, hyy + Math.sin(a) * 17, 1.1);
  }
  b.outline(CAD_OUT);
  return b;
}
