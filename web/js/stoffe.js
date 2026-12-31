// Materialtabelle. Einzige Stelle, an der steht, welche Textur wie gross liegt.
// m: Meter je Kachel (Zahl oder [breit, hoch]);  f: Grundfarbe;  rau: Faktor auf die Rauheit
// metall 0..1;  leucht: Eigenleuchten (haengt am Lampenlicht des Raums);  zwei: beidseitig sichtbar
// geist: wirft keinen Schatten beim Lichtbacken und wird nicht getroffen
import { FARBEN } from './daten_farben.js';

const hex = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
export const farbe = h => Array.isArray(h) ? h : hex(h);

export const STOFFE = {
  dielen:    { tex: 'dielen', m: 1.7 },
  parkett:   { tex: 'parkett', m: 1.15 },
  holz:      { tex: 'holz', m: 1.1, f: [.80, .85, .88] },
  holz_rot:  { tex: 'holz', m: 1.1, f: [1.5, .82, .62], rau: .7 },
  holz_schwarz: { tex: 'holz', m: 1.1, f: [.30, .27, .25], rau: .55 },
  holz_hell: { tex: 'holz_hell', m: 1.3, f: [.84, .90, .96] },
  taefelung: { tex: 'taefelung', m: [.78, 1.1] },
  tapete:    { tex: 'tapete', m: 1.05 },
  streif:    { tex: 'tapete_streif', m: .9 },
  putz:      { tex: 'putz', m: 2.4 },
  beton:     { tex: 'beton', m: 2.6 },
  ziegel:    { tex: 'ziegel', m: [1.0, .68] },
  wandfliese: { tex: 'fliese_wand', m: [.8, .8] },
  bodenfliese: { tex: 'fliese_boden', m: 1.2 },
  mosaik:    { tex: 'mosaik', m: .9 },
  schach:    { tex: 'schach', m: 2.4 },
  marmor:    { tex: 'marmor', m: 1.6 },
  stein:     { tex: 'stein', m: 2.4 },
  fels:      { tex: 'fels', m: 2.6 },
  erde:      { tex: 'erde', m: 1.2 },
  kohle:     { tex: 'kohle', m: .9 },
  eisen:     { tex: 'eisen', m: 1.1, metall: .55 },
  lack:      { tex: 'lack', m: 1.3, metall: .1 },
  messing:   { tex: 'messing', m: .6, metall: 1 },
  chrom:     { tex: 'eisen', m: .8, f: [2.6, 2.6, 2.7], metall: .9, rau: .5 },
  emaille:   { tex: 'emaille', m: 1.2 },
  porzellan: { tex: 'marmor', m: 2, f: [1.12, 1.12, 1.1], rau: .6 },
  leinen:    { tex: 'leinen', m: .9, zwei: 1 },
  samt:      { tex: 'samt', m: .8, zwei: 1 },
  leder:     { tex: 'leder', m: .7 },
  figur:     { rau: 1.25, zwei: 1 },
  fleck:     { f: [.16, .13, .12], rau: .55, geist: 1 },
  polster:   { tex: 'polster', m: 1.6 },
  buecher:   { tex: 'buecher', m: [.9, .72] },
  teppich_rot:  { tex: 'teppich_rot', m: 1 }, teppich_blau: { tex: 'teppich_blau', m: 1 },
  teppich_gold: { tex: 'teppich_gold', m: 1 }, laeufer: { tex: 'laeufer', m: 1 },
  bilder:    { tex: 'bilder', m: 1 },
  papier:    { tex: 'leinen', m: 2, f: [1.25, 1.2, 1.05], zwei: 1 },
  blatt:     { tex: 'samt', m: .5, f: [.62, .9, .38], zwei: 1, rau: .62 },
  rinde:     { tex: 'erde', m: .35, f: [2.2, 1.9, 1.6] },
  stoff:     { tex: 'leinen', m: .7 },
  schwarz:   { tex: 'eisen', m: 1, f: [.12, .12, .12] },
  // Leuchtendes und Durchsichtiges
  licht:     { leucht: 1, geist: 1 },
  glut:      { leucht: 1, geist: 1, feuer: 1 },
  schirm:    { tex: 'leinen', m: .5, f: [1.1, .95, .7], leucht: .55, geist: 1, zwei: 1 },
  glas:      { glas: 1, geist: 1 },
  klarglas:  { klar: 1, geist: 1 },
  wasser:    { wasser: 1, geist: 1 },
  strahl:    { strahl: 1, geist: 1 },
};
for (const k in STOFFE) {
  const s = STOFFE[k], c = FARBEN[s.tex] || [.5, .5, .5], f = s.f || [1, 1, 1];
  s.name = k; s.albedo = c.map((v, i) => Math.min(.92, v * f[i])); s.f = f;
  s.mx = Array.isArray(s.m) ? s.m[0] : s.m || 1; s.my = Array.isArray(s.m) ? s.m[1] : s.m || 1;
}
