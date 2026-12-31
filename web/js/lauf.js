// Bewegung ohne Grafik: Boden, Kollision, Sichtlinien, Tueren, Kamerawahl. Laeuft auch in Node fuer die Pruefwerkzeuge.
const { min, max, abs, hypot } = Math;

export class Lauf {
  constructor(haus) { this.haus = haus; this.raeume = {}; this.tueren = []; }
  bei(x, y, z) { let b = null, bd = 1e9; for (const id in this.haus.raeume) { const r = this.haus.raeume[id]; if (y < r.y - .6 || y > r.y + r.h - .3) continue; const dx = max(r.x0 - x, x - r.x1, 0), dz = max(r.z0 - z, z - r.z1, 0), d = hypot(dx, dz); if (d < bd) { bd = d; b = id; } } return bd < .4 ? b : null; }
  nachbarn(id) { return this.tueren.filter(t => t.o.b && (t.o.a === id || t.o.b === id)).map(t => t.o.a === id ? t.o.b : t.o.a); }
  tuer(id) { return this.tueren.find(t => t.id === id); }
  oeffne(t, px, pz) { t.seite = (px - t.x) * t.N.x + (pz - t.z) * t.N.z > 0 ? -1 : 1; if (t.wahl && t.wahl.k[t.seite] > t.wahl.k[-t.seite]) t.seite *= -1; t.ziel = 1; } schliesse(t) { t.ziel = 0; }

