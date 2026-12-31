// Netzbau: kleine Geometrie-Bibliothek ohne Three.js, laeuft in Node, Worker und Browser gleich.
// Zwei Arten von Flaechen:
//   A  Architektur - ebene Tafeln mit eigener Flaeche in der Lightmap
//   P  Teile       - Licht je Eckpunkt
// Konvention: Vorderseite gegen den Uhrzeigersinn, y ist oben, Meter.
import { STOFFE, farbe } from './stoffe.js'; import { MODELLE } from './daten_modelle.js';

export function zufall(saat) { let a = saat >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const { min, max, abs, sin, cos, PI, sqrt, hypot, ceil, floor, round } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

const AUF = new Map();
/** Modell auspacken: Punkte (Meter), Normalen, UV, Dreiecke */
function auspacken(name) {
  let q = AUF.get(name); if (q) return q; const m = MODELLE[name]; if (!m) throw Error('Modell ' + name);
  const s = atob(m.d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
  const n = m.n, P = new Uint16Array(b.buffer, 0, n * 3), U = new Uint16Array(b.buffer, n * 6, n * 2), I = new Uint16Array(b.buffer, n * 10, m.i), N = new Int8Array(b.buffer, n * 10 + m.i * 2, n * 3), p = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { const k = i % 3; p[i] = m.lo[k] + P[i] / 65535 * (m.hi[k] - m.lo[k]); }
  AUF.set(name, q = { n, p, N, U, I, m }); return q;
}
/** Farbe nur als leichte Toenung: das Bild bringt seine eigene mit */
const zart = h => { const c = farbe(h), g = max(...c) || 1; return c.map(v => .62 + .38 * v / g); };

export class Eimer {
  constructor(art, stoff) { this.art = art; this.stoff = stoff; this.p = []; this.n = []; this.uv = []; this.c = []; this.lm = []; this.i = []; this.wer = []; }
  get zahl() { return this.p.length / 3; }
}

export class Netz {
  constructor(dichte = 14) {
    this.eimer = new Map(); this.tafeln = []; this.dichte = dichte;
    this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.stapel = [];
    this.stoffName = 'putz'; this.ton = [1, 1, 1]; this.glanz = 0; this.wer = 0; this.versatz = [0, 0];
    this.sperren = []; this.lampen = []; this.fenster = []; this.gehbar = []; this.strahlen = []; this.punkte = {};
    this.zz = zufall(1);
  }
  // ---- Zustand
  stoff(name, ton, glanz = 0) { if (!STOFFE[name]) throw Error('Stoff ' + name); this.stoffName = name; this.ton = ton ? farbe(ton) : [1, 1, 1]; this.glanz = glanz; return this; }
  neu() { this.versatz = [this.zz(), this.zz()]; }
  bei(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) {
    this.stapel.push(this.M); const M = this.M;
    const cy = cos(ry), sy = sin(ry), cx = cos(rx), sx = sin(rx), cz = cos(rz), sz = sin(rz);
    const S = Array.isArray(s) ? s : [s, s, s];
    // R = Ry * Rx * Rz
    const R = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx];
    const N = new Array(12);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) N[c * 3 + r] = (M[r] * R[c * 3] + M[3 + r] * R[c * 3 + 1] + M[6 + r] * R[c * 3 + 2]) * S[c];
    for (let r = 0; r < 3; r++) N[9 + r] = M[r] * x + M[3 + r] * y + M[6 + r] * z + M[9 + r];
    this.M = N; try { fn(this); } finally { this.M = this.stapel.pop(); }
    return this;
  }
  P(x, y, z) { const M = this.M; return [M[0] * x + M[3] * y + M[6] * z + M[9], M[1] * x + M[4] * y + M[7] * z + M[10], M[2] * x + M[5] * y + M[8] * z + M[11]]; }
  // Normalen richtig bei ungleicher Skalierung: Kofaktoren
  D(x, y, z) {
    const M = this.M, a = [M[0], M[1], M[2]], b = [M[3], M[4], M[5]], c = [M[6], M[7], M[8]];
    const A = kreuz(b, c), B = kreuz(c, a), C = kreuz(a, b);
    return norm([A[0] * x + B[0] * y + C[0] * z, A[1] * x + B[1] * y + C[1] * z, A[2] * x + B[2] * y + C[2] * z]);
  }
  E(art = 'P') {
    const k = art + '|' + this.stoffName; let e = this.eimer.get(k);
    if (!e) this.eimer.set(k, e = new Eimer(art, this.stoffName)); return e;
  }
  punkt(e, x, y, z, nx, ny, nz, u, v) {
    const p = this.P(x, y, z), n = this.D(nx, ny, nz), k = e.zahl;
    e.p.push(p[0], p[1], p[2]); e.n.push(n[0], n[1], n[2]); e.uv.push(u, v); e.c.push(this.ton[0], this.ton[1], this.ton[2], this.glanz); return k;
  }
  tri(e, a, b, c) { e.i.push(a, b, c); e.wer.push(this.wer); }
  vier(e, a, b, c, d) { this.tri(e, a, b, c); this.tri(e, a, c, d); }

  // M/NW: Lage im Raum, der Lichtbacker misst in Weltkoordinaten.
  // ---- Architekturtafel mit Lightmap. o Ursprung, U nach rechts, V nach oben, Normale U x V.
  // loecher: [x,y,w,h]; zonen: [{bis, stoff, ton}] von unten; ohne zonen gilt der aktuelle Stoff
  tafel(o, U, V, w, h, { loecher = [], zonen = null, uv0 = [0, 0], dicht = 1, dreh = 0, ganz = 0 } = {}) {
    const N = kreuz(U, V), T = { o, U, V, N, w, h, d: this.dichte * dicht, wer: this.wer, M: this.M, NW: this.D(...N) }; this.tafeln.push(T); const id = this.tafeln.length - 1;
    const z = zonen || [{ bis: h, stoff: this.stoffName, ton: this.ton }];
    const xs = new Set([0, w]), ys = new Set([0, h]);
    for (const l of loecher) { xs.add(min(w, max(0, l[0]))); xs.add(min(w, max(0, l[0] + l[2]))); ys.add(min(h, max(0, l[1]))); ys.add(min(h, max(0, l[1] + l[3]))); }
    for (const q of z) ys.add(min(h, q.bis));
    const X = [...xs].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b), alt = [this.stoffName, this.ton];
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) {
      const x0 = X[i], x1 = X[i + 1], y0 = Y[j], y1 = Y[j + 1]; if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) continue;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      if (loecher.some(l => mx > l[0] && mx < l[0] + l[2] && my > l[1] && my < l[1] + l[3])) continue;
      const q = z.find(q => my < q.bis) || z[z.length - 1], qi = z.indexOf(q), yb = qi > 0 ? z[qi - 1].bis : 0;
      this.stoffName = q.stoff; this.ton = q.ton ? farbe(q.ton) : [1, 1, 1];
      const S = STOFFE[q.stoff], e = this.E('A'), b = e.zahl;
      for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
        const p = this.P(o[0] + U[0] * x + V[0] * y, o[1] + U[1] * x + V[1] * y, o[2] + U[2] * x + V[2] * y), n = this.D(...N);
        e.p.push(...p); e.n.push(...n); e.c.push(...this.ton, this.glanz);
        let u = x + uv0[0], v = y - yb + uv0[1]; if (ganz) { u = x / w * S.mx; v = y / h * S.my; }
        e.uv.push((dreh ? v : u) / S.mx, (dreh ? u : v) / S.my); e.lm.push(id, x, y);
      }
      this.vier(e, b, b + 1, b + 2, b + 3);
    }
    [this.stoffName, this.ton] = alt; return id;
  }

  // ---- Teile
  viereck(a, b, c, d, { uv = null, teil = 1, doppel = 0 } = {}) {
    const S = STOFFE[this.stoffName], e = this.E(), n = norm(kreuz(sub(b, a), sub(d, a))), w = hypot(...sub(b, a)), h = hypot(...sub(d, a));
    const nu = max(1, ceil(w / teil)), nv = max(1, ceil(h / teil)), U = uv || [0, 0, w / S.mx, h / S.my], o = uv ? [0, 0] : this.versatz, b0 = e.zahl;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv, q = k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t;
      this.punkt(e, q(0), q(1), q(2), ...n, U[0] + (U[2] - U[0]) * s + o[0], U[1] + (U[3] - U[1]) * t + o[1]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = b0 + j * (nu + 1) + i; this.vier(e, k, k + 1, k + nu + 2, k + nu + 1); }
    if (doppel) this.viereck(b, a, d, c, { uv: uv && [uv[2], uv[1], uv[0], uv[3]], teil });
  }
  // Kiste: x,z Mitte, y Unterkante. f = Fase; ohne: Zeichenkette der weggelassenen Seiten (u o l r v h)
  kiste(x, y, z, w, h, d, f = .008, { ohne = '', teil = .5, laengs = null } = {}) {
    const S = STOFFE[this.stoffName], e = this.E(); this.neu(); f = min(f, w * .45, h * .45, d * .45);
    const cx = x, cy = y + h / 2, cz = z, H = [w / 2, h / 2, d / 2], sp = [w, h, d].map(s => max(1, ceil((s - 2 * f) / teil)));
    const seiten = [['r', 0, 1, 2, 1], ['l', 0, -1, 1, 2], ['o', 1, 1, 0, 2], ['u', 1, -1, 2, 0], ['v', 2, 1, 1, 0], ['h', 2, -1, 0, 1]];
    const ecke = {};
    for (const [nm, ax, sg, a1, a2] of seiten) {
      if (ohne.includes(nm)) continue;
      const n1 = sp[a1], n2 = sp[a2], b0 = e.zahl, L1 = [w, h, d][a1], L2 = [w, h, d][a2], lang = laengs === null ? L1 >= L2 : a1 === laengs || (a2 !== laengs && L1 >= L2);
      const N = [0, 0, 0]; N[ax] = sg;
      for (let j = 0; j <= n2; j++) for (let i = 0; i <= n1; i++) {
        const q = [0, 0, 0]; q[ax] = sg * H[ax]; q[a1] = -H[a1] + f + (L1 - 2 * f) * i / n1; q[a2] = -H[a2] + f + (L2 - 2 * f) * j / n2;
        const s = q[a1] + H[a1], t = q[a2] + H[a2];
        this.punkt(e, cx + q[0], cy + q[1], cz + q[2], ...N, (lang ? s : t) / S.mx + this.versatz[0], (lang ? t : s) / S.my + this.versatz[1]);
      }
      // Kreuzprodukt a1 x a2 muss in sg*ax zeigen
      const E1 = [0, 0, 0], E2 = [0, 0, 0]; E1[a1] = 1; E2[a2] = 1; const dreh = kreuz(E1, E2)[ax] * sg < 0;
      for (let j = 0; j < n2; j++) for (let i = 0; i < n1; i++) { const k = b0 + j * (n1 + 1) + i; dreh ? this.vier(e, k, k + n1 + 1, k + n1 + 2, k + 1) : this.vier(e, k, k + 1, k + n1 + 2, k + n1 + 1); }
      ecke[ax + ':' + sg] = { b0, n1, n2, a1, a2 };
    }
    if (f <= 0) return;
    const randpunkt = (s, ax2, sg2, t) => { // Punkt auf Seite s am Rand zu (ax2,sg2), Laufindex t entlang der dritten Achse
      if (s.a1 === ax2) return s.b0 + t * (s.n1 + 1) + (sg2 > 0 ? s.n1 : 0); return s.b0 + (sg2 > 0 ? s.n2 : 0) * (s.n1 + 1) + t; };
    for (const [ax, bx] of [[0, 1], [1, 2], [2, 0]]) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      const A = ecke[ax + ':' + s1], B = ecke[bx + ':' + s2]; if (!A || !B) continue; const c3 = 3 - ax - bx, n = sp[c3];
      for (let t = 0; t < n; t++) { const a0 = randpunkt(A, bx, s2, t), a1 = randpunkt(A, bx, s2, t + 1), b0 = randpunkt(B, ax, s1, t), b1 = randpunkt(B, ax, s1, t + 1); s1 * s2 > 0 ? this.vier(e, a0, b0, b1, a1) : this.vier(e, a0, a1, b1, b0); }
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const A = ecke['0:' + sx], B = ecke['1:' + sy], C = ecke['2:' + sz]; if (!A || !B || !C) continue;
      const eck = (s, g) => s.b0 + (g[s.a2] > 0 ? s.n2 : 0) * (s.n1 + 1) + (g[s.a1] > 0 ? s.n1 : 0), g = [sx, sy, sz], a = eck(A, g), b = eck(B, g), c = eck(C, g);
      sx * sy * sz > 0 ? this.tri(e, a, b, c) : this.tri(e, a, c, b);
    }
  }
  // Drehkoerper: profil [[r,y],...] von unten nach oben (aussen). Doppelte Punkte = harte Kante.
  dreh(x, y, z, profil, seg = 14, { von = 0, bis = 2 * PI, uvm = null, innen = 0 } = {}) {
    const S = STOFFE[this.stoffName], e = this.E(); this.neu(); const n = profil.length, b0 = e.zahl; let l = 0;
    const rm = max(...profil.map(p => p[0]));
    for (let k = 0; k < n; k++) {
      const p = profil[k], a = k > 0 && hypot(p[0] - profil[k - 1][0], p[1] - profil[k - 1][1]) > 1e-6 ? profil[k - 1] : null, b = k < n - 1 && hypot(p[0] - profil[k + 1][0], p[1] - profil[k + 1][1]) > 1e-6 ? profil[k + 1] : null;
      let nr = 0, ny = 0; for (const [q, w] of [[a, 1], [b, -1]]) if (q) { const dr = (p[0] - q[0]) * w, dy = (p[1] - q[1]) * w, L = hypot(dr, dy); nr += dy / L; ny -= dr / L; }
      const L = hypot(nr, ny) || 1; nr /= L; ny /= L; if (innen) { nr = -nr; ny = -ny; } if (a) l += hypot(p[0] - a[0], p[1] - a[1]);
      for (let i = 0; i <= seg; i++) { const w = von + (bis - von) * i / seg, c = cos(w), s = sin(w); this.punkt(e, x + p[0] * c, y + p[1], z + p[0] * s, nr * c, ny, nr * s, (uvm ? i / seg * uvm : (w - von) * rm / S.mx) + this.versatz[0], l / S.my + this.versatz[1]); }
    }
    for (let k = 0; k < n - 1; k++) { if (hypot(profil[k][0] - profil[k + 1][0], profil[k][1] - profil[k + 1][1]) < 1e-6) continue;
      for (let i = 0; i < seg; i++) { const a = b0 + k * (seg + 1) + i, b = a + seg + 1; innen ? this.vier(e, a, a + 1, b + 1, b) : this.vier(e, a, b, b + 1, a + 1); } }
  }
  zyl(x, y, z, r, h, seg = 12, r2 = r, { deckel = 3, fase = 0 } = {}) {
    const p = []; if (deckel & 1) p.push([0.0001, 0], [r - fase, 0]); if (fase) p.push([r, fase]); else p.push([r, 0]); if (h > .8) p.push([(r + r2) / 2, h / 2]);
    if (fase) p.push([r2, h - fase]); else p.push([r2, h]); if (deckel & 2) p.push([r2 - fase, h], [0.0001, h]);
    // harte Kanten durch Verdoppeln
    const q = []; p.forEach((v, i) => { q.push(v); if (!fase && i > 0 && i < p.length - 1 && !(h > .8 && v[1] === h / 2) && ((v[1] === 0 && deckel & 1 && v[0] === r) || (v[1] === h && deckel & 2 && v[0] === r2))) q.push(v); });
    this.dreh(x, y, z, q.filter((v, i) => i < 2 || !(v === q[i - 1] && v === q[i - 2])), seg);
  }
  kugel(x, y, z, r, seg = 12, ry = r, von = 0, bis = 1) { const k = max(4, seg >> 1), p = []; for (let i = 0; i <= k; i++) { const a = -PI / 2 + PI * (von + (bis - von) * i / k); p.push([max(1e-4, r * cos(a)), ry * sin(a)]); } this.dreh(x, y, z, p, seg); }
  // Rohr entlang von Punkten, weich; r Zahl oder Funktion t->r
  rohr(pts, r = .02, seg = 8, { glatt = 4, zu = 0, enden = 1 } = {}) {
    const S = STOFFE[this.stoffName], e = this.E(); this.neu(); let q = zu && glatt <= 1 ? [...pts, pts[0]] : pts;
    if (glatt > 1 && pts.length > 2) { q = []; const n = pts.length, g = i => zu ? pts[(i + n) % n] : pts[min(n - 1, max(0, i))];
      for (let i = 0; i < (zu ? n : n - 1); i++) for (let k = 0; k < glatt; k++) { const t = k / glatt, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; q.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
      if (!zu) q.push(pts[n - 1]); else q.push(q[0]); }
    const n = q.length, b0 = e.zahl; let N = null, L = 0, R = typeof r === 'function' ? r : () => r;
    for (let k = 0; k < n; k++) {
      const T = norm(sub(q[min(n - 1, k + 1)], q[max(0, k - 1)])); if (zu && (k === 0 || k === n - 1)) { const t2 = norm(sub(q[1], q[n - 2])); T[0] = t2[0]; T[1] = t2[1]; T[2] = t2[2]; }
      if (!N) N = norm(kreuz(T, abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0])); else { const d = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; N = norm([N[0] - T[0] * d, N[1] - T[1] * d, N[2] - T[2] * d]); }
      const B = kreuz(T, N), rr = R(k / (n - 1)); if (k) L += hypot(...sub(q[k], q[k - 1]));
      for (let i = 0; i <= seg; i++) { const w = i / seg * 2 * PI, c = cos(w), s = sin(w), d = [N[0] * c + B[0] * s, N[1] * c + B[1] * s, N[2] * c + B[2] * s]; this.punkt(e, q[k][0] + d[0] * rr, q[k][1] + d[1] * rr, q[k][2] + d[2] * rr, ...d, L / S.mx + this.versatz[0], i / seg * max(.12, 6 * rr) / S.my + this.versatz[1]); }
    }
    for (let k = 0; k < n - 1; k++) for (let i = 0; i < seg; i++) { const a = b0 + k * (seg + 1) + i, b = a + seg + 1; this.vier(e, a, a + 1, b + 1, b); }
    if (enden && !zu) for (const [k, sg] of [[0, -1], [n - 1, 1]]) { const T = norm(sub(q[min(n - 1, k + 1)], q[max(0, k - 1)])).map(v => v * sg), c = this.punkt(e, ...q[k], ...T, 0, 0); for (let i = 0; i < seg; i++) { const a = b0 + k * (seg + 1) + i; sg > 0 ? this.tri(e, c, a, a + 1) : this.tri(e, c, a + 1, a); } }
  }
  /** Gescanntes Moebel aus daten_modelle.js. s: Massstab oder [x, y, z] */
  modell(name, { s = 1, ton = null, zwei = 0 } = {}) {
    const q = auspacken(name); this.stoff('m_' + name); if (ton) this.ton = zart(ton); const e = this.E(), { p, N, U, I } = q;
    for (const d of zwei ? [1, -1] : [1]) { // Borsten und andere Karten: Rueckseite noch einmal, Normale gewendet
      const b = e.zahl; this.bei(0, 0, 0, 0, () => { for (let i = 0; i < q.n; i++) { const k = i * 3; this.punkt(e, p[k], p[k + 1], p[k + 2], d * N[k], d * N[k + 1], d * N[k + 2], U[i * 2] / 65535, U[i * 2 + 1] / 65535); } }, s);
      for (let i = 0; i < I.length; i += 3) d > 0 ? this.tri(e, b + I[i], b + I[i + 1], b + I[i + 2]) : this.tri(e, b + I[i], b + I[i + 2], b + I[i + 1]);
    }
    return q.m;
  }
  // Freie Flaeche f(u,v)->[x,y,z], Normalen aus Differenzen, Vorderseite dU x dV
  flaeche(nu, nv, f, { uv = null, zwei = 0 } = {}) {
    const S = STOFFE[this.stoffName], e = this.E(); this.neu(); const b0 = e.zahl, h = 1e-3;
    const p0 = f(0, 0), wu = hypot(...sub(f(1, 0), p0)) || hypot(...sub(f(1, 1), f(0, 1))), wv = hypot(...sub(f(0, 1), p0)) || 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v), nr = (u, v) => kreuz(sub(f(min(1, u + h), v), f(max(0, u - h), v)), sub(f(u, min(1, v + h)), f(u, max(0, v - h)))); let q = nr(u, v);
      if (hypot(...q) < 1e-9) q = nr(u + (u < .5 ? .01 : -.01), v + (v < .5 ? .01 : -.01)); const n = norm(q); // an Polen faellt alles auf einen Punkt: Nachbar nehmen
      const t = uv ? uv(u, v) : [u * wu / S.mx + this.versatz[0], v * wv / S.my + this.versatz[1]]; this.punkt(e, ...p, ...n, ...t);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = b0 + j * (nu + 1) + i; this.vier(e, k, k + 1, k + nu + 2, k + nu + 1); if (zwei) this.vier(e, k, k + nu + 1, k + nu + 2, k + 1); }
  }
  // Profilleiste: profil [[raus, hoch],...] von unten nach oben, entlang a->b, N zeigt in den Raum. Raumseite links von a->b gesehen (b-a) x hoch = N
  leiste(profil, a, b, { teil = .6 } = {}) {
    const S = STOFFE[this.stoffName], e = this.E(); this.neu(); const d = sub(b, a), L = hypot(...d), T = norm(d), N = kreuz(T, [0, 1, 0]), n = max(1, ceil(L / teil)), m = profil.length;
    for (let k = 0; k < m - 1; k++) { const p = profil[k], q = profil[k + 1], dr = q[0] - p[0], dy = q[1] - p[1], l = hypot(dr, dy) || 1, nr = dy / l, ny = -dr / l, b0 = e.zahl;
      for (let i = 0; i <= n; i++) { const t = L * i / n; for (const [r, w] of [[p, 0], [q, 1]]) this.punkt(e, a[0] + T[0] * t + N[0] * r[0], a[1] + r[1], a[2] + T[2] * t + N[2] * r[0], N[0] * nr, ny, N[2] * nr, t / S.mx + this.versatz[0], (k * .13 + w * l) / S.my + this.versatz[1]); }
      for (let i = 0; i < n; i++) { const c = b0 + i * 2; this.vier(e, c, c + 2, c + 3, c + 1); } }
  }

  // ---- Spieldaten aus derselben Quelle
  sperre(x, z, w, d, h = 1, y = 0, art = 'teil') {
    const p = this.P(x, y, z), M = this.M, a = norm([M[0], 0, M[2]]), sx = hypot(M[0], M[2]), sz = hypot(M[6], M[8]), sy = hypot(M[3], M[4], M[5]);
    this.sperren.push({ x: p[0], z: p[2], ax: a[0], az: a[2], hw: w / 2 * sx, hd: d / 2 * sz, y0: p[1], y1: p[1] + h * sy, art, wer: this.wer });
  }
  lampe(x, y, z, f = '#ffb870', staerke = 1, r = .06, { feuer = 0 } = {}) { const p = this.P(x, y, z); this.lampen.push({ p, f: farbe(f).map(v => v * staerke), r, feuer }); }
  marke(name, x, y, z) { this.punkte[name] = this.P(x, y, z); }
}
