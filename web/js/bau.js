// Baut aus den Hausdaten einen Raum: Huelle, Oeffnungen, Teile, Kollision, Laufflaechen.
// Laeuft in Node (Lichtbacker), im Worker (Editor) und im Spiel - mit exakt gleicher Eckpunktfolge.
import { Netz, zufall } from './netz.js';
import { TEILE } from './teile.js';
import { STOFFE, farbe } from './stoffe.js';

export const WAND = 0.3;                      // Wandstaerke zwischen zwei Raeumen
const GEGEN = { n: 's', s: 'n', w: 'o', o: 'w' };
const RY = { n: 0, s: Math.PI, w: Math.PI / 2, o: -Math.PI / 2 };

export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }

/** Oeffnungen eines Raums, jeweils aus seiner Sicht (Wandseite, Ort laengs der Wand). */
export function oeffnungen(haus, id) {
  const r = haus.raeume[id], out = [];
  haus.oeffnungen.forEach((o, nr) => {
    if (o.weg || (o.a !== id && o.b !== id)) return;
    const w = o.a === id ? o.w : GEGEN[o.w], ra = haus.raeume[o.a], y = (o.y ?? ra.y) + (o.u || 0) - r.y;
    const s = w === 'n' ? o.p - r.x0 : w === 's' ? r.x1 - o.p : w === 'w' ? r.z1 - o.p : o.p - r.z0;
    out.push({ ...o, nr, seite: w, s, y0: y, nachbar: o.a === id ? o.b : o.a, b: o.breite, tuer: o.typ !== 'fenster' });
  });
  return out;
}
export const wandlaenge = (r, w) => w === 'n' || w === 's' ? r.x1 - r.x0 : r.z1 - r.z0;
/** Punkt an der Wand (s laengs, y hoch, raus in den Raum) samt Drehung */
export function wandort(r, w, s, y = 0, raus = 0) {
  if (w === 'n') return [r.x0 + s, r.y + y, r.z0 + raus, 0]; if (w === 's') return [r.x1 - s, r.y + y, r.z1 - raus, Math.PI];
  if (w === 'w') return [r.x0 + raus, r.y + y, r.z1 - s, Math.PI / 2]; return [r.x1 - raus, r.y + y, r.z0 + s, -Math.PI / 2];
}

const SOCKEL = [[0, 0], [.022, 0], [.022, .11], [.014, .13], [.006, .145], [0, .15]];
const LEISTE = [[0, -.045], [.012, -.045], [.02, -.02], [.034, 0], [.034, .014], [.02, .022], [0, .022]];
const KRANZ = [[0, -.17], [.02, -.17], [.026, -.13], [.05, -.11], [.075, -.06], [.12, -.035], [.125, 0]];