  // ------------------------------------------------ Kollision und Boden
  umgebung(id) { const l = [id]; for (const t of this.tueren) if (t.o.b && (t.o.a === id || t.o.b === id)) l.push(t.o.a === id ? t.o.b : t.o.a); return l.filter(q => this.raeume[q]).map(q => this.raeume[q]); }
  boden(x, z, y, raeume) { let b = null; for (const R of raeume) for (const g of R.m.gehbar) { if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue; const u = (x - g.x0) / (g.x1 - g.x0), v = (z - g.z0) / (g.z1 - g.z0), h = (g.h[0] * (1 - u) + g.h[1] * u) * (1 - v) + (g.h[2] * (1 - u) + g.h[3] * u) * v; if (h <= y + .45 && h >= y - .75 && (b === null || h > b)) b = h; } return b; }
  /** Trittflaeche fuer einen Fuss: auf Treppen die echte Stufe statt der Rampe */
  tritt(x, z, y, raeume) { let b = null; for (const R of raeume) for (const g of R.m.gehbar) { if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue; const u = (x - g.x0) / (g.x1 - g.x0), v = (z - g.z0) / (g.z1 - g.z0); let h = (g.h[0] * (1 - u) + g.h[1] * u) * (1 - v) + (g.h[2] * (1 - u) + g.h[3] * u) * v; if (h > y + .45 || h < y - .75) continue; if (g.s) h = g.u + Math.min(Math.floor((h - g.u) / g.s + .001) + 1, Math.round((max(...g.h) - g.u) / g.s)) * g.s; if (b === null || h > b) b = h; } return b; }
  schiebe(p, r, raeume, extra = []) { // p {x,y,z}: Kreis aus allen Sperren herausschieben
    for (let n = 0; n < 4; n++) { let bew = false; const pr = s => { if (s.y1 < p.y + .28 || s.y0 > p.y + 1.7) return; const dx = p.x - s.x, dz = p.z - s.z, a = dx * s.ax + dz * s.az, b = -dx * s.az + dz * s.ax, ca = max(-s.hw, min(s.hw, a)), cb = max(-s.hd, min(s.hd, b)); let ea = a - ca, eb = b - cb, d2 = ea * ea + eb * eb; if (d2 > r * r) return; let da, db; if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; da = ea * k; db = eb * k; } else { const qa = s.hw - abs(a), qb = s.hd - abs(b); if (qa < qb) { da = (qa + r) * (a < 0 ? -1 : 1); db = 0; } else { da = 0; db = (qb + r) * (b < 0 ? -1 : 1); } } p.x += da * s.ax - db * s.az; p.z += da * s.az + db * s.ax; bew = true; };
      for (const R of raeume) for (const s of R.m.sperren) pr(s); for (const t of this.tueren) if (t.auf < .55 && abs(t.y - p.y) < 1.5 && abs(t.x - p.x) < 2 && abs(t.z - p.z) < 2) pr({ x: t.x, z: t.z, ax: 1, az: 0, hw: t.qu ? t.breite / 2 : .05, hd: t.qu ? .05 : t.breite / 2, y0: t.y, y1: t.y + t.h }); for (const s of extra) pr(s); if (!bew) break; } return p; }
  /** Bewegt p um dx,dz; liefert true, wenn sich etwas bewegt hat */
  gehe(p, dx, dz, r, id, extra) { const R = this.umgebung(id), schritte = Math.ceil(hypot(dx, dz) / (r * .6)) || 1, x0 = p.x, z0 = p.z; for (let i = 0; i < schritte; i++) { const v = [[dx, dz], [dx, 0], [0, dz]]; for (const [a, b] of v) { if (!a && !b) continue; const q = this.schiebe({ x: p.x + a / schritte, y: p.y, z: p.z + b / schritte }, r, R, extra), h = this.boden(q.x, q.z, p.y, R); if (h === null || hypot(q.x - p.x, q.z - p.z) > r) continue; p.x = q.x; p.z = q.z; p.y = h; break; } } return hypot(p.x - x0, p.z - z0) > 1e-5; }
  /** Freie Sicht zwischen zwei Punkten, nur hohe Sperren und geschlossene Tueren zaehlen */
  sicht_(a, b, raeume, hoch = 1.3) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const test = s => { const ox = a.x - s.x, oz = a.z - s.z, pa = ox * s.ax + oz * s.az, pb = -ox * s.az + oz * s.ax, da = dx * s.ax + dz * s.az, db = -dx * s.az + dz * s.ax; let t0 = 0, t1 = 1; for (const [o, d, h] of [[pa, da, s.hw], [pb, db, s.hd]]) { if (abs(d) < 1e-9) { if (abs(o) > h) return 1; } else { let u = (-h - o) / d, v = (h - o) / d; if (u > v) [u, v] = [v, u]; t0 = max(t0, u); t1 = min(t1, v); } } if (abs(dy) < 1e-9) { if (a.y < s.y0 || a.y > s.y1) return 1; } else { let u = (s.y0 - a.y) / dy, v = (s.y1 - a.y) / dy; if (u > v) [u, v] = [v, u]; t0 = max(t0, u); t1 = min(t1, v); } return t0 <= t1 ? t0 : 1; }; let t = 1; for (const R of raeume) for (const s of R.m.sperren) if (s.y1 - s.y0 > hoch) t = min(t, test(s)); for (const q of this.tueren) if (q.auf < .5) t = min(t, test({ x: q.x, z: q.z, ax: 1, az: 0, hw: q.qu ? q.breite / 2 : .05, hd: q.qu ? .05 : q.breite / 2, y0: q.y, y1: q.y + q.h })); return t; }
}

