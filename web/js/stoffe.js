// Materialtabelle. Einzige Stelle, an der steht, welche Textur wie gross liegt.
// m: Meter je Kachel (Zahl oder [breit, hoch]);  f: Grundfarbe;  rau: Faktor auf die Rauheit
// metall 0..1;  leucht: Eigenleuchten (haengt am Lampenlicht des Raums);  zwei: beidseitig sichtbar
// an: Stoff der Anderswelt, der diesen dort ersetzt
// geist: wirft keinen Schatten beim Lichtbacken und wird nicht getroffen
import { FARBEN } from './daten_farben.js';
import { MODELLE } from './daten_modelle.js';

const hex = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
export const farbe = h => Array.isArray(h) ? h : hex(h);

export const STOFFE = {
  dielen:    { tex: 'dielen', m: 1.9, an: 'a_holz' },
  parkett:   { tex: 'parkett', m: 1.5, an: 'a_boden' },
  holz:      { tex: 'holz', m: 1.2, an: 'a_holz' },
  holz_rot:  { tex: 'holz', m: 1.2, f: [1.25, .9, .75], rau: .8, an: 'a_holz' },
  holz_schwarz: { tex: 'holz', m: 1.2, f: [.36, .36, .38], rau: .6, an: 'a_holz' },
  holz_hell: { tex: 'holz_hell', m: 1.3, an: 'a_holz' },
  taefelung: { tex: 'taefelung', m: [.78, 1.1], an: 'a_wand' },
  tapete:    { tex: 'tapete', m: 1.05, an: 'a_wand' },
  streif:    { tex: 'tapete_streif', m: 1.2, an: 'a_wand' },
  putz:      { tex: 'putz', m: 2.6, an: 'a_fleisch' },
  beton:     { tex: 'beton', m: 3, an: 'a_boden' },
  ziegel:    { tex: 'ziegel', m: 1.55, an: 'a_wand' },
  wandfliese: { tex: 'fliese_wand', m: 1.7, an: 'a_fliese' },
  bodenfliese: { tex: 'fliese_boden', m: 1.5, an: 'a_boden' },
  mosaik:    { tex: 'mosaik', m: 1.1, an: 'a_fliese' },
  schach:    { tex: 'schach', m: 2.2, an: 'a_boden' },
  marmor:    { tex: 'marmor', m: 1.6 },
  stein:     { tex: 'stein', m: 2.2, an: 'a_boden' },
  fels:      { tex: 'fels', m: 3, an: 'a_fleisch' },
  erde:      { tex: 'erde', m: 1.2 },
  kohle:     { tex: 'kohle', m: .9 },
  eisen:     { tex: 'eisen', m: 1.6, metall: .35, an: 'a_wand' },
  lack:      { tex: 'lack', m: 1.8, metall: .1, an: 'a_wand' },
  messing:   { tex: 'messing', m: .6, metall: 1 },
  chrom:     { tex: 'eisen', m: .8, f: [2.6, 2.6, 2.7], metall: .9, rau: .5 },
  emaille:   { tex: 'emaille', m: 1.6, an: 'a_fliese' },
  porzellan: { tex: 'marmor', m: 2, f: [1.12, 1.12, 1.1], rau: .6 },
  leinen:    { tex: 'leinen', m: 1.4, zwei: 1, an: 'a_stoff' },
  samt:      { tex: 'samt', m: .8, zwei: 1, an: 'a_stoff' },
  leder:     { tex: 'leder', m: .7, an: 'a_fleisch' },
  figur:     { rau: 1, figur: 1 }, figurhaar: { rau: 1, figur: 1, haar: 1 },
  spuren:    { tex: 'spuren', art: 'webp', spur: 1, geist: 1 },
  polster:   { tex: 'polster', m: 1.5, an: 'a_fleisch' },
  buecher:   { tex: 'buecher', m: [.9, .72] },
  teppich_rot:  { tex: 'teppich_rot', m: 1, an: 'a_stoff' }, teppich_blau: { tex: 'teppich_blau', m: 1, an: 'a_stoff' },
  teppich_gold: { tex: 'teppich_gold', m: 1, an: 'a_stoff' }, laeufer: { tex: 'laeufer', m: 1, an: 'a_stoff' },
  bilder:    { tex: 'bilder', m: 1 },
  papier:    { tex: 'leinen', m: 2, f: [1.25, 1.2, 1.05], zwei: 1 },
  blatt:     { tex: 'samt', m: .5, f: [.62, .9, .38], zwei: 1, rau: .62 },
  rinde:     { tex: 'erde', m: .35, f: [2.2, 1.9, 1.6] },
  stoff:     { tex: 'leinen', m: 1, an: 'a_stoff' },
  schwarz:   { tex: 'eisen', m: 1, f: [.12, .12, .12] },
  // Anderswelt: ersetzt den Stoff, auf dessen an sie steht
  a_wand:    { tex: 'a_wand', m: 2.2, metall: .3 },
  a_boden:   { tex: 'a_boden', m: 1.6, metall: .4 },
  a_fleisch: { tex: 'a_fleisch', m: 2.2 },
  a_holz:    { tex: 'a_holz', m: 1.6 },
  a_fliese:  { tex: 'a_fliese', m: 1.6 },
  a_stoff:   { tex: 'a_stoff', m: 1 },
  // Leuchtendes und Durchsichtiges
  licht:     { leucht: 1, geist: 1 },
  glut:      { leucht: 1, geist: 1, feuer: 1 },
  schnee:    { leucht: 1, geist: 1, schnee: 1 },
  flamme:    { leucht: 1, geist: 1, flamme: 1 },
  schirm:    { tex: 'leinen', m: .5, f: [1.1, .95, .7], leucht: .55, geist: 1, zwei: 1 },
  glas:      { glas: 1, geist: 1 },
  klarglas:  { klar: 1, geist: 1 },
  wasser:    { wasser: 1, geist: 1 },
  strahl:    { strahl: 1, geist: 1 },
};
// Gescannte Moebel: jedes hat sein eigenes Bild. Metall steckt im Alphakanal der Reliefkarte
const ROST = 'rollstuhl bettgestell tonne muelltonne wagen metallregal mikroskop fernseher kronleuchter', TUCH = 'sessel sofa karton koffer';
for (const k in MODELLE) { STOFFE['m_' + k] = { tex: 'm_' + k, art: 'webp', modell: 1, m: .8, an: ROST.includes(k) ? 'a_wand' : TUCH.includes(k) ? 'a_stoff' : 'a_holz' }; FARBEN['m_' + k] = MODELLE[k].f; }
for (const k in STOFFE) {
  const s = STOFFE[k], c = FARBEN[s.tex] || [.5, .5, .5], f = s.f || [1, 1, 1];
  s.name = k; s.albedo = c.map((v, i) => Math.min(.92, v * f[i])); s.f = f;
  s.mx = Array.isArray(s.m) ? s.m[0] : s.m || 1; s.my = Array.isArray(s.m) ? s.m[1] : s.m || 1;
}