function huelle(n, haus, r, id) {
  const oe = oeffnungen(haus, id), H = r.h, wd = r.wand || {}, oben = wd.oben || 'putz', holz = wd.holz || 'holz';
  // Wer-Kennungen negativ: Architektur. Der Editor uebersetzt sie zurueck.
  const WER = { n: -1, s: -2, w: -3, o: -4, boden: -5, decke: -6 };
  for (const w of ['n', 's', 'w', 'o']) {
    const L = wandlaenge(r, w), O = wandort(r, w, 0), U = { n: [1, 0, 0], s: [-1, 0, 0], w: [0, 0, -1], o: [0, 0, 1] }[w], hier = oe.filter(o => o.seite === w);
    const loecher = hier.map(o => [o.s - o.b / 2, o.y0, o.b, o.h]); n.wer = WER[w];
    const zonen = wd.unten ? [{ bis: wd.uh || 1.1, stoff: wd.unten, ton: wd.uf }, { bis: H, stoff: oben, ton: wd.of }] : [{ bis: H, stoff: oben, ton: wd.of }];
    if (wd.fries) zonen.splice(-1, 1, { bis: H - wd.fries, stoff: oben, ton: wd.of }, { bis: H, stoff: 'putz', ton: wd.ff || '#cfc8b8' });
    n.tafel([O[0], O[1], O[2]], U, [0, 1, 0], L, H, { loecher, zonen, uv0: [r.x0 * .37, 0] });
    // Leisten, unterbrochen an Oeffnungen
    const stueck = (y, prof, stoff, ton) => {
      const lk = hier.filter(o => o.y0 - .02 < y + .06 && o.y0 + o.h > y - .06).map(o => [o.s - o.b / 2 - (o.tuer ? .12 : .10), o.s + o.b / 2 + (o.tuer ? .12 : .10)]).sort((a, b) => a[0] - b[0]);
      let s = 0; n.stoff(stoff, ton); for (const [a, b] of [...lk, [L, L]]) { if (a - s > .05) { const p = wandort(r, w, s, y), q = wandort(r, w, a, y); n.leiste(prof, p, q); } s = Math.max(s, b); }
    };
    if (wd.sockel !== 0) stueck(0, SOCKEL, wd.sockel || holz, wd.sf);
    if (wd.unten && wd.leiste !== 0) stueck(wd.uh || 1.1, LEISTE, holz, wd.sf);
    if (wd.fries) stueck(H - wd.fries, LEISTE, holz, wd.sf);
    if (wd.kranz) stueck(H, KRANZ, wd.kranz, wd.kf);
    // Kollision: Wandstuecke zwischen Tueren
    const tueren = hier.filter(o => o.tuer);
    const kiste = (a, b, y0, y1) => { if (b - a < .01) return; const p = wandort(r, w, (a + b) / 2, 0, -.075), qu = w === 'n' || w === 's'; n.sperren.push({ x: p[0], z: p[2], ax: 1, az: 0, hw: qu ? (b - a) / 2 : .075, hd: qu ? .075 : (b - a) / 2, y0, y1, art: 'wand', wer: n.wer }); };
    // Spalten zwischen allen Tuerkanten; je Spalte bleibt Wand, wo keine der (auch uebereinander liegenden) Tueren offen ist
    const kanten = [-.15, L + .15]; for (const o of tueren) kanten.push(o.s - o.b / 2, o.s + o.b / 2); kanten.sort((a, b) => a - b);
    for (let i = 0; i < kanten.length - 1; i++) { const a = kanten[i], b = kanten[i + 1], m = (a + b) / 2; let y = 0; for (const o of tueren.filter(o => Math.abs(m - o.s) < o.b / 2).sort((p, q) => p.y0 - q.y0)) { if (o.y0 > y + .3) kiste(a, b, r.y + y, r.y + o.y0 - .02); y = Math.max(y, o.y0 + o.h); } if (H - y > .02) kiste(a, b, r.y + y, r.y + H); }
    for (const o of hier) { n.wer = -100 - o.nr; const [x, y, z, ry] = wandort(r, w, o.s, o.y0); n.bei(x, y, z, ry, () => o.tuer ? zarge(n, o, r) : fenster(n, o, r)); }
  }
  // Boden und Decke
  const B = r.x1 - r.x0, T = r.z1 - r.z0, lo = (r.loecher || []);
  n.wer = WER.boden; n.stoff(r.boden || 'dielen', r.bf);
  n.tafel([r.x0, r.y, r.z1], [1, 0, 0], [0, 0, -1], B, T, { loecher: lo.map(([x, z, w, d]) => [x - r.x0, r.z1 - z - d, w, d]), uv0: [r.x0, -r.z1], dreh: r.bdreh });
  n.wer = WER.decke; n.stoff(r.decke || 'putz', r.df);
  if (!r.ohneDecke) n.tafel([r.x0, r.y + H, r.z0], [1, 0, 0], [0, 0, 1], B, T, { loecher: (r.deckenloecher || []).map(([x, z, w, d]) => [x - r.x0, z - r.z0, w, d]), uv0: [r.x0, r.z0] });
  // Laufflaechen: Boden ohne Loecher, in Streifen
  const xs = [r.x0, r.x1], zs = [r.z0, r.z1]; for (const [x, z, w, d] of lo) { xs.push(x, x + w); zs.push(z, z + d); } xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const mx = (xs[i] + xs[i + 1]) / 2, mz = (zs[j] + zs[j + 1]) / 2; if (xs[i + 1] - xs[i] < .01 || zs[j + 1] - zs[j] < .01 || lo.some(([x, z, w, d]) => mx > x && mx < x + w && mz > z && mz < z + d)) continue; n.gehbar.push({ x0: xs[i], x1: xs[i + 1], z0: zs[j], z1: zs[j + 1], h: [r.y, r.y, r.y, r.y] }); }
  for (const o of oe) if (o.tuer) { const p = wandort(r, o.seite, o.s, 0, -.1), qu = o.seite === 'n' || o.seite === 's', y = r.y + o.y0; n.gehbar.push({ x0: p[0] - (qu ? o.b / 2 : .25), x1: p[0] + (qu ? o.b / 2 : .25), z0: p[2] - (qu ? .25 : o.b / 2), z1: p[2] + (qu ? .25 : o.b / 2), h: [y, y, y, y] }); }
  // Deckenbalken
  if (r.balken) { const { stoff = 'holz', n: zahl = 4, b = .2, h = .22, quer = 0, ton } = r.balken; n.wer = WER.decke; n.stoff(stoff, ton);
    for (let i = 0; i < zahl; i++) { const t = (i + .5) / zahl; quer ? n.kiste(r.x0 + B * t, r.y + H - h, (r.z0 + r.z1) / 2, b, h, T, .015, { ohne: 'ovh', teil: .8 }) : n.kiste((r.x0 + r.x1) / 2, r.y + H - h, r.z0 + T * t, B, h, b, .015, { ohne: 'orl', teil: .8 }); } }
}

