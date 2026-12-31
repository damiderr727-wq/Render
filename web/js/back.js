// Lichtbacker: Pathtracer fuer Lightmaps, Eckpunktlicht und Lichtsonden.
// Zwei getrennte Schichten: L = Lampen (RGB), S = Himmel/Mond (eine Zahl). So kann das Spiel
// Lampen flackern lassen, den Strom abschalten und Blitze zeigen, ohne neu zu rechnen.
// Dazu die Hauptrichtung des Lichts, damit Oberflaechenrelief auch im gebackenen Licht sichtbar ist.
import { STOFFE } from './stoffe.js';
import { zufall } from './netz.js';
const { sqrt, cos, sin, PI, min, max, abs, hypot, floor, ceil } = Math;

export class BVH {
  constructor(tri, alb, zwei, wer) { // tri: Float32Array 9 je Dreieck
    const n = tri.length / 9; this.n = n; this.ord = new Uint32Array(n); for (let i = 0; i < n; i++) this.ord[i] = i;
    const b = new Float32Array(n * 6), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = tri[i * 9 + k], d = tri[i * 9 + 3 + k], e = tri[i * 9 + 6 + k], lo = min(a, d, e), hi = max(a, d, e); b[i * 6 + k] = lo; b[i * 6 + 3 + k] = hi; c[i * 3 + k] = (lo + hi) / 2; }
    const K = max(1, 2 * n); this.box = new Float32Array(K * 6); this.links = new Int32Array(K); this.zahl = new Int32Array(K); this.k = 0;
    const o = this.ord, BINS = 12, bz = new Int32Array(BINS), bb = new Float32Array(BINS * 6), R = new Float32Array(BINS);
    const bau = (a, e) => {
      const id = this.k++, B = this.box, q = id * 6; for (let k = 0; k < 3; k++) { B[q + k] = Infinity; B[q + 3 + k] = -Infinity; } const cl = [Infinity, Infinity, Infinity], ch = [-Infinity, -Infinity, -Infinity];
      for (let i = a; i < e; i++) { const t = o[i]; for (let k = 0; k < 3; k++) { if (b[t * 6 + k] < B[q + k]) B[q + k] = b[t * 6 + k]; if (b[t * 6 + 3 + k] > B[q + 3 + k]) B[q + 3 + k] = b[t * 6 + 3 + k]; const m = c[t * 3 + k]; if (m < cl[k]) cl[k] = m; if (m > ch[k]) ch[k] = m; } }
      const m = e - a; if (m <= 4) { this.links[id] = a; this.zahl[id] = m; return id; }
      let best = Infinity, ba = -1, bs = 0;
      for (let ax = 0; ax < 3; ax++) { const w = ch[ax] - cl[ax]; if (w < 1e-6) continue; bz.fill(0); for (let i = 0; i < BINS; i++) for (let k = 0; k < 3; k++) { bb[i * 6 + k] = Infinity; bb[i * 6 + 3 + k] = -Infinity; }
        for (let i = a; i < e; i++) { const t = o[i], s = min(BINS - 1, ((c[t * 3 + ax] - cl[ax]) / w * BINS) | 0); bz[s]++; for (let k = 0; k < 3; k++) { if (b[t * 6 + k] < bb[s * 6 + k]) bb[s * 6 + k] = b[t * 6 + k]; if (b[t * 6 + 3 + k] > bb[s * 6 + 3 + k]) bb[s * 6 + 3 + k] = b[t * 6 + 3 + k]; } }
        const area = z => { const x = z[3] - z[0], y = z[4] - z[1], w2 = z[5] - z[2]; return x < 0 ? 0 : x * y + y * w2 + w2 * x; }, ac = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; let zz = 0;
        for (let s = BINS - 1; s > 0; s--) { zz += bz[s]; for (let k = 0; k < 3; k++) { ac[k] = min(ac[k], bb[s * 6 + k]); ac[3 + k] = max(ac[3 + k], bb[s * 6 + 3 + k]); } R[s] = zz * area(ac); }
        const al = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; zz = 0; for (let s = 0; s < BINS - 1; s++) { zz += bz[s]; for (let k = 0; k < 3; k++) { al[k] = min(al[k], bb[s * 6 + k]); al[3 + k] = max(al[3 + k], bb[s * 6 + 3 + k]); } const kost = zz * area(al) + R[s + 1]; if (zz && zz < m && kost < best) { best = kost; ba = ax; bs = s; } } }
      let mid; if (ba < 0) mid = (a + e) >> 1; else { const w = ch[ba] - cl[ba]; let i = a, j = e - 1; while (i <= j) { const s = min(BINS - 1, ((c[o[i] * 3 + ba] - cl[ba]) / w * BINS) | 0); if (s <= bs) i++; else { const t = o[i]; o[i] = o[j]; o[j] = t; j--; } } mid = i; if (mid === a || mid === e) mid = (a + e) >> 1; }
      this.zahl[id] = 0; bau(a, mid); this.links[id] = bau(mid, e); return id; // linkes Kind liegt immer bei id+1
    };
    if (n) bau(0, n);
    // Dreiecke in Blattreihenfolge: v0, e1, e2, n
    this.t = new Float32Array(n * 12); this.alb = new Float32Array(n * 3); this.zwei = new Uint8Array(n); this.wer = new Int32Array(n);
    for (let i = 0; i < n; i++) { const s = o[i], T = this.t, q = i * 12, z = s * 9; for (let k = 0; k < 3; k++) { T[q + k] = tri[z + k]; T[q + 3 + k] = tri[z + 3 + k] - tri[z + k]; T[q + 6 + k] = tri[z + 6 + k] - tri[z + k]; if (alb) this.alb[i * 3 + k] = alb[s * 3 + k]; } const nx = T[q + 4] * T[q + 8] - T[q + 5] * T[q + 7], ny = T[q + 5] * T[q + 6] - T[q + 3] * T[q + 8], nz = T[q + 3] * T[q + 7] - T[q + 4] * T[q + 6], l = hypot(nx, ny, nz) || 1; T[q + 9] = nx / l; T[q + 10] = ny / l; T[q + 11] = nz / l; if (zwei) this.zwei[i] = zwei[s]; if (wer) this.wer[i] = wer[s]; }
    this.st = new Int32Array(96); this.tt = 0;
  }
  // naechster Treffer: Dreiecksnummer oder -1, Abstand in this.tt. nur=true: irgendein Treffer genuegt
  strahl(ox, oy, oz, dx, dy, dz, tm, nur) {
    if (!this.n) return -1; const B = this.box, T = this.t, S = this.st, L = this.links, Z = this.zahl, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, id = 0, hit = -1;
    for (;;) {
      const z = Z[id];
      if (z) { for (let i = L[id], e = i + z; i < e; i++) { const q = i * 12, a = T[q + 3], b = T[q + 4], c = T[q + 5], d = T[q + 6], f = T[q + 7], g = T[q + 8], px = dy * g - dz * f, py = dz * d - dx * g, pz = dx * f - dy * d, det = a * px + b * py + c * pz; if (det > -1e-10 && det < 1e-10) continue; const inv = 1 / det, tx = ox - T[q], ty = oy - T[q + 1], tz = oz - T[q + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * c - tz * b, qy = tz * a - tx * c, qz = tx * b - ty * a, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (d * qx + f * qy + g * qz) * inv; if (t > 1e-4 && t < tm) { tm = t; hit = i; if (nur) return i; } } }
      else { const l = id + 1, r = L[id]; let q = l * 6, t1 = (B[q] - ox) * ix, t2 = (B[q + 3] - ox) * ix, lo = t1 < t2 ? t1 : t2, hi = t1 < t2 ? t2 : t1; t1 = (B[q + 1] - oy) * iy; t2 = (B[q + 4] - oy) * iy; if (t1 > t2) { const h = t1; t1 = t2; t2 = h; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; t1 = (B[q + 2] - oz) * iz; t2 = (B[q + 5] - oz) * iz; if (t1 > t2) { const h = t1; t1 = t2; t2 = h; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; const tl = hi >= lo && hi > 0 && lo < tm ? lo : Infinity;
        q = r * 6; t1 = (B[q] - ox) * ix; t2 = (B[q + 3] - ox) * ix; lo = t1 < t2 ? t1 : t2; hi = t1 < t2 ? t2 : t1; t1 = (B[q + 1] - oy) * iy; t2 = (B[q + 4] - oy) * iy; if (t1 > t2) { const h = t1; t1 = t2; t2 = h; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; t1 = (B[q + 2] - oz) * iz; t2 = (B[q + 5] - oz) * iz; if (t1 > t2) { const h = t1; t1 = t2; t2 = h; } if (t1 > lo) lo = t1; if (t2 < hi) hi = t2; const tr = hi >= lo && hi > 0 && lo < tm ? lo : Infinity;
        if (tl !== Infinity) { if (tr !== Infinity) { if (tl <= tr) { S[sp++] = r; id = l; } else { S[sp++] = l; id = r; } } else id = l; continue; } if (tr !== Infinity) { id = r; continue; } }
      if (!sp) break; id = S[--sp];
    }
    this.tt = tm; return hit;
  }
}

/** Dreieckssammlung aus einem gebauten Raum. alles=true nimmt auch Glas und Leuchtendes (fuer das Antippen im Editor) */
export function dreiecke(m, alles = false) {
  let n = 0; const G = m.teile.filter(g => alles ? g.art !== 'B' : !STOFFE[g.stoff].geist); for (const g of G) n += g.idx.length / 3;
  const tri = new Float32Array(n * 9), alb = new Float32Array(n * 3), zwei = new Uint8Array(n), wer = new Int32Array(n); let k = 0;
  for (const g of G) { const S = STOFFE[g.stoff]; for (let i = 0; i < g.idx.length; i += 3, k++) { for (let j = 0; j < 3; j++) { const v = g.idx[i + j] * 3; tri[k * 9 + j * 3] = g.pos[v]; tri[k * 9 + j * 3 + 1] = g.pos[v + 1]; tri[k * 9 + j * 3 + 2] = g.pos[v + 2]; } const v = g.idx[i] * 4; for (let j = 0; j < 3; j++) alb[k * 3 + j] = min(.9, S.albedo[j] * g.ton[v + j]); zwei[k] = S.zwei || g.art === 'B' ? 1 : 0; wer[k] = g.wer[i / 3]; } }
  return { tri, alb, zwei, wer };
}
export function szene(m, r) { const d = dreiecke(m), mo = r.mond; let mond = null; if (mo && m.fenster.length) { const l = hypot(...mo); mond = mo.map(v => -v / l); } return { bvh: new BVH(d.tri, d.alb, d.zwei, d.wer), lampen: r.strom ? m.lampen.filter(l => !l.feuer) : m.lampen, fenster: m.fenster, mond, mondst: r.mondst ?? 2.4 }; }

/** Beleuchtungsstaerke an einem Punkt. out: [r,g,b,himmel, dx,dy,dz, rueckseitenanteil] */
export function sammler(sz, saat = 1) {
  const rnd = zufall(saat), { bvh, lampen, fenster, mond, mondst } = sz, nl = lampen.length, nf = fenster.length, gew = new Float32Array(nl), direkt = [0, 0, 0, 0], dir = [0, 0, 0];
  // Direktlicht an p,n -> direkt; bei merk: gewichtete Richtung nach dir
  const direktlicht = (x, y, z, nx, ny, nz, merk, a1, a2) => {
    direkt[0] = direkt[1] = direkt[2] = direkt[3] = 0;
    if (nl) { let sum = 0; for (let i = 0; i < nl; i++) { const L = lampen[i], dx = L.p[0] - x, dy = L.p[1] - y, dz = L.p[2] - z, d2 = dx * dx + dy * dy + dz * dz, c = (dx * nx + dy * ny + dz * nz) / sqrt(d2); gew[i] = c > -.2 ? (L.f[0] + L.f[1] + L.f[2]) / (d2 + .05) * (max(c, 0) + .08) : 0; sum += gew[i]; }
      if (sum > 0) { let u = rnd() * sum, i = 0; while (i < nl - 1 && (u -= gew[i]) > 0) i++; const L = lampen[i], pw = gew[i] / sum; if (pw > 0) { const w = a1 * 2 * PI, h = a2 * 2 - 1, q = sqrt(max(0, 1 - h * h)); let dx = L.p[0] + L.r * q * cos(w) - x, dy = L.p[1] + L.r * h - y, dz = L.p[2] + L.r * q * sin(w) - z; const d = hypot(dx, dy, dz); dx /= d; dy /= d; dz /= d; const c = dx * nx + dy * ny + dz * nz; if (c > 0 && bvh.strahl(x, y, z, dx, dy, dz, d - .01, true) < 0) { const k = c / max(d * d, .02) / pw; direkt[0] = L.f[0] * k; direkt[1] = L.f[1] * k; direkt[2] = L.f[2] * k; if (merk) { const g = (direkt[0] + direkt[1] + direkt[2]) / 3; dir[0] += dx * g; dir[1] += dy * g; dir[2] += dz * g; } } } } }
    if (nf) { const F = fenster[(rnd() * nf) | 0], s = (rnd() - .5) * F.w, t = (rnd() - .5) * F.h; let dx = F.c[0] + F.U[0] * s + F.V[0] * t - x, dy = F.c[1] + F.U[1] * s + F.V[1] * t - y, dz = F.c[2] + F.U[2] * s + F.V[2] * t - z; const d2 = dx * dx + dy * dy + dz * dz, d = sqrt(d2); dx /= d; dy /= d; dz /= d; const c = dx * nx + dy * ny + dz * nz, cf = -(dx * F.N[0] + dy * F.N[1] + dz * F.N[2]); if (c > 0 && cf > 0 && bvh.strahl(x, y, z, dx, dy, dz, d - .01, true) < 0) { const g = min(2.6, F.hell * c * cf * F.w * F.h / (PI * max(d2, .04)) * nf); direkt[3] += g; if (merk) { dir[0] += dx * g; dir[1] += dy * g; dir[2] += dz * g; } }
      if (mond) { const j = .02, mx = mond[0] + (a1 - .5) * j, my = mond[1] + (a2 - .5) * j, mz = mond[2] + (rnd() - .5) * j, c2 = mx * nx + my * ny + mz * nz; if (c2 > 0 && bvh.strahl(x, y, z, mx, my, mz, 60, true) < 0) { const g = c2 * mondst; direkt[3] += g; if (merk) { dir[0] += mx * g; dir[1] += my * g; dir[2] += mz * g; } } } }
  };
  return (x, y, z, nx, ny, nz, spp, spr, out) => {
    x += nx * .006; y += ny * .006; z += nz * .006; let R = 0, G = 0, B = 0, S = 0, rueck = 0; dir[0] = dir[1] = dir[2] = 0; const o1 = rnd(), o2 = rnd();
    // Tangentenbasis
    let tx, ty, tz; if (abs(ny) < .9) { const l = hypot(nz, nx); tx = nz / l; ty = 0; tz = -nx / l; } else { const l = hypot(ny, nz); tx = 0; ty = -nz / l; tz = ny / l; } const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    for (let s = 0; s < spp; s++) {
      const u1 = (o1 + s * .7548776662466927) % 1, u2 = (o2 + s * .5698402909980532) % 1; direktlicht(x, y, z, nx, ny, nz, true, u1, u2); R += direkt[0]; G += direkt[1]; B += direkt[2]; S += direkt[3];
      let px = x, py = y, pz = z, ax = nx, ay = ny, az = nz, tR = 1, tG = 1, tB = 1, Tx = tx, Ty = ty, Tz = tz, Bx = bx, By = by, Bz = bz, r1 = u2, r2 = (u1 + .37) % 1, fx = 0, fy = 0, fz = 0;
      for (let k = 0; k < spr; k++) {
        const r = sqrt(r1), w = r2 * 2 * PI, a = r * cos(w), b = r * sin(w), c = sqrt(1 - r1), dx = Tx * a + Bx * b + ax * c, dy = Ty * a + By * b + ay * c, dz = Tz * a + Bz * b + az * c, h = bvh.strahl(px, py, pz, dx, dy, dz, 80, false);
        if (k === 0) { fx = dx; fy = dy; fz = dz; } if (h < 0) break; const q = h * 12, T = bvh.t; let hx = T[q + 9], hy = T[q + 10], hz = T[q + 11]; if (hx * dx + hy * dy + hz * dz > 0) { if (!bvh.zwei[h]) { if (k === 0) rueck++; break; } hx = -hx; hy = -hy; hz = -hz; }
        const t = bvh.tt; px += dx * t + hx * .004; py += dy * t + hy * .004; pz += dz * t + hz * .004; tR *= bvh.alb[h * 3]; tG *= bvh.alb[h * 3 + 1]; tB *= bvh.alb[h * 3 + 2]; direktlicht(px, py, pz, hx, hy, hz, false, rnd(), rnd()); const cR = min(2.2, tR * direkt[0]), cG = min(2.2, tG * direkt[1]), cB = min(2.2, tB * direkt[2]), cS = min(2, (tR + tG + tB) / 3 * direkt[3]); R += cR; G += cG; B += cB; S += cS; const g = (cR + cG + cB) / 3 + cS; dir[0] += fx * g; dir[1] += fy * g; dir[2] += fz * g;
        if (k + 1 < spr) { ax = hx; ay = hy; az = hz; if (abs(ay) < .9) { const l = hypot(az, ax); Tx = az / l; Ty = 0; Tz = -ax / l; } else { const l = hypot(ay, az); Tx = 0; Ty = -az / l; Tz = ay / l; } Bx = ay * Tz - az * Ty; By = az * Tx - ax * Tz; Bz = ax * Ty - ay * Tx; r1 = rnd(); r2 = rnd(); } } }
    out[0] = R / spp; out[1] = G / spp; out[2] = B / spp; out[3] = S / spp; const l = hypot(...dir); if (l > 1e-7) { out[4] = dir[0] / l; out[5] = dir[1] / l; out[6] = dir[2] / l; } else { out[4] = nx; out[5] = ny; out[6] = nz; } out[7] = rueck / spp; return out;
  };
}

export const LSKALA = 8, SSKALA = 5;
const kod = (v, s) => max(0, min(255, (sqrt(max(0, v) / s) * 255 + .5) | 0));
function okt(x, y, z) { const l = abs(x) + abs(y) + abs(z) || 1; x /= l; y /= l; z /= l; if (y < 0) { const a = (1 - abs(z)) * (x >= 0 ? 1 : -1), b = (1 - abs(x)) * (z >= 0 ? 1 : -1); x = a; z = b; } return [max(0, min(255, (x * .5 + .5) * 255 + .5 | 0)), max(0, min(255, (z * .5 + .5) * 255 + .5 | 0))]; }

/** Backt einen Raum. Ergebnis: RGBA-Bild (2W x H): links Lampen, rechts Himmel + Richtung; dazu Sonden */
export function backe(m, r, { spp = 32, vspp = spp, spr = 3, saat = 7, melde = null } = {}) {
  const sz = szene(m, r), f = sammler(sz, saat), { W, H, Hl } = m, N = W * H, E = new Float32Array(N * 7), ok = new Uint8Array(N), o = new Float64Array(8); let fertig = 0; const ges = m.tafeln.length + m.teile.length;
  for (const t of m.tafeln) { const p = new Float32Array(3);
    for (let j = 0; j < t.ph; j++) for (let i = 0; i < t.pw; i++) { const s = min(t.w - .004, max(.004, (i - 1) / (t.pw - 3) * t.w)), v = min(t.h - .004, max(.004, (j - 1) / (t.ph - 3) * t.h)); for (let k = 0; k < 3; k++) p[k] = t.o[k] + t.U[k] * s + t.V[k] * v; const q = (t.y + j) * W + t.x + i; if (t.M) mal(t.M, p); f(p[0], p[1], p[2], ...(t.NW || t.N), spp, spr, o); for (let k = 0; k < 7; k++) E[q * 7 + k] = o[k]; ok[q] = o[7] < .35 ? 1 : 0; }
    entrausche(E, ok, W, t); melde && melde(++fertig / ges); }
  for (const g of m.teile) { if (g.art === 'P') for (let k = 0; k < g.zahl; k++) { const q = Hl * W + g.vbasis + k, a = k * 3; f(g.pos[a], g.pos[a + 1], g.pos[a + 2], g.nrm[a], g.nrm[a + 1], g.nrm[a + 2], vspp, spr, o); for (let j = 0; j < 7; j++) E[q * 7 + j] = o[j]; } melde && melde(++fertig / ges); }
  const bild = new Uint8Array(2 * W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 7, a = (y * 2 * W + x) * 4, b = a + W * 4, d = okt(E[q + 4], E[q + 5], E[q + 6]); bild[a] = kod(E[q], LSKALA); bild[a + 1] = kod(E[q + 1], LSKALA); bild[a + 2] = kod(E[q + 2], LSKALA); bild[b] = kod(E[q + 3], SSKALA); bild[b + 1] = d[0]; bild[b + 2] = d[1]; bild[a + 3] = bild[b + 3] = 255; }
  return { bild, B: 2 * W, H, sonden: sonden(sz, r, f, max(24, vspp >> 1), spr) };
}
function mal(M, p) { const [x, y, z] = p; for (let k = 0; k < 3; k++) p[k] = M[k] * x + M[3 + k] * y + M[6 + k] * z + M[9 + k]; }

function entrausche(E, ok, W, t) {
  const w = t.pw, h = t.ph, A = new Float32Array(w * h * 7), g = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = (t.y + j) * W + t.x + i, a = j * w + i; g[a] = ok[q]; for (let k = 0; k < 7; k++) A[a * 7 + k] = E[q * 7 + k]; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * w + i, q = ((t.y + j) * W + t.x + i) * 7, l0 = A[a * 7] + A[a * 7 + 1] + A[a * 7 + 2], s0 = A[a * 7 + 3], gut = g[a]; const S = [0, 0, 0, 0, 0, 0, 0]; let ws = 0, wl = 0; const R = gut ? 2 : 4;
    for (let y = max(0, j - R); y <= min(h - 1, j + R); y++) for (let x = max(0, i - R); x <= min(w - 1, i + R); x++) { const b = y * w + x; if (!g[b]) continue; const d = (x - i) ** 2 + (y - j) ** 2, l = A[b * 7] + A[b * 7 + 1] + A[b * 7 + 2], e = Math.exp(-d / (gut ? 3 : 5)), u = gut ? e * Math.exp(-(((l - l0) / (.12 + .3 * max(l0, l))) ** 2)) : e, v = gut ? e * Math.exp(-(((A[b * 7 + 3] - s0) / (.03 + .25 * max(s0, A[b * 7 + 3]))) ** 2)) : e; wl += u; ws += v; for (let k = 0; k < 3; k++) S[k] += A[b * 7 + k] * u; S[3] += A[b * 7 + 3] * v; for (let k = 4; k < 7; k++) S[k] += A[b * 7 + k] * e; }
    if (wl > 0) for (let k = 0; k < 3; k++) E[q + k] = S[k] / wl; if (ws > 0) E[q + 3] = S[3] / ws; const L = hypot(S[4], S[5], S[6]); if (L > 1e-6) for (let k = 4; k < 7; k++) E[q + k] = S[k] / L; }
}

// Lichtsonden: 3D-Gitter, je Punkt sechs Achsenrichtungen (Umgebungswuerfel) fuer Figuren und Tueren
const ACHSEN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function sonden(sz, r, f, spp, spr) {
  const nx = max(2, Math.round((r.x1 - r.x0) / 1.1) + 1), ny = max(2, Math.round(r.h / 1.5) + 1), nz = max(2, Math.round((r.z1 - r.z0) / 1.1) + 1), n = nx * ny * nz, V = new Float32Array(n * 24), gut = new Uint8Array(n), o = new Float64Array(8), idx = (i, j, k) => (j * nz + k) * nx + i;
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const q = idx(i, j, k), x = r.x0 + .22 + (r.x1 - r.x0 - .44) * i / (nx - 1), y = r.y + .25 + (r.h - .5) * j / (ny - 1), z = r.z0 + .22 + (r.z1 - r.z0 - .44) * k / (nz - 1); let ru = 0; ACHSEN.forEach((a, s) => { f(x, y, z, ...a, spp, spr, o); ru += o[7]; for (let c = 0; c < 4; c++) V[q * 24 + s * 4 + c] = o[c]; }); gut[q] = ru / 6 < .3 ? 1 : 0; }
  for (let d = 0; d < 4; d++) { const g2 = gut.slice(); for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const q = idx(i, j, k); if (gut[q]) continue; let c = 0; const S = new Float32Array(24); for (const [a, b, e] of ACHSEN) { const x = i + a, y = j + b, z = k + e; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue; const p = idx(x, y, z); if (!gut[p]) continue; c++; for (let s = 0; s < 24; s++) S[s] += V[p * 24 + s]; } if (c) { for (let s = 0; s < 24; s++) V[q * 24 + s] = S[s] / c; g2[q] = 1; } } gut.set(g2); }
  const d = new Uint8Array(n * 24); for (let i = 0; i < d.length; i++) d[i] = kod(V[i], i % 4 === 3 ? SSKALA : LSKALA); return { nx, ny, nz, d };
}
