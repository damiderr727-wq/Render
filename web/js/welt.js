// Die Welt zur Laufzeit: Raeume nach Bedarf bauen, Licht laden, Tueren, Sichtbarkeit, Kollision, Boden, Lichtsonden.
import { baueRaum, baueFrei, oeffnungen, wandort, raumhash } from './bau.js';
import { THREE, G, raumwerte, netze, dunst, weg, bilder, LADEN, leerC } from './grafik.js';
import { LSKALA, SSKALA } from './back.js';
import { Lauf, anschlag } from './lauf.js';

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

export class Welt extends Lauf {
  constructor(haus, bild) { super(haus); this.bild = bild; this.szene = new THREE.Scene(); this.szene.matrixWorldAutoUpdate = true; this.sonden = {}; this.strom = false; this.beiBacken = null; this.gebacken = {}; this.baueTueren(); }
  async laden() { try { const r = await fetch('licht/sonden.json'); this.sonden = await r.json(); } catch (e) { console.warn('Lichtsonden fehlen', e); } }

  // ------------------------------------------------ Raeume
  raum(id) { return this.raeume[id] || this.baue(id); }
  baue(id) {
    const r = this.haus.raeume[id], alt = this.raeume[id], m = baueRaum(this.haus, id), W = alt ? alt.W : raumwerte(r); if (alt) { weg(alt.gruppe); W.uRMin.value.set(r.x0, r.y, r.z0); W.uRMax.value.set(r.x1, r.y + r.h, r.z1); W.uRMit.value.set((r.x0 + r.x1) / 2, r.y + min(1.7, r.h / 2), (r.z0 + r.z1) / 2); }
    const g = new THREE.Group(); g.name = id; g.add(netze(m, W), dunst(m, r, W)); g.visible = false; g.updateMatrixWorld(true); this.szene.add(g);
    const R = this.raeume[id] = { id, r, m: { ...m, teile: null }, modell: m, W, gruppe: g, hash: raumhash(this.haus, id), licht: 0, sonden: alt && alt.sonden, wuerfel: alt && alt.wuerfel, wuerfelAlt: true, warte: null };
    R.bauTeile = r.teile.slice(); R.bauOeff = this.haus.oeffnungen.slice(); R.fertig = false; R.warte = Promise.all([this.licht(R), bilder(g)]).then(() => { R.fertig = true; }); this.lampen(R); this.beiBau && this.beiBau(R); return R;
  }
  async licht(R) {
    const id = R.id, g = (this.gebacken[id] || []).find(q => q.h === R.hash), s = this.sonden[id];
    if (g) { this.setzeLicht(R, g.tex, g); return; }
    const passt = s && s.W === R.m.W && s.H === R.m.H && s.v === R.m.vzahl;
    if (!passt) this.notlicht(R);
    if (passt) { const t = new THREE.Texture(); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; LADEN.soll++; await new Promise(ok => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; ok(); }; i.onerror = () => ok(); i.src = `licht/${id}.png`; }); LADEN.ist++; LADEN.bei && LADEN.bei(); if (this.raeume[id] !== R) return; if (t.image) { const b = atob(s.d), d = new Uint8Array(b.length); for (let i = 0; i < d.length; i++) d[i] = b.charCodeAt(i); this.setzeLicht(R, t, { nx: s.n[0], ny: s.n[1], nz: s.n[2], d }); if (s.h === R.hash) this.merke(id, { h: R.hash, tex: t, nx: s.n[0], ny: s.n[1], nz: s.n[2], d }); } }
    if ((!passt || s.h !== R.hash) && this.beiBacken) this.beiBacken(R);
  }
  /** Solange kein passendes Licht da ist: gleichmaessig matt statt schwarz oder verrutscht */
  notlicht(R) { const n = 2 * R.m.W * R.m.H, d = new Uint8Array(n * 4), B = 2 * R.m.W; for (let i = 0; i < n; i++) { const l = i % B < R.m.W; d[i * 4] = l ? 62 : 56; d[i * 4 + 1] = l ? 56 : 128; d[i * 4 + 2] = l ? 48 : 128; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, B, R.m.H); t.needsUpdate = true; R.W.uLm.value = t; R.W.uLmG.value.set(B, R.m.H); R.not = t; R.wuerfelAlt = true; }
  merke(id, g) { const L = this.gebacken[id] ||= []; L.unshift(g); while (L.length > 4) { const a = L.pop(); if (this.raeume[id]?.W.uLm.value !== a.tex) a.tex.dispose(); } }
  setzeLicht(R, tex, s) { if (R.not) { R.not.dispose(); R.not = null; } R.W.uLm.value = tex; R.W.uLmG.value.set(R.m.W * 2, R.m.H); R.sonden = s; R.licht = 1; R.wuerfelAlt = true; }
  /** Ergebnis des Lichtbackers aus dem Worker uebernehmen */
  uebernimm(id, h, e, neubau) { const t = new THREE.DataTexture(e.bild, e.B, e.H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.gebacken[id] = (this.gebacken[id] || []).filter(q => q.h !== h || (q.tex.dispose(), false)); this.merke(id, { h, tex: t, ...e.sonden }); const R = this.raeume[id]; if (!R) return; if (R.hash === h) this.setzeLicht(R, t, this.gebacken[id][0]); else if (neubau && raumhash(this.haus, id) === h) this.baue(id); this.beiLicht && this.beiLicht(id); }
  lampen(R) { R.an = !R.r.strom || this.strom; }
  setzeStrom(an) { this.strom = an; for (const R of Object.values(this.raeume)) { this.lampen(R); R.wuerfelAlt = true; } }

  /** Spiegelbild eines Raums neu aufnehmen. Tueren duerfen dabei nicht aus derselben Karte lesen */
  wuerfel(R) { for (const t of this.tueren) t.W.uCube.value = leerC; R.wuerfel = this.bild.wuerfel(this.szene, R.W, R.wuerfel); R.wuerfelAlt = false; this.tuerenHell(); }
  tuerenHell() { for (const t of this.tueren) if (t.gruppe.visible) this.tuerLicht(t); }
  // ------------------------------------------------ Tueren
  baueTueren() {
    for (const t of this.tueren) weg(t.gruppe); this.tueren = [];
    for (const o of this.haus.oeffnungen) { if (o.typ === 'fenster' || o.weg) continue; const e = oeffnungen(this.haus, o.a).find(q => q.id === o.id), r = this.haus.raeume[o.a], [x, y, z, ry] = wandort(r, e.seite, e.s, e.y0, -.15), dop = o.breite > 1.25, bb = dop ? o.breite / 2 : o.breite, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const W = raumwerte(r), bl = []; W.uSonde = { value: Array.from({ length: 6 }, () => new THREE.Vector4(.02, .02, .02, .03)) };
      const N = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry), wahl = anschlag(this.haus, { x, y, z, ry, N, o, breite: o.breite, h: o.h }, dop); for (const s of dop ? [-1, 1] : [wahl.s]) { const m = baueFrei(n => tuerblatt(n, o.typ, bb, o.h), 5), q = netze(m, W, { bewegt: true }); q.traverse(k => { if (k.material) k.material.uniforms.uSonde = W.uSonde; k.layers.enable(0); }); const h = new THREE.Group(); h.position.x = s * o.breite / 2; if (s > 0) h.scale.x = -1; h.add(q); g.add(h); bl.push({ h, s }); }
      g.visible = false; g.updateMatrixWorld(true); this.szene.add(g);
      this.tueren.push({ id: o.id, o, x, y, z, ry, N, breite: o.breite, h: o.h, gruppe: g, blaetter: bl, W, auf: 0, ziel: 0, schloss: o.schloss || null, seite: 1, wahl, qu: abs(N.x) < .5 }); }
  }
  tuerLicht(t) { const a = this.raeume[t.o.a], b = this.raeume[t.o.b], y = t.y + 1.2, A = a && a.sonden ? this.sonde(t.o.a, t.x + t.N.x * .6, y, t.z + t.N.z * .6) : null, B = b && b.sonden ? this.sonde(t.o.b, t.x - t.N.x * .6, y, t.z - t.N.z * .6) : null, U = t.W.uSonde.value, la = a && a.an ? 1 : 0, lb = b && b.an ? 1 : 0; if (!A && !B) return; for (let s = 0; s < 6; s++) { const ax = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][s], c = ax[0] * t.N.x + ax[2] * t.N.z, k = !B ? 1 : !A ? 0 : c > .5 ? 1 : c < -.5 ? 0 : .5, v = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) v[i] = (A ? A[s * 4 + i] * k * (i < 3 ? la : 1) : 0) + (B ? B[s * 4 + i] * (1 - k) * (i < 3 ? lb : 1) : 0); U[s].set(...v); } const q = a || b; t.W.uCube.value = q.W.uCube.value; t.W.uCubeK.value = q.W.uCubeK.value * .7; }
  sichtbar(orte) { // orte: Raeume, die auf jeden Fall zu sehen sind; dazu alles hinter offenen Tueren
    const s = new Set(orte.filter(Boolean)); let rand = [...s]; for (let d = 0; d < 2; d++) { const neu = []; for (const t of this.tueren) if (t.auf > .02 && t.o.b) for (const [a, b] of [[t.o.a, t.o.b], [t.o.b, t.o.a]]) if (rand.includes(a) && !s.has(b)) { s.add(b); neu.push(b); } rand = neu; }
    for (const id of s) this.raum(id); for (const id in this.raeume) this.raeume[id].gruppe.visible = s.has(id); for (const t of this.tueren) { t.gruppe.visible = s.has(t.o.a) || s.has(t.o.b); } this.sicht = s; return s;
  }
  blatt(t) { const k = t.auf * t.auf * (3 - 2 * t.auf); for (const b of t.blaetter) b.h.rotation.y = k * (t.blaetter.length > 1 ? 2.55 : 1.65) * -b.s * t.seite * -1; t.gruppe.updateMatrixWorld(true); }
  tick(dt) { for (const t of this.tueren) if (t.auf !== t.ziel) { t.auf = t.ziel > t.auf ? min(t.ziel, t.auf + dt * 1.7) : max(t.ziel, t.auf - dt * 1.7); this.blatt(t); } }

  // ------------------------------------------------ Lichtsonden
  sonde(id, x, y, z, out = new Float32Array(24)) {
    const R = this.raeume[id], s = R && R.sonden; out.fill(.02); if (!s) return out; const r = R.r, f = (v, a, b, n) => min(n - 1.001, max(0, (v - a) / (b - a) * (n - 1))), X = f(x, r.x0 + .22, r.x1 - .22, s.nx), Y = f(y, r.y + .25, r.y + r.h - .25, s.ny), Z = f(z, r.z0 + .22, r.z1 - .22, s.nz), i = floor(X), j = floor(Y), k = floor(Z), a = X - i, b = Y - j, c = Z - k; out.fill(0);
    for (let q = 0; q < 8; q++) { const w = (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c); if (w < 1e-4) continue; const o = (((j + (q >> 1 & 1)) * s.nz + k + (q >> 2 & 1)) * s.nx + i + (q & 1)) * 24; for (let e = 0; e < 24; e++) { const v = s.d[o + e] / 255; out[e] += w * v * v * (e % 4 === 3 ? SSKALA : LSKALA); } } return out;
  }
}