// Lokales System: x laengs der Wand, y ab Unterkante der Oeffnung, z in den Raum. Wandmitte bei z = -0.15
function zarge(n, o, r) {
  const b = o.b, h = o.h, m = o.typ === 'eisen' || o.typ === 'gitter' ? ['eisen'] : [(r.wand && r.wand.holz) || 'holz', r.wand && r.wand.sf], d = .152;
  n.stoff(...m);
  const s = .115, t = .028;
  if (m[0] !== 'eisen') {
    for (const sg of [-1, 1]) { n.kiste(sg * (b / 2 + s / 2 - .01), 0, t / 2, s, h + .01, t, .008); n.kiste(sg * (b / 2 + s / 2 - .01), 0, t / 2 + .004, s + .02, .19, t + .012, .006); }
    n.kiste(0, h, t / 2, b + 2 * s + .02, s, t, .008); n.kiste(0, h + s, t / 2 + .012, b + 2 * s + .1, .035, t + .035, .01);
  } else { for (const sg of [-1, 1]) n.kiste(sg * (b / 2 + .04), 0, .015, .09, h + .04, .03, .006); n.kiste(0, h, .015, b + .17, .09, .03, .006); }
  n.viereck([-b / 2, 0, -d], [-b / 2, 0, 0], [-b / 2, h, 0], [-b / 2, h, -d], { teil: .5 }); n.viereck([b / 2, 0, 0], [b / 2, 0, -d], [b / 2, h, -d], [b / 2, h, 0], { teil: .5 });
  n.viereck([-b / 2, h, 0], [b / 2, h, 0], [b / 2, h, -d], [-b / 2, h, -d], { teil: .5 });
  n.stoff(m[0] === 'eisen' ? 'beton' : 'holz', m[1]); n.viereck([-b / 2, .001, 0], [b / 2, .001, 0], [b / 2, .001, -d], [-b / 2, .001, -d], { teil: .5 });
  // nur fuer den Lichtbacker: geschlossenes Blatt
  const alt = n.stoffName; n.stoff('holz'); const e = n.E('B'), k = e.zahl; for (const [x, y] of [[-b / 2, 0], [b / 2, 0], [b / 2, h], [-b / 2, h]]) n.punkt(e, x, y, -.15, 0, 0, 1, 0, 0); n.vier(e, k, k + 1, k + 2, k + 3); n.stoffName = alt;
}