// ------------------------------------------------ feste Kameras
/** Weltposition und Blickziel einer Kamera; Hoehen gelten ab Raumboden, ausser der Raum sagt kabs */
export const kamOrt = (r, k) => { const y = r.kabs ? 0 : r.y; return { p: [k.p[0], k.p[1] + y, k.p[2]], b: [k.blick[0], k.blick[1] + y, k.blick[2]] }; };
export const inZone = (r, k, p, rand = 0) => { const y = r.kabs ? 0 : r.y; if (k.zone && (p.x < k.zone[0] - rand || p.z < k.zone[1] - rand || p.x > k.zone[2] + rand || p.z > k.zone[3] + rand)) return false; return !(k.y && (p.y < k.y[0] + y - rand * .3 || p.y > k.y[1] + y + rand * .3)); };
/** Kamera fuer einen Standort. Die laufende bleibt, bis der Spieler ihre Zone deutlich verlaesst */
export function kamWahl(r, p, alt = -1) {
  // Kleinste passende Zone gewinnt. Die laufende Kamera darf .3 m ueberziehen, eine neue muss .12 m tief betreten sein: kein Flackern an der Grenze
  const K = r.kameras, gr = k => k.zone ? (k.zone[2] - k.zone[0]) * (k.zone[3] - k.zone[1]) * (k.y ? 1 : 1.01) : 1e6; let b = -1, ba = 1e9;
  for (const tief of alt >= 0 ? [-.12, 0] : [0]) { for (let i = 0; i < K.length; i++) if (inZone(r, K[i], p, i === alt ? .3 : tief)) { const a = gr(K[i]) * (i === alt ? .999 : 1); if (a < ba) { ba = a; b = i; } } if (b >= 0) return b; }
  for (let i = 0; i < K.length; i++) { const o = kamOrt(r, K[i]).p, d = hypot(o[0] - p.x, (o[1] - p.y - 2) * 3, o[2] - p.z); if (d < ba) { ba = d; b = i; } } return b;
}
export const kamZiel = (r, k, p) => { const { b } = kamOrt(r, k), f = k.folge ?? .5; return [b[0] + (p.x - b[0]) * f, b[1] + (p.y + 1.05 - b[1]) * f, b[2] + (p.z - b[2]) * f]; };
/** Anschlag und Schwenkrichtung einer Tuer so waehlen, dass der offene Fluegel der Kamera die Figur nicht verdeckt.
    s: Band bei lokal -x oder +x; k[seite]: Zahl der verdeckten Wegpunkte, wenn der Fluegel zur Seite +N oder -N schwingt */
export function anschlag(haus, t, doppelt) {
  const c = Math.cos(t.ry), q = Math.sin(t.ry), w = doppelt ? t.breite / 2 : t.breite, P = []; for (const id of [t.o.a, t.o.b]) { const r = id && haus.raeume[id]; if (!r || !r.kameras.length) continue; const vorn = ((r.x0 + r.x1) / 2 - t.x) * t.N.x + ((r.z0 + r.z1) / 2 - t.z) * t.N.z > 0 ? 1 : -1; for (let a = .1; a < 1.3; a += .1) { const p = { x: t.x + t.N.x * a * vorn, y: t.y, z: t.z + t.N.z * a * vorn }; P.push([kamOrt(r, r.kameras[kamWahl(r, p)]).p, p]); } }
  const zu = (C, p, s, seite) => { const hx = t.x + c * s * t.breite / 2, hz = t.z - q * s * t.breite / 2, ex = t.N.x * seite, ez = t.N.z * seite, dx = p.x - C[0], dz = p.z - C[2], D = dx * ez - dz * ex; if (abs(D) < 1e-6) return 0; const f = ((hx - C[0]) * ez - (hz - C[2]) * ex) / D, l = ((C[0] + dx * f - hx) * ex + (C[2] + dz * f - hz) * ez); if (f <= 0 || f >= 1 || l < 0 || l > w) return 0; for (const h of [.5, 1.1, 1.6]) { const y = C[1] + (p.y + h - C[1]) * f - t.y; if (y < 0 || y > t.h) return 0; } return 1; };
  const wert = (L, seite) => P.reduce((n, [C, p]) => n + (L.some(s => zu(C, p, s, seite)) ? 1 : 0), 0); let b = null; for (const L of doppelt ? [[-1, 1]] : [[-1], [1]]) { const k = { 1: wert(L, 1), '-1': wert(L, -1) }, g = min(k[1], k[-1]) * 100 + max(k[1], k[-1]); if (!b || g < b.g) b = { g, s: L[0], k }; } return b;
}
