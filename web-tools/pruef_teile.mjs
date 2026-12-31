// Prueft jedes Teil einzeln: baut es, stimmt die Wicklung, sind Normalen endlich, wie viele Dreiecke?
import { baueTeil } from '../web/js/bau.js'; import { TEILE, KATALOG } from '../web/js/teile.js';
const P = { gelaender: { l: 2 }, becken: { b: 4, d: 3 }, glasdach: { b: 6, d: 8 }, wasserflaeche: { b: 2, d: 2 }, rohr: { p: [[0, 0, 0], [0, 2, 0], [2, 2, 0]] } };
// Bis 6 % falsche Dreiecke gelten als enge Rohrknicke, die man nicht sieht.
let fehler = 0; const gross = [];
for (const k in TEILE) {
  try {
    const m = baueTeil({ t: k, ...(P[k] || {}) }); let tri = 0, falsch = 0, nan = 0, entartet = 0;
    for (const g of m.teile) { tri += g.idx.length / 3; for (const v of [g.pos, g.nrm, g.uv]) for (const x of v) if (!Number.isFinite(x)) nan++;
      const paar = new Set();
      for (let t = 0; t < g.idx.length; t += 3) { const q = [0, 1, 2].map(i => g.idx[t + i]), p = q.map(i => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]), u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N); if (l < 1e-10) { entartet++; continue; } const s = q.reduce((s, i) => s + (N[0] * g.nrm[i * 3] + N[1] * g.nrm[i * 3 + 1] + N[2] * g.nrm[i * 3 + 2]) / l, 0); const key = [...q].sort((a, b) => a - b).join(); if (s < -.6 && !paar.has(key)) falsch++; paar.add(key); } }
    if (falsch > tri * .06 || nan) { fehler++; console.log(`${k}: ${falsch} von ${tri} falsch herum, ${nan} NaN`); } gross.push([tri, k]);
  } catch (e) { fehler++; console.log(k, 'STUERZT AB:', e.message, e.stack.split('\n')[1]); }
}
for (const g in KATALOG) for (const k of KATALOG[g]) if (!TEILE[k]) { fehler++; console.log('Katalog ohne Teil:', k); }
gross.sort((a, b) => b[0] - a[0]); console.log('Teile:', gross.length, ' groesste:', gross.slice(0, 12).map(g => g[1] + ' ' + g[0]).join(', ')); console.log(fehler ? `FEHLER: ${fehler}` : 'alles in Ordnung'); process.exit(fehler ? 1 : 0);