function fenster(n, o, r) {
  const b = o.b, h = o.h, D = .2, st = o.stoff || (r.wand && r.wand.fh) || 'holz', ft = o.ton ?? (r.wand && r.wand.ff2), rb = .055;
  n.stoff((r.wand && r.wand.laibung) || 'putz', r.wand && r.wand.lf);
  n.viereck([-b / 2, 0, -D], [-b / 2, 0, 0], [-b / 2, h, 0], [-b / 2, h, -D], { teil: .5 }); n.viereck([b / 2, 0, 0], [b / 2, 0, -D], [b / 2, h, -D], [b / 2, h, 0], { teil: .5 });
  n.viereck([-b / 2, h, 0], [b / 2, h, 0], [b / 2, h, -D], [-b / 2, h, -D], { teil: .5 }); n.viereck([-b / 2, 0, 0], [b / 2, 0, 0], [b / 2, 0, -D], [-b / 2, 0, -D], { teil: .5 });
  n.stoff(st, ft);
  if (!o.nackt) { const s = .10; for (const sg of [-1, 1]) n.kiste(sg * (b / 2 + s / 2 - .01), -.03, .014, s, h + .04, .028, .008); n.kiste(0, h, .014, b + 2 * s, s, .028, .008); n.kiste(0, h + s, .026, b + 2 * s + .08, .035, .055, .01); if (o.u > .15) n.kiste(0, -.05, .04, b + 2 * s + .06, .045, .12, .012); }
  // Rahmen und Sprossen
  const z = -D + .035, k = (x, y, w, hh, d = .06) => n.kiste(x, y, z, w, hh, d, .008, { teil: .7 });
  k(-b / 2 + rb / 2, 0, rb, h); k(b / 2 - rb / 2, 0, rb, h); k(0, 0, b, rb); k(0, h - rb, b, rb);
  const nx = o.sx ?? Math.max(1, Math.round(b / .5)), ny = o.sy ?? Math.max(1, Math.round(h / .62)), kampf = h > 2.1 ? h * .72 : 0;
  for (let i = 1; i < nx; i++) k(-b / 2 + b * i / nx, 0, nx % 2 === 0 && i === nx / 2 ? .06 : .026, h, nx % 2 === 0 && i === nx / 2 ? .06 : .035);
  if (kampf) k(0, kampf, b, .07, .07);
  for (let j = 1; j < ny; j++) { const y = h * j / ny; if (!kampf || Math.abs(y - kampf) > .2) k(0, y, b, .026, .035); }
  // Scheibe
  n.stoff('glas', null, o.truebe ?? .35); n.ton = [b / 2, h, 1];                 // Groesse der Scheibe fuer den Schmutzrand
  { const e = n.E('G'), q = e.zahl; for (const [x, y] of [[-b / 2, 0], [b / 2, 0], [b / 2, h], [-b / 2, h]]) n.punkt(e, x, y, -D, 0, 0, 1, x, y); n.vier(e, q, q + 1, q + 2, q + 3); }
  const c = n.P(0, h / 2, -D), U = n.D(1, 0, 0), N = n.D(0, 0, 1); n.fenster.push({ c, U, V: [0, 1, 0], N, w: b, h, hell: o.hell ?? 1 });
  if (o.vorhang) { const v = o.vorhang; TEILE.vorhang(n, { b: b + .5, h: h + (o.u || 0) - .02 + .28, y: -(o.u || 0) + .02, z: .11, offen: v.offen ?? .75, ton: v.ton || '#6b1f22', stoff: v.stoff }); }
}

