// Die Welt zur Laufzeit: Raeume nach Bedarf bauen, Licht laden, Tueren, Sichtbarkeit, Kollision, Boden, Lichtsonden.
import { baueRaum, baueFrei, oeffnungen, wandort, raumhash } from './bau.js';
import { THREE, G, raumwerte, netze, dunst, weg, LADEN } from './grafik.js';
import { LSKALA, SSKALA } from './back.js';

const { min, max, abs, hypot, cos, sin, PI, floor } = Math;

/** Tuerblatt: Band bei x=0, Blatt nach +x, Mitte der Dicke bei z=0 */
export function tuerblatt(n, typ, b, h) {
  const d = .045, k = (x, y, w, hh, t, f = .006) => n.kiste(x, y, 0, w, hh, t, f);
  if (typ === 'eisen') { n.stoff('lack', '#8f988c'); k(b / 2, .01, b - .01, h - .02, d); n.stoff('eisen', '#8a8a84'); for (const y of [.12, h * .5, h - .22]) k(b / 2, y, b - .03, .09, d + .02); for (const x of [.05, b - .05]) k(x, .02, .07, h - .04, d + .018); for (const y of [.165, h * .5 + .045, h - .175]) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) n.kugel(.08 + i * (b - .16) / 4, y, s * (d / 2 + .01), .012, 6); n.stoff('schwarz'); k(b / 2, h - .55, .3, .16, d + .03); for (const s of [-1, 1]) { n.stoff('messing', '#a89a80'); n.rohr([[b - .1, h * .44, s * .03], [b - .1, h * .44, s * .085], [b - .24, h * .44, s * .085]], .012, 6, { glatt: 1 }); } return; }
  if (typ === 'gitter') { n.stoff('eisen', '#8a7a70'); for (const y of [.03, h * .35, h * .7, h - .06]) k(b / 2, y, b - .02, .045, .03); for (let i = 0; i <= 8; i++) n.rohr([[.03 + i * (b - .06) / 8, .02, 0], [.03 + i * (b - .06) / 8, h - .02, 0]], .012, 6, { glatt: 1 }); return; }
  const glas = typ === 'glas', st = typ === 'glas' ? ['holz_hell', '#a8b0a0'] : typ === 'haustuer' ? ['holz', '#8a6a58'] : ['holz', '#d8b8a0'], r = .115; n.stoff(...st);
  k(r / 2 + .003, .005, r, h - .012, d); k(b - r / 2 - .003, .005, r, h - .012, d); k(b / 2, .005, b - 2 * r, .2, d); k(b / 2, h - r - .007, b - 2 * r, r, d); k(b / 2, h * .43, b - 2 * r, .13, d);
  const feld = (y, hh) => { n.kiste(b / 2, y, 0, b - 2 * r, hh, .014, 0); if (b > .5) n.kiste(b / 2, y + .045, 0, b - 2 * r - .09, hh - .09, .03, .01); }; feld(.205, h * .43 - .205); const y2 = h * .43 + .13, h2 = h - r - .007 - y2;
  if (glas) { n.stoff('leinen', '#c8d4c8', .5); n.kiste(b / 2, y2, 0, b - 2 * r, h2, .012, 0); n.stoff(...st); k(b / 2, y2, .024, h2, .026, .003); for (const q of [.34, .67]) k(b / 2, y2 + h2 * q, b - 2 * r, .024, .026, .003); } else feld(y2, h2);
  for (const s of [-1, 1]) { n.stoff('messing'); n.kiste(b - r / 2, h * .43 - .06, s * (d / 2 + .003), .045, .22, .006, .002); n.rohr([[b - r / 2, h * .43 + .08, s * .02], [b - r / 2, h * .43 + .08, s * .065], [b - r / 2 - .11, h * .43 + .075, s * .07]], .0095, 7); }
}

export class Welt {
  constructor(haus, bild) { this.haus = haus; this.bild = bild; this.szene = new THREE.Scene(); this.szene.matrixWorldAutoUpdate = true; this.raeume = {}; this.sonden = {}; this.tueren = []; this.strom = false; this.beiBacken = null; this.gebacken = {}; this.baueTueren(); }
  async laden() { try { const r = await fetch('licht/sonden.json'); this.sonden = await r.json(); } catch (e) { console.warn('Lichtsonden fehlen', e); } }