/** Kompletter Raum */
export function baueRaum(haus, id) {
  const r = haus.raeume[id], n = new Netz(r.dichte || 13); n.zz = zufall(parseInt(hash(id), 36));
  huelle(n, haus, r, id);
  (r.teile || []).forEach((t, i) => {
    if (t.weg) return;
    const f = TEILE[t.t]; if (!f) { console.warn('Teil unbekannt:', t.t); return; }
    n.wer = i + 1; n.zz = zufall(parseInt(hash(id + ':' + t.t + ':' + (t.saat ?? 0)), 36) + i * 7919);
    n.bei(t.x || 0, (t.y || 0) + r.y, t.z || 0, (t.r || 0) * Math.PI / 180, () => f(n, t, r), t.s || 1);
  });
  return packe(n);
}
/** Einzelnes Teil fuer Vorschau und bewegliche Dinge */
export function baueTeil(t, r = {}, saat = 1) { const n = new Netz(8); n.zz = zufall(saat); n.wer = 1; TEILE[t.t](n, t, r); return packe(n); }
export function baueFrei(fn, saat = 1) { const n = new Netz(8); n.zz = zufall(saat); fn(n); return packe(n); }

/** Verteilt Tafeln auf den Atlas und macht typisierte Felder daraus. */
export function packe(n) {
  const T = n.tafeln.map((t, i) => ({ t, i, w: Math.max(2, Math.ceil(t.w * t.d)) + 3, h: Math.max(2, Math.ceil(t.h * t.d)) + 3 })), fl = T.reduce((s, q) => s + q.w * q.h, 0);
  let W = 128; while (W < 1024 && (W * W < fl * 1.05 || T.some(q => q.w > W))) W *= 2;
  T.sort((a, b) => b.h - a.h || a.i - b.i); let x = 0, y = 0, zh = 0;
  for (const q of T) { if (x + q.w > W) { x = 0; y += zh; zh = 0; } if (q.w > W) throw Error('Tafel zu gross: ' + q.w); q.t.x = x; q.t.y = y; q.t.pw = q.w; q.t.ph = q.h; x += q.w; zh = Math.max(zh, q.h); }
  const Hl = T.length ? y + zh : 0; let v = 0; const teile = [];
  for (const e of n.eimer.values()) {
    const z = e.zahl, g = { art: e.art, stoff: e.stoff, zahl: z, pos: new Float32Array(e.p), nrm: new Float32Array(e.n), uv: new Float32Array(e.uv), ton: new Float32Array(e.c), idx: z > 65535 ? new Uint32Array(e.i) : new Uint16Array(e.i), wer: new Int32Array(e.wer), lm: null, vbasis: 0 };
    if (e.art === 'A') { g.lm = new Float32Array(z * 2); for (let k = 0; k < z; k++) { const t = n.tafeln[e.lm[k * 3]]; g.lm[k * 2] = t.x + 1.5 + e.lm[k * 3 + 1] / t.w * (t.pw - 3); g.lm[k * 2 + 1] = t.y + 1.5 + e.lm[k * 3 + 2] / t.h * (t.ph - 3); } }
    else if (e.art === 'P') { g.vbasis = v; v += z; }
    teile.push(g);
  }
  const H = Hl + Math.ceil(v / W);
  return { teile, tafeln: n.tafeln, W, Hl, H: Math.max(1, H), vzahl: v, sperren: n.sperren, gehbar: n.gehbar, lampen: n.lampen, fenster: n.fenster, punkte: n.punkte, strahlen: n.strahlen };
}
/** Fingerabdruck: aendert sich am Raum etwas, ist sein Licht veraltet. */
export function raumhash(haus, id) {
  const r = { ...haus.raeume[id] }; for (const k of ['kameras', 'name', 'nebel', 'stufe', 'hall', 'gruppe']) delete r[k];
  let n = r.teile.length; while (n && r.teile[n - 1].weg) n--; r.teile = r.teile.slice(0, n).map(t => t.weg ? 0 : t);   // geloeschte zaehlen nur, wenn sie die Reihenfolge verschieben
  return hash(JSON.stringify([r, haus.oeffnungen.filter(o => !o.weg && (o.a === id || o.b === id)).map(o => { const { schloss, name, id: i, ...q } = o; return q; })]));
}