  // ------------------------------------------------ Raeume
  raum(id) { return this.raeume[id] || this.baue(id); }
  baue(id, ohne = null) {
    const r = this.haus.raeume[id], alt = this.raeume[id], m = baueRaum(this.haus, id, { ohne }), W = alt ? alt.W : raumwerte(r); if (alt) { weg(alt.gruppe); W.uRMin.value.set(r.x0, r.y, r.z0); W.uRMax.value.set(r.x1, r.y + r.h, r.z1); W.uRMit.value.set((r.x0 + r.x1) / 2, r.y + min(1.7, r.h / 2), (r.z0 + r.z1) / 2); }
    const g = new THREE.Group(); g.name = id; g.add(netze(m, W), dunst(m, r, W)); g.visible = false; g.updateMatrixWorld(true); this.szene.add(g);
    const R = this.raeume[id] = { id, r, m: { ...m, teile: null }, modell: m, W, gruppe: g, hash: raumhash(this.haus, id), licht: 0, sonden: alt && alt.sonden, wuerfel: alt && alt.wuerfel, wuerfelAlt: true, warte: null };
    if (ohne === null) R.warte = this.licht(R); else if (alt) { R.licht = alt.licht; } this.lampen(R); return R;
  }
  async licht(R) {
    const id = R.id, g = this.gebacken[id], s = this.sonden[id];
    if (g && g.h === R.hash) { this.setzeLicht(R, g.tex, g); return; }
    const passt = s && s.W === R.m.W && s.H === R.m.H && s.v === R.m.vzahl;
    if (passt) { const t = new THREE.Texture(); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; LADEN.soll++; await new Promise(ok => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; ok(); }; i.onerror = () => ok(); i.src = `licht/${id}.png`; }); LADEN.ist++; LADEN.bei && LADEN.bei(); if (this.raeume[id] !== R) return; if (t.image) { const b = atob(s.d), d = new Uint8Array(b.length); for (let i = 0; i < d.length; i++) d[i] = b.charCodeAt(i); this.setzeLicht(R, t, { nx: s.n[0], ny: s.n[1], nz: s.n[2], d }); } }
    if ((!passt || s.h !== R.hash) && this.beiBacken) this.beiBacken(R);
  }
  setzeLicht(R, tex, s) { R.W.uLm.value = tex; R.W.uLmG.value.set(R.m.W * 2, R.m.H); R.sonden = s; R.licht = 1; R.wuerfelAlt = true; }
  /** Ergebnis des Lichtbackers aus dem Worker uebernehmen */
  uebernimm(id, h, e) { const R = this.raeume[id]; if (!R || R.hash !== h) return; const t = new THREE.DataTexture(e.bild, e.B, e.H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const g = { h, tex: t, ...e.sonden }; if (this.gebacken[id]) this.gebacken[id].tex.dispose(); this.gebacken[id] = g; this.setzeLicht(R, t, g); }
  lampen(R) { R.an = !R.r.strom || this.strom; }
  setzeStrom(an) { this.strom = an; for (const R of Object.values(this.raeume)) { this.lampen(R); R.wuerfelAlt = true; } }
  bei(x, y, z) { let b = null, bd = 1e9; for (const id in this.haus.raeume) { const r = this.haus.raeume[id]; if (y < r.y - .6 || y > r.y + r.h - .3) continue; const dx = max(r.x0 - x, x - r.x1, 0), dz = max(r.z0 - z, z - r.z1, 0), d = hypot(dx, dz); if (d < bd) { bd = d; b = id; } } return bd < .4 ? b : null; }
  nachbarn(id) { return this.tueren.filter(t => t.o.b && (t.o.a === id || t.o.b === id)).map(t => t.o.a === id ? t.o.b : t.o.a); }

  // ------------------------------------------------ Tueren
  baueTueren() {
    for (const t of this.tueren) weg(t.gruppe); this.tueren = [];
    for (const o of this.haus.oeffnungen) { if (o.typ === 'fenster') continue; const e = oeffnungen(this.haus, o.a).find(q => q.id === o.id), r = this.haus.raeume[o.a], [x, y, z, ry] = wandort(r, e.seite, e.s, e.y0, -.15), dop = o.breite > 1.25, bb = dop ? o.breite / 2 : o.breite, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const W = raumwerte(r), bl = []; W.uSonde = { value: Array.from({ length: 6 }, () => new THREE.Vector4(.02, .02, .02, .03)) };
      for (const s of dop ? [-1, 1] : [-1]) { const m = baueFrei(n => tuerblatt(n, o.typ, bb, o.h), 5), q = netze(m, W, { bewegt: true }); q.traverse(k => { if (k.material) k.material.uniforms.uSonde = W.uSonde; k.layers.enable(0); }); const h = new THREE.Group(); h.position.x = s * o.breite / 2; if (s > 0) h.scale.x = -1; h.add(q); if (s > 0) q.traverse(k => { if (k.material) k.material.side = THREE.BackSide; }); g.add(h); bl.push({ h, s }); }
      g.visible = false; g.updateMatrixWorld(true); this.szene.add(g); const N = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      this.tueren.push({ id: o.id, o, x, y, z, ry, N, breite: o.breite, h: o.h, gruppe: g, blaetter: bl, W, auf: 0, ziel: 0, schloss: o.schloss || null, seite: 1, qu: abs(N.x) < .5 }); }
  }
  tuer(id) { return this.tueren.find(t => t.id === id); }
  tuerLicht(t) { const a = this.raeume[t.o.a], b = this.raeume[t.o.b], y = t.y + 1.2, A = a && a.sonden ? this.sonde(t.o.a, t.x + t.N.x * .6, y, t.z + t.N.z * .6) : null, B = b && b.sonden ? this.sonde(t.o.b, t.x - t.N.x * .6, y, t.z - t.N.z * .6) : null, U = t.W.uSonde.value, la = a && a.an ? 1 : 0, lb = b && b.an ? 1 : 0; if (!A && !B) return; for (let s = 0; s < 6; s++) { const ax = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][s], c = ax[0] * t.N.x + ax[2] * t.N.z, k = !B ? 1 : !A ? 0 : c > .5 ? 1 : c < -.5 ? 0 : .5, v = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) v[i] = (A ? A[s * 4 + i] * k * (i < 3 ? la : 1) : 0) + (B ? B[s * 4 + i] * (1 - k) * (i < 3 ? lb : 1) : 0); U[s].set(...v); } const q = a || b; t.W.uCube.value = q.W.uCube.value; t.W.uCubeK.value = q.W.uCubeK.value * .7; }
  sichtbar(orte) { // orte: Raeume, die auf jeden Fall zu sehen sind; dazu alles hinter offenen Tueren
    const s = new Set(orte.filter(Boolean)); let rand = [...s]; for (let d = 0; d < 2; d++) { const neu = []; for (const t of this.tueren) if (t.auf > .02 && t.o.b) for (const [a, b] of [[t.o.a, t.o.b], [t.o.b, t.o.a]]) if (rand.includes(a) && !s.has(b)) { s.add(b); neu.push(b); } rand = neu; }
    for (const id of s) this.raum(id); for (const id in this.raeume) this.raeume[id].gruppe.visible = s.has(id); for (const t of this.tueren) { t.gruppe.visible = s.has(t.o.a) || s.has(t.o.b); } this.sicht = s; return s;
  }
  tick(dt) { for (const t of this.tueren) if (t.auf !== t.ziel) { t.auf = t.ziel > t.auf ? min(t.ziel, t.auf + dt * 1.7) : max(t.ziel, t.auf - dt * 1.7); const k = t.auf * t.auf * (3 - 2 * t.auf); for (const b of t.blaetter) b.h.rotation.y = k * 1.65 * -b.s * t.seite * -1; t.gruppe.updateMatrixWorld(true); } }
  oeffne(t, px, pz) { t.seite = (px - t.x) * t.N.x + (pz - t.z) * t.N.z > 0 ? 1 : -1; t.ziel = 1; } schliesse(t) { t.ziel = 0; }

  // ------------------------------------------------ Lichtsonden
  sonde(id, x, y, z, out = new Float32Array(24)) {
    const R = this.raeume[id], s = R && R.sonden; out.fill(.02); if (!s) return out; const r = R.r, f = (v, a, b, n) => min(n - 1.001, max(0, (v - a) / (b - a) * (n - 1))), X = f(x, r.x0 + .22, r.x1 - .22, s.nx), Y = f(y, r.y + .25, r.y + r.h - .25, s.ny), Z = f(z, r.z0 + .22, r.z1 - .22, s.nz), i = floor(X), j = floor(Y), k = floor(Z), a = X - i, b = Y - j, c = Z - k; out.fill(0);
    for (let q = 0; q < 8; q++) { const w = (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c); if (w < 1e-4) continue; const o = (((j + (q >> 1 & 1)) * s.nz + k + (q >> 2 & 1)) * s.nx + i + (q & 1)) * 24; for (let e = 0; e < 24; e++) { const v = s.d[o + e] / 255; out[e] += w * v * v * (e % 4 === 3 ? SSKALA : LSKALA); } } return out;
  }

  // ------------------------------------------------ Kollision und Boden
  umgebung(id) { const l = [id]; for (const t of this.tueren) if (t.o.b && (t.o.a === id || t.o.b === id)) l.push(t.o.a === id ? t.o.b : t.o.a); return l.filter(q => this.raeume[q]).map(q => this.raeume[q]); }
  boden(x, z, y, raeume) { let b = null; for (const R of raeume) for (const g of R.m.gehbar) { if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue; const u = (x - g.x0) / (g.x1 - g.x0), v = (z - g.z0) / (g.z1 - g.z0), h = (g.h[0] * (1 - u) + g.h[1] * u) * (1 - v) + (g.h[2] * (1 - u) + g.h[3] * u) * v; if (h <= y + .45 && h >= y - .75 && (b === null || h > b)) b = h; } return b; }
  schiebe(p, r, raeume, extra = []) { // p {x,y,z}: Kreis aus allen Sperren herausschieben
    for (let n = 0; n < 4; n++) { let bew = false; const pr = s => { if (s.y1 < p.y + .28 || s.y0 > p.y + 1.7) return; const dx = p.x - s.x, dz = p.z - s.z, a = dx * s.ax + dz * s.az, b = -dx * s.az + dz * s.ax, ca = max(-s.hw, min(s.hw, a)), cb = max(-s.hd, min(s.hd, b)); let ea = a - ca, eb = b - cb, d2 = ea * ea + eb * eb; if (d2 > r * r) return; let da, db; if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; da = ea * k; db = eb * k; } else { const qa = s.hw - abs(a), qb = s.hd - abs(b); if (qa < qb) { da = (qa + r) * (a < 0 ? -1 : 1); db = 0; } else { da = 0; db = (qb + r) * (b < 0 ? -1 : 1); } } p.x += da * s.ax - db * s.az; p.z += da * s.az + db * s.ax; bew = true; };
      for (const R of raeume) for (const s of R.m.sperren) pr(s); for (const t of this.tueren) if (t.auf < .55 && abs(t.y - p.y) < 1.5 && abs(t.x - p.x) < 2 && abs(t.z - p.z) < 2) pr({ x: t.x, z: t.z, ax: 1, az: 0, hw: t.qu ? t.breite / 2 : .05, hd: t.qu ? .05 : t.breite / 2, y0: t.y, y1: t.y + t.h }); for (const s of extra) pr(s); if (!bew) break; } return p; }
  /** Bewegt p um dx,dz; liefert true, wenn sich etwas bewegt hat */
  gehe(p, dx, dz, r, id, extra) { const R = this.umgebung(id), schritte = Math.ceil(hypot(dx, dz) / (r * .6)) || 1, x0 = p.x, z0 = p.z; for (let i = 0; i < schritte; i++) { const v = [[dx, dz], [dx, 0], [0, dz]]; for (const [a, b] of v) { if (!a && !b) continue; const q = this.schiebe({ x: p.x + a / schritte, y: p.y, z: p.z + b / schritte }, r, R, extra), h = this.boden(q.x, q.z, p.y, R); if (h === null || hypot(q.x - p.x, q.z - p.z) > r) continue; p.x = q.x; p.z = q.z; p.y = h; break; } } return hypot(p.x - x0, p.z - z0) > 1e-5; }
  /** Freie Sicht zwischen zwei Punkten, nur hohe Sperren und geschlossene Tueren zaehlen */
  sicht_(a, b, raeume, hoch = 1.3) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const test = s => { const ox = a.x - s.x, oz = a.z - s.z, pa = ox * s.ax + oz * s.az, pb = -ox * s.az + oz * s.ax, da = dx * s.ax + dz * s.az, db = -dx * s.az + dz * s.ax; let t0 = 0, t1 = 1; for (const [o, d, h] of [[pa, da, s.hw], [pb, db, s.hd]]) { if (abs(d) < 1e-9) { if (abs(o) > h) return 1; } else { let u = (-h - o) / d, v = (h - o) / d; if (u > v) [u, v] = [v, u]; t0 = max(t0, u); t1 = min(t1, v); } } if (abs(dy) < 1e-9) { if (a.y < s.y0 || a.y > s.y1) return 1; } else { let u = (s.y0 - a.y) / dy, v = (s.y1 - a.y) / dy; if (u > v) [u, v] = [v, u]; t0 = max(t0, u); t1 = min(t1, v); } return t0 <= t1 ? t0 : 1; }; let t = 1; for (const R of raeume) for (const s of R.m.sperren) if (s.y1 - s.y0 > hoch) t = min(t, test(s)); for (const q of this.tueren) if (q.auf < .5) t = min(t, test({ x: q.x, z: q.z, ax: 1, az: 0, hw: q.qu ? q.breite / 2 : .05, hd: q.qu ? .05 : q.breite / 2, y0: q.y, y1: q.y + q.h })); return t; }
}
