// Figuren: Netz mit Haut, Kleidung und Haar, 30 Knochen, bewegt durch Bewegungsaufnahmen (fig/bewegung.bin).
//
// Ein Bild entsteht in fuenf Schritten:
//   1. Gangarten und Stehen werden in gemeinsamer Schrittphase gemischt (Phase laeuft mit dem Weg mit)
//   2. Handlungen (Schlag, Aufheben, Sturz ...) legen sich darueber; jeder Wechsel klingt weich aus (Traegheit)
//   3. Zusaetze: Blick, Atem, Kurvenlage, Treffer als gedaempfte Feder, Zucken
//   4. Fuesse stehen waehrend des Bodenkontakts fest in der Welt, auch auf Stufen
//   5. Arme greifen ihr Ziel (Zielen, Zupacken)
import { THREE, material, raumwerte, figurbild } from './grafik.js';
const { sin, cos, PI, min, max, abs, hypot, sqrt, atan2, exp } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const kl = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, gl = t => { t = kl(t, 0, 1); return t * t * (3 - 2 * t); }, wdiff = a => atan2(sin(a), cos(a));
const bog = (x, s, e) => gl(x / s) * (1 - gl((x - e) / (1 - e)));

// ---------------------------------------------------------------- Laden
const daten = new Map(); let BEW = null;
async function ladeBewegung() {
  const b = await (await fetch('fig/bewegung.bin')).arrayBuffer(), L = new DataView(b).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L)));
  return BEW = { ...k, nb: k.kn.length, br: k.kn.length * 4 + 4, d: new Int16Array(b.slice(4 + L)) };
}
let bewLauf = null;
export function ladeFigur(name) {
  if (!daten.has(name)) daten.set(name, (async () => {
    bewLauf ||= ladeBewegung();
    const [b] = await Promise.all([fetch(`fig/${name}.bin`).then(r => r.arrayBuffer()), bewLauf]);
    const L = new DataView(b).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))), n = k.nv; let o = 4 + L;
    const nimm = (T, c) => { const a = new T(b.slice(o, o + c * T.BYTES_PER_ELEMENT)); o += c * T.BYTES_PER_ELEMENT; return a; };
    const p = nimm(Int16Array, n * 4), nr = nimm(Int8Array, n * 4), uv = nimm(Uint16Array, n * 2), si = nimm(Uint8Array, n * 4), sw = nimm(Uint8Array, n * 4), ix = nimm(Uint32Array, k.n0 + k.n1), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = p[i * 4 + j] * k.s;
    const bau = ind => { const g = new THREE.BufferGeometry(), at = (N, a, c, no) => g.setAttribute(N, new THREE.BufferAttribute(a, c, no)); at('position', pos, 3); at('normal', nr, 4, true); at('uv', uv, 2, true); at('skinIndex', si, 4); at('skinWeight', sw, 4, true); g.setIndex(new THREE.BufferAttribute(ind, 1)); return g; };
    return { sk: k.sk, fest: bau(ix.slice(0, k.n0)), haar: k.n1 ? bau(ix.slice(k.n0)) : null, bild: figurbild(name) };
  })());
  return daten.get(name);
}

/** Wer sich wie bewegt. steh/geh/lauf/...: Aufnahmen. beuge: Rumpf vor, kopf: Nacken vor, zucken: Anfaelle */
export const STILE = {
  held: { steh: 'steh', geh: 'geh', lauf: 'lauf', rueck: 'rueck', schleich: 'schleich', wund: 'wund', angst: 'dunkel' },
  schlaefer: { steh: 'schlaf_steh', geh: 'schlaf_geh', lauf: 'schlaf_jagd', zucken: .35, kopf: .12 },
  schwester: { steh: 'schwester_steh', geh: 'schwester_geh', lauf: 'schwester_jagd', zucken: 1, kopf: .3, schief: .22 },
  waerter: { steh: 'waerter_steh', geh: 'waerter_geh', lauf: 'waerter_jagd', beuge: .06 },
  direktor: { steh: 'direktor_steh', geh: 'direktor_geh', lauf: 'direktor_jagd', zucken: .4, schief: -.12 },
  marlene: { steh: 'steh', geh: 'geh', lauf: 'lauf' },
};
/** Handlungen. c: Aufnahme, treff: Anteil der Aufnahme, an dem es knallt, bei: Anteil der Dauer im Spiel */
const TATEN = {
  schlag: { c: 'schlag', treff: .42, bei: .42, kopf: .85 }, buecken: { c: 'heben', treff: .34, bei: .4, ganz: 1 }, wuchten: { c: 'schwung', treff: .5, bei: .45, ganz: 1 },
};

/** Schlag von oben. Zeilen: Zeit, Staerke, Hand rechts/hoch/vor (ab Schulter), Richtung des Schafts, Rumpfdrehung, Neigung */
const HIEB = [[0, 0, -.05, -.35, .20, 0, .6, .8, 0, 0], [.16, .85, -.20, .10, .02, .1, .95, -.2, -.35, -.05], [.28, 1, -.17, .26, -.05, .15, .55, -.85, -.55, -.12], [.36, 1, -.06, .24, .30, .05, .8, .55, -.05, .05], [.42, 1, .06, -.02, .50, .02, .12, 1, .38, .20], [.50, 1, .20, -.30, .42, .25, -.45, .85, .60, .30], [.66, .9, .20, -.40, .32, .3, -.35, .85, .45, .22], [1, 0, -.02, -.40, .22, 0, .5, .8, 0, 0]], HIEB_A = [1, 2, 3, 4, 5, 6, 7], HIEB_R = [1, 8, 9];
function lies(T, a, w) { let i = 0; while (i < T.length - 2 && T[i + 1][0] < a) i++; const A = T[i], B = T[i + 1], t = kl((a - A[0]) / (B[0] - A[0]), 0, 1), Z = T[max(0, i - 1)], E = T[min(T.length - 1, i + 2)], h = B[0] - A[0]; return w.map(k => { const m0 = i ? (B[k] - Z[k]) / (B[0] - Z[0]) * h : 0, m1 = i < T.length - 2 ? (E[k] - A[k]) / (E[0] - A[0]) * h : 0, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * A[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * B[k] + (t3 - t2) * m1; }); }

// ---------------------------------------------------------------- Rechnen
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), qa = Q(), qb = Q(), qc = Q(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), OBEN = V(0, 1, 0), RECHTS = V(1, 0, 0), VORN = V(0, 0, 1);
const basis = (m, a, b) => { t1.copy(a).normalize(); t2.copy(b).addScaledVector(t1, -b.dot(t1)); if (t2.lengthSq() < 1e-8) t2.set(t1.y, -t1.x, .01); t2.normalize(); t3.crossVectors(t1, t2); m.makeBasis(t1, t2, t3); };
/** Drehung, die (d0, p0) auf (d, p) abbildet */
function rahmen(out, d0, p0, d, p) { basis(m1, d0, p0); basis(m2, d, p); return out.setFromRotationMatrix(m2.multiply(m1.transpose())); }
/** Kniepunkt zwischen a und ziel (ziel wird auf Reichweite gekuerzt), pol = Knickrichtung */
function knick(a, ziel, l1, l2, pol, out) {
  t4.subVectors(ziel, a); let d = t4.length(); const mx = (l1 + l2) * .9985; if (d > mx) { ziel.copy(a).addScaledVector(t4, mx / d); d = mx; } d = max(d, abs(l1 - l2) + .01); t4.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - x * x)); t3.copy(pol).addScaledVector(t4, -pol.dot(t4)); if (t3.lengthSq() < 1e-8) t3.set(0, 0, 1); t3.normalize(); return out.copy(a).addScaledVector(t4, x).addScaledVector(t3, h);
}
/** Haltung: 22 Knochen lokal, Wurzel, Bodenkontakt */
class Haltung { constructor(n) { this.q = new Float32Array(n * 4); this.h = [0, 0, 0]; this.k = [0, 0]; } leer() { this.q.fill(0); this.h.fill(0); this.k.fill(0); this.g = 0; } }
/** Bild f (gebrochen) einer Aufnahme mit Gewicht w dazumischen */
function dazu(H, name, f, w) {
  if (w < 1e-4) return; const c = BEW.clips[name], D = BEW.d, br = BEW.br, n4 = BEW.nb * 4, kreis = c.art !== 'tat'; if (kreis) f = ((f % c.n) + c.n) % c.n; else f = kl(f, 0, c.n - 1);
  const i = min(c.n - 1, Math.floor(f)), j = kreis ? (i + 1) % c.n : min(c.n - 1, i + 1), t = f - i, a = (c.o + i) * br, b = (c.o + j) * br, wa = w * (1 - t) / 32767, wb = w * t / 32767, q = H.q;
  for (let k = 0; k < n4; k += 4) { const ax = D[a + k], ay = D[a + k + 1], az = D[a + k + 2], aw = D[a + k + 3], bx = D[b + k], by = D[b + k + 1], bz = D[b + k + 2], bw = D[b + k + 3], s1 = q[k] * ax + q[k + 1] * ay + q[k + 2] * az + q[k + 3] * aw < 0 ? -1 : 1, s2 = (ax * bx + ay * by + az * bz + aw * bw < 0 ? -1 : 1) * s1; q[k] += s1 * wa * ax + s2 * wb * bx; q[k + 1] += s1 * wa * ay + s2 * wb * by; q[k + 2] += s1 * wa * az + s2 * wb * bz; q[k + 3] += s1 * wa * aw + s2 * wb * bw; }
  for (let k = 0; k < 3; k++) H.h[k] += w * mix(D[a + n4 + k], D[b + n4 + k], t) / 8000; const ko = D[(t < .5 ? a : b) + n4 + 3]; H.k[0] += w * (ko & 1); H.k[1] += w * (ko >> 1 & 1); H.g += w;
}
function norm(H) { const q = H.q; for (let k = 0; k < q.length; k += 4) { const l = 1 / (hypot(q[k], q[k + 1], q[k + 2], q[k + 3]) || 1); q[k] *= l; q[k + 1] *= l; q[k + 2] *= l; q[k + 3] *= l; } const g = 1 / (H.g || 1); for (let k = 0; k < 3; k++) H.h[k] *= g; H.k[0] *= g; H.k[1] *= g; }

export class Figur {
  constructor(d, name, { groesse = 1 } = {}) {
    this.name = name; this.stil = STILE[name] || STILE.held; this.d = d; this.sk = d.sk; this.gruppe = new THREE.Group(); this.g = groesse; const R = this.ruhe = d.sk.map(b => V(...b.p)), n = R.length;
    this.kn = d.sk.map(b => { const k = new THREE.Bone(); k.name = b.n; return k; }); d.sk.forEach((b, i) => { this.kn[i].position.copy(R[i]); if (b.e >= 0) { this.kn[i].position.sub(R[b.e]); this.kn[b.e].add(this.kn[i]); } });
    this.i = Object.fromEntries(d.sk.map((b, i) => [b.n, i])); this.ab = R.map((p, i) => d.sk[i].e < 0 ? p.clone() : p.clone().sub(R[d.sk[i].e]));
    const W = this.W = { ...raumwerte({ x0: -50, x1: 50, z0: -50, z1: 50, y: -10, h: 30 }) }; this.uBlut = { value: 0 }; this.mat = material('figur', 'D', W, { map: { value: d.bild.map }, nmap: { value: d.bild.nmap }, uBlut: this.uBlut }); W.uSonde = this.mat.uniforms.uSonde;
    const s = new THREE.Skeleton(this.kn), netz = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.layers.enable(1); this.netz.add(o); return o; }; this.netz = new THREE.Group(); this.netz.add(this.kn[0]); this.gruppe.add(this.netz); this.gruppe.updateMatrixWorld(true); s.calculateInverses(); this.koerper = netz(d.fest, this.mat);
    if (d.haar) { this.matH = material('figurhaar', 'D', W, { map: this.mat.uniforms.map, nmap: this.mat.uniforms.nmap, uBlut: this.uBlut, uTreffer: this.mat.uniforms.uTreffer }); this.matH.uniforms.uSonde = W.uSonde; this.haar = netz(d.haar, this.matH); this.haar.renderOrder = 1; this.haar.userData.ohneSchatten = true; }
    for (const o of [this.koerper, this.haar]) if (o) o.bind(s, new THREE.Matrix4()); this.skelett = s; this.gruppe.scale.setScalar(groesse);
    this.pos = V(); this.dreh = 0; this.v = 0; this.phase = 0; this.t = Math.random() * 20; this.akt = null; this.haltung = {}; this.gewicht = { geh: 0 }; this.last = V(); this.boden = null; this.neu = true; this.blick = null; this.kopfY = this.kopfX = 0; this.kurve = 0; this.lehn = 0; this.hy = 0; this.lieg = null; this.liegT = 0;
    this.G = R.map(Q); this.P = R.map(p => p.clone()); this.H = new Haltung(BEW.nb); this.H2 = new Haltung(BEW.nb); this.alt = new Float32Array(BEW.nb * 4); this.altH = [0, 0, 0]; this.vq = new Float32Array(BEW.nb * 4); this.vh = [0, 0, 0]; this.tr = 9; this.trd = .25; this.lok = R.map(Q); this.bi = BEW.kn.map(k => this.i[k]); this.dr = R.map(() => null);
    this.fuss = [0, 1].map(i => { const s = i ? 'R' : 'L'; return { s: i ? -1 : 1, ob: this.i['schenkel' + s], un: this.i['wade' + s], fu: this.i['fuss' + s], ze: this.i['zeh' + s], fest: false, sperr: false, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, h: 0, schritt: -1, von: [0, 0, 0] }; });
    this.arm = [0, 1].map(i => { const s = i ? 'R' : 'L', b = { s: i ? -1 : 1, sch: this.i['schulter' + s], oa: this.i['oberarm' + s], ua: this.i['unterarm' + s], dr: this.i['dreh' + s], ha: this.i['hand' + s], f1: this.i['finger' + s], f2: this.i['finger2' + s], da: this.i['daumen' + s], ziel: V(), ell: V(), w: 0, griff: 0, hd: V(0, 0, 1), hu: V(0, 1, 0), wh: 0 }; b.d0 = V().subVectors(R[b.f1], R[b.ha]).normalize(); b.u0 = V().subVectors(R[b.da], R[b.ha]); b.u0.addScaledVector(b.d0, -b.u0.dot(b.d0)).normalize(); b.n0 = V().crossVectors(b.d0, b.u0).multiplyScalar(b.s); b.kr = V().crossVectors(b.d0, b.n0).normalize(); b.l1 = R[b.oa].distanceTo(R[b.ua]); b.l2 = R[b.ua].distanceTo(R[b.ha]); return b; });
    this.lb = [R[this.fuss[0].ob].distanceTo(R[this.fuss[0].un]), R[this.fuss[0].un].distanceTo(R[this.fuss[0].fu])]; this.hoch = R[0].y / BEW.huefte; this.feder = { n: 0, y: 0, r: 0, vn: 0, vy: 0, vr: 0 };
  }
  setze(x, y, z, d) { this.pos.set(x, y, z); this.dreh = d; this.neu = true; }
  /** Aktion starten: name, Dauer in s */
  mach(name, dauer = .8, daten = {}) { this.akt = { name, t: 0, dauer, ...daten }; const T = TATEN[name]; if (T) this.traege(.16); if (name === 'treffer') this.wucht(daten.von ?? 0, 1); if (name === 'rueckstoss') { this.feder.vn -= 1.1; } }
  /** Stoss auf den Oberkoerper aus Richtung w (relativ zur Blickrichtung, 0 = von vorn) */
  wucht(w = 0, k = 1) { const F = this.feder; F.vn -= cos(w) * 11 * k; F.vr += sin(w) * 9 * k; F.vy += (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 5) * k; }
  /** Weicher Uebergang: ab jetzt klingt der Unterschied zur letzten Haltung aus */
  traege(dauer = .25) { this.trNeu = dauer; }
  /** Sofort hingelegt, ohne Sturz */
  legHin(art = 'ruecken') { this.haltung.liegt = art; this.lieg = art; this.liegT = 1; this.traege(0); }
  sanft(k, ziel, dt, tempo = 8) { const a = this.gewicht[k] ?? 0; return this.gewicht[k] = a + (ziel - a) * (1 - exp(-dt * tempo)); }
  zuWelt(v) { const c = cos(this.dreh), s = sin(this.dreh); return v.set(this.pos.x + (v.x * c + v.z * s) * this.g, this.pos.y + v.y * this.g, this.pos.z + (-v.x * s + v.z * c) * this.g); }
  zuLokal(v) { const c = cos(this.dreh), s = sin(this.dreh), x = (v.x - this.pos.x) / this.g, z = (v.z - this.pos.z) / this.g; return v.set(x * c - z * s, (v.y - this.pos.y) / this.g, x * s + z * c); }
  tritt(x, z) { const h = this.boden ? this.boden(x, z, this.pos.y) : null; return h === null || h === undefined ? 0 : (h - this.pos.y) / this.g; }

  /** Ein Bild weiter. Vorher pos/dreh setzen; Tempo und Schrittphase ergeben sich aus dem zurueckgelegten Weg */
  schritt(dt) {
    const S = this.stil, H = this.haltung, C = BEW.clips, g = this.g; this.t += dt; const neu = this.neu; if (neu) { this.last.copy(this.pos); this.ld = this.dreh; this.v = 0; this.neu = false; }
    const wx = this.pos.x - this.last.x, wz = this.pos.z - this.last.z, weg = hypot(wx, wz); this.last.copy(this.pos); const vz = dt > 0 ? min(weg / dt, 6) : 0, va = this.v; this.v += (vz - this.v) * (1 - exp(-dt * 11));
    const dd = wdiff(this.dreh - this.ld); this.ld = this.dreh; this.kurve += ((dt > 0 ? dd / dt : 0) - this.kurve) * (1 - exp(-dt * 7)); this.lehn += (kl((this.v - va) / max(dt, .001) * .022, -.16, .14) - this.lehn) * (1 - exp(-dt * 6));
    const v = this.v / g, vor = weg < 1e-5 ? (this.vor ?? 1) : (wx * sin(this.dreh) + wz * cos(this.dreh)) >= -weg * .3 ? 1 : -1; this.vor = vor;
    // ---- 1. Gangarten mischen
    const geht = this.sanft('geh', v > .1 ? 1 : 0, dt, v > .1 ? 10 : 7), hat = n => S[n] && C[S[n]]; const vg = C[S.geh].weg / C[S.geh].dauer, vl = C[S.lauf].weg / C[S.lauf].dauer; const wl = this.sanft('lauf', hat('rueck') && vor < 0 ? 0 : H.jagt || v > (H.lauf ?? 2.4) ? 1 : 0, dt, 6);
    const wr = hat('rueck') ? this.sanft('rueck', vor < 0 && v > .1 ? 1 : 0, dt, 9) : 0, ws = hat('schleich') ? this.sanft('schleich', H.schleich ? 1 : 0, dt, 6) : 0, ww = hat('wund') ? this.sanft('wund', H.wund || 0, dt, 3) : 0; const M = this.H; M.leer();
    const L = [[S.geh, (1 - wl) * (1 - wr) * (1 - ws) * (1 - ww * .85)], [S.lauf, wl * (1 - wr)]]; if (wr) L.push([S.rueck, wr]); if (ws) L.push([S.schleich, (1 - wl) * (1 - wr) * ws]); if (ww) L.push([S.wund, (1 - wl) * (1 - wr) * (1 - ws) * ww * .85]);
    let st = 0, vn = 0, su = 0; for (const [n, w] of L) { st += C[n].weg * w; vn += C[n].weg / C[n].dauer * w; su += w; } st /= su; vn /= su; const hoch = weg > 1e-5 ? abs(this.tritt(this.pos.x + wx / weg * .3 * g, this.pos.z + wz / weg * .3 * g) - this.tritt(this.pos.x - wx / weg * .3 * g, this.pos.z - wz / weg * .3 * g)) : 0; this.steil = (this.steil || 0) + (min(1, hoch / .3) - (this.steil || 0)) * (1 - exp(-dt * 8)); const dehn = kl((max(v, .15) / vn) ** .5, .62, 1.22) * (1 - .26 * this.steil); if (v > .02 || geht > .05) this.phase = (this.phase + (weg / g) / (st * dehn) * (weg > 0 ? 1 : 0)) % 4;
    for (const [n, w] of L) if (w * geht > .002) { const c = C[n]; dazu(M, n, (this.phase % c.zyklen) * c.n / c.zyklen, w * geht); }
    if (geht < .998) { const a = hat('angst') ? this.sanft('angst', H.angst || 0, dt, 2) : 0; for (const [n, w] of [[S.steh, 1 - a], [S.angst, a]]) if (n && w > .002) { const c = C[n]; dazu(M, n, this.t / c.dauer * c.n, w * (1 - geht)); } }
    norm(M); const dx = M.h[0], dz = M.h[2]; void dx; void dz; let frei = 0;       // frei: Fuesse folgen ganz der Aufnahme
    // ---- 2. Handlung darueber
    const A = this.akt; if (A) { A.t += dt; if (A.halt) A.t = min(A.t, A.dauer * .55); if (A.t >= A.dauer && !A.halt) { this.akt = null; if (TATEN[A.name]) this.traege(.28); } } const a = this.akt ? kl(A.t / A.dauer, 0, 1) : 0, an = this.akt ? A.name : '', T = TATEN[an];
    if (T) { const c = C[T.c], f = a < T.bei ? a / T.bei * T.treff : T.treff + (a - T.bei) / (1 - T.bei) * (1 - T.treff), Z = this.H2; Z.leer(); dazu(Z, T.c, f * (c.n - 1), 1); norm(Z); this.lege(M, Z, 1, T.ganz ? 1 : 1 - geht); if (T.kopf) for (const k of ['hals', 'kopf']) { const b = BEW.kn.indexOf(k) * 4, w = T.kopf * bog(a, .1, .85); qa.fromArray(M.q, b).slerp(qb.identity(), w).toArray(M.q, b); } }
    if (H.liegt || this.lieg) {
      if (H.liegt && this.lieg !== H.liegt) { this.lieg = H.liegt; this.liegT = 0; this.traege(.22); } const n = this.lieg === 'bauch' ? 'auf' : this.lieg === 'ruecken' ? 'fall_rueck' : 'hoch', c = C[n], um = n !== 'fall_rueck';
      if (H.liegt) this.liegT = min(1, this.liegT + dt / (H.sturzdauer || (n === 'fall_rueck' ? 1.5 : 1.45))); else { if (n === 'fall_rueck') { this.lieg = 'hoch'; this.traege(.6); } this.liegT -= dt / (this.steigdauer || 3.4); if (this.liegT <= 0) { this.lieg = null; this.traege(.4); } }
      const Z = this.H2; Z.leer(); const u = this.liegT; if (n === 'fall_rueck') dazu(Z, n, u * (c.n - 1), 1); else dazu(Z, n, (1 - (H.liegt ? u ** .8 : u)) * (c.n - 1), 1); void um; norm(Z); this.lege(M, Z, 1, 1); frei = 1;
    }
    if (H.sitzt) { const c = C.sitz_auf, Z = this.H2; Z.leer(); dazu(Z, 'sitz_auf', .02 * c.n, 1); norm(Z); this.lege(M, Z, 1, 1); frei = 1; }
    this.nach(M, neu, dt); this.pose(dt, M, { geht, wl, v, a, an, frei, dehn, neu, ww, vor, weg, wx, wz });
  }
  /** Haltung Z ueber M legen; bein: Anteil fuer Becken und Beine */
  lege(M, Z, w, bein) { const q = M.q, z = Z.q; for (let b = 0; b < BEW.nb; b++) { const n = BEW.kn[b], u = w * (n === 'becken' || /^(schenkel|wade|fuss|zeh)/.test(n) ? bein : 1), k = b * 4; if (u <= 0) continue; qa.fromArray(q, k); qb.fromArray(z, k); qa.slerp(qb, u); qa.toArray(q, k); } const u = w * bein; for (let k = 0; k < 3; k++) M.h[k] = mix(M.h[k], Z.h[k], u); M.k[0] = mix(M.k[0], Z.k[0], u); M.k[1] = mix(M.k[1], Z.k[1], u); }
  /** Traegheit: Sprung zwischen alter und neuer Haltung merken und ausklingen lassen */
  nach(M, neu, dt) {
    const n = BEW.nb, q = M.q; if (neu) { this.trNeu = undefined; this.tr = 9; }
    if (this.trNeu !== undefined) { if (this.trNeu > 0) { for (let b = 0; b < n; b++) { qa.fromArray(this.alt, b * 4); qb.fromArray(q, b * 4).invert(); qa.multiply(qb); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); qa.toArray(this.vq, b * 4); } for (let k = 0; k < 3; k++) this.vh[k] = this.altH[k] - M.h[k]; this.tr = 0; this.trd = this.trNeu; } else this.tr = 9; this.trNeu = undefined; }
    this.tr += dt; if (this.tr < this.trd) { const w = 1 - gl(this.tr / this.trd); for (let b = 0; b < n; b++) { qa.identity(); qb.fromArray(this.vq, b * 4); qa.slerp(qb, w); qc.fromArray(q, b * 4); qa.multiply(qc).toArray(q, b * 4); } for (let k = 0; k < 3; k++) M.h[k] += this.vh[k] * w; }
    this.alt.set(q); for (let k = 0; k < 3; k++) this.altH[k] = M.h[k];
  }
  /** Zusatzdrehung (Neigen nach vorn, Drehen nach links, Kippen) fuer einen Knochen in Figurkoordinaten */
  zusatz(n, x, y, z) { const i = this.i[n]; qa.setFromAxisAngle(OBEN, y); qb.setFromAxisAngle(RECHTS, x); qa.multiply(qb); qb.setFromAxisAngle(VORN, z); qa.multiply(qb); if (this.dr[i]) this.dr[i].premultiply(qa); else this.dr[i] = qa.clone(); }
  kette(ab = 0) { const { G, P, lok, sk, dr } = this; for (let i = ab; i < G.length; i++) { const e = sk[i].e; if (e < 0) { G[i].copy(lok[i]); } else { G[i].multiplyQuaternions(G[e], lok[i]); P[i].copy(this.ab[i]).applyQuaternion(G[e]).add(P[e]); } if (dr[i]) G[i].premultiply(dr[i]); } }

  pose(dt, M, o) {
    const S = this.stil, H = this.haltung, t = this.t, F = this.feder, { geht, wl, a, an, frei } = o; this.dr.fill(null); for (const l of this.lok) l.identity(); this.bi.forEach((i, b) => this.lok[i].fromArray(M.q, b * 4));
    // ---- 3. Zusaetze
    const ziel = this.sanft('ziel', H.zielt && !frei ? 1 : 0, dt, 12), hz = 90, hd = 11; for (const [p, vv] of [['n', 'vn'], ['y', 'vy'], ['r', 'vr']]) { F[vv] += (-F[p] * hz - F[vv] * hd) * dt; F[p] += F[vv] * dt; }
    const wach = 1 - frei, atem = sin(t * (1.45 + wl * 2.6 + o.ww * 1.2)) * (.012 + .012 * wl + .014 * o.ww); let bx = (S.beuge || 0) + F.n + this.lehn, by = F.y, bz = F.r + kl(-this.kurve * .05 * o.v, -.16, .16);
    if (an === 'griff') { const w = bog(a, .3, .8); bx += w * .30; } if (an === 'stoss') { const w = bog(a, .3, .55); by += w * .55 - bog(a, .15, .22) * .5; bx += w * .22; } if (an === 'schlag') { const [w, dr, nei] = lies(HIEB, a, HIEB_R); by += dr * w; bx += nei * w; } if (an === 'schrei') { const w = bog(a, .2, .75); bx -= w * .35 + w * sin(t * 40) * .012; } if (an === 'gehalten') { bx -= .2; by += sin(t * 9.3) * .16; bz += sin(t * 12.7) * .10; }
    this.zusatz('lende', bx * .25 * wach, by * .2, bz * .4); this.zusatz('brust', bx * .4 * wach + atem, by * .35, bz * .4); this.zusatz('brust2', bx * .35 * wach + atem * .6, by * .45, bz * .2);
    if (ziel > .01) { for (const n of ['lende', 'brust', 'brust2']) { const i = this.i[n]; this.lok[i].slerp(qc.identity(), ziel * .85); } const i = 0; qc.setFromAxisAngle(OBEN, atan2(2 * (this.lok[i].w * this.lok[i].y + this.lok[i].x * this.lok[i].z), 1 - 2 * (this.lok[i].x ** 2 + this.lok[i].y ** 2))); this.zusatz('lende', .05 * ziel, -.12 * ziel, 0); }
    let ky = 0, kx = 0; if (this.blick && !frei) { t1.copy(this.blick); this.zuLokal(t1); const w = atan2(t1.x, t1.z); if (abs(w) < 2) { ky = kl(w, -1.15, 1.15); kx = kl(-atan2(t1.y - 1.58, hypot(t1.x, t1.z)), -.5, .6); } } this.kopfY += (ky - this.kopfY) * (1 - exp(-dt * 5)); this.kopfX += (kx - this.kopfX) * (1 - exp(-dt * 5)); ky = this.kopfY; kx = this.kopfX; const sk = wach * (S.kopf || 0), sf = wach * (S.schief || 0) * (.8 + .2 * sin(t * .53));
    let zx = 0, zy = 0, zz = 0; if (S.zucken && wach) { this.anf = (this.anf ?? 2) - dt; if (this.anf < -.55) this.anf = (.8 + Math.random() * 4.5) / S.zucken; if (this.anf < 0) { const e = sin(-this.anf / .55 * PI) * min(1, S.zucken * 1.3); zy = sin(t * 71) * .5 * e; zz = sin(t * 57 + 1) * .34 * e; zx = sin(t * 63 + 2) * .16 * e; } }
    this.zusatz('brust2', 0, ky * .15 + zy * .08, 0); this.zusatz('hals', kx * .35 + sk * .6 + zx * .4, ky * .3 + zy * .3, sf * .5 + zz * .4); this.zusatz('kopf', kx * .5 + sk * .4 - bx * .35 * wach + zx, ky * .45 + zy, sf + zz);
    // ---- Becken setzen, Kette rechnen
    const P = this.P, G = this.G; P[0].set(M.h[0], M.h[1] * this.hoch, M.h[2]); if (frei && this.lieg) P[0].y += .035 * gl(this.liegT * 2); this.kette();
    // ---- 4. Fuesse
    if (!frei) this.fuesse(dt, M, o); else for (const f of this.fuss) { f.fest = false; f.ox = f.oz = f.oy = 0; f.schritt = -1; f.h = 0; }
    // ---- 5. Arme und Haende
    this.arme(dt, o, ziel);
    // ---- in Knochen schreiben
    for (let i = 0; i < G.length; i++) { const e = this.sk[i].e; if (e < 0) { this.kn[i].quaternion.copy(G[i]); this.kn[i].position.copy(P[i]); } else this.kn[i].quaternion.copy(G[e]).invert().multiply(G[i]); }
    const gr = this.gruppe; gr.position.copy(this.pos); gr.rotation.set(0, this.dreh, 0); gr.updateMatrixWorld(true);
  }

  fuesse(dt, M, o) {
    const { P, G, fuss } = this, g = this.g, geht = o.geht, c = cos(this.dreh), s = sin(this.dreh), einer = fuss.some(f => f.schritt >= 0); let tief = 0; const Z = [];
    const welt = (x, z) => [this.pos.x + (x * c + z * s) * g, this.pos.z + (-x * s + z * c) * g], lokal = (X, Zz) => { const x = (X - this.pos.x) / g, z = (Zz - this.pos.z) / g; return [x * c - z * s, x * s + z * c]; };
    for (const [i, f] of fuss.entries()) {
      const p = P[f.fu], lx = p.x, lz = P[0].z + (p.z - P[0].z) * mix(1, o.dehn, geht), kon = M.k[i] > .5; let [X, Zw] = welt(lx, lz); if (o.neu) { f.ox = f.oz = f.oy = 0; f.fest = false; f.h = this.tritt(X, Zw); f.schritt = -1; }
      if (geht > .35) {
        if (f.schritt >= 0) { f.ox = f.ax - X; f.oz = f.az - Zw; f.schritt = -1; }
        if (kon && !f.sperr) { if (!f.fest) { f.fest = true; f.x = X + f.ox; f.z = Zw + f.oz; f.yaw = this.dreh + f.oy; f.lauf = 0; } f.ox = f.x - X; f.oz = f.z - Zw; f.oy = wdiff(f.yaw - this.dreh); if (hypot(f.ox, f.oz) > .24 * g || abs(f.oy) > .7) { f.fest = false; f.sperr = true; } } else { if (!kon) f.sperr = false; f.fest = false; }
        if (!f.fest) { const k = exp(-dt * 11); f.ox *= k; f.oz *= k; f.oy *= k; }
      } else {        // Stehen: Fuss bleibt, wo er ist, bis er zu weit weg ist; dann ein kleiner Schritt
        if (!f.fest) { f.fest = true; f.x = X + f.ox; f.z = Zw + f.oz; f.yaw = this.dreh + f.oy; }
        if (f.schritt >= 0) { f.schritt += dt / .34; const e = gl(f.schritt); f.x = mix(f.von[0], X, e); f.z = mix(f.von[1], Zw, e); f.yaw = f.von[2] + wdiff(this.dreh - f.von[2]) * e; if (f.schritt >= 1) f.schritt = -1; }
        else if (!einer && !fuss[1 - i].schrittNeu && (hypot(f.x - X, f.z - Zw) > .075 * g || abs(wdiff(f.yaw - this.dreh)) > .5)) { f.schritt = 0; f.schrittNeu = true; f.von = [f.x, f.z, f.yaw]; }
        f.ox = f.x - X; f.oz = f.z - Zw; f.oy = wdiff(f.yaw - this.dreh);
      }
      const fx = X + f.ox, fz = Zw + f.oz; f.ax = fx; f.az = fz; let hz = this.tritt(fx, fz); if (!f.fest && geht > .35 && o.weg > 1e-5) { const q = .16 * g / o.weg; hz = max(hz, this.tritt(fx + o.wx * q, fz + o.wz * q)); } f.h += (hz - f.h) * (1 - exp(-dt * (f.fest ? 30 : hz > f.h ? 20 : 9))); if (abs(f.h) > .6) f.h = 0;
      const [x, z] = lokal(fx, fz), heb = f.schritt >= 0 ? sin(PI * min(1, f.schritt)) * .045 : 0; Z.push(t5.clone().set(x, p.y + f.h + heb, z)); tief = min(tief, f.h);
    }
    for (const f of fuss) f.schrittNeu = false;
    // Becken so weit senken, dass beide Beine reichen
    let hy = tief * .9; const l = (this.lb[0] + this.lb[1]) * .996; for (const [i, f] of fuss.entries()) { const h = P[f.ob], z = Z[i], q = l * l - (z.x - h.x) ** 2 - (z.z - h.z) ** 2, need = z.y + sqrt(max(.04, q)) - h.y; hy = min(hy, need); } this.hy = o.neu ? hy : this.hy + (hy - this.hy) * (1 - exp(-dt * (hy < this.hy ? 22 : 10))); const hub = this.hy; for (const p of P) p.y += hub;
    for (const [i, f] of fuss.entries()) {
      const h = P[f.ob], kn = P[f.un], fu = P[f.fu], z = Z[i], pol = t5.subVectors(kn, t1.addVectors(h, fu).multiplyScalar(.5)).clone(); if (pol.lengthSq() < .0009) pol.set(sin(f.oy) * .3, 0, 1).applyQuaternion(G[0]); pol.addScaledVector(t1.set(0, 0, 1).applyQuaternion(G[0]), .02); const w0 = V().subVectors(kn, h), w1 = V().subVectors(fu, kn), k2 = V(); knick(h, z, this.lb[0], this.lb[1], pol, k2);
      G[f.ob].premultiply(qa.setFromUnitVectors(w0.normalize(), t1.subVectors(k2, h).normalize())); G[f.un].premultiply(qa.setFromUnitVectors(w1.normalize(), t1.subVectors(z, k2).normalize())); P[f.un].copy(k2); P[f.fu].copy(z); if (abs(f.oy) > .001) { qa.setFromAxisAngle(OBEN, f.oy); G[f.fu].premultiply(qa); G[f.ze].premultiply(qa); } P[f.ze].copy(this.ab[f.ze]).applyQuaternion(G[f.fu]).add(z);
    }
  }

  arme(dt, o, ziel) {
    const { P, G, arm } = this, { a, an } = o, H = this.haltung, L = arm[0].l1 + arm[0].l2, t = this.t, brust = G[this.i.brust2], vorn = qc.setFromAxisAngle(OBEN, 0);
    for (const [i, b] of arm.entries()) {
      const s = b.s; let w = 0, wh = 0; const z = t5; z.copy(P[b.ha]); b.ell.set(s * .5, -.8, -.3); const auf = (x, y, zz, k, raum = null) => { t1.set(x, y, zz); if (raum) t1.applyQuaternion(raum); t1.add(P[b.oa]); if (w <= 0) z.copy(t1); else z.lerp(t1, k); w = max(w, k); };
      if (ziel > .01) { const r = an === 'rueckstoss' ? bog(a, .07, .16) : 0; if (i === 1) auf(.13, .055 + r * .11, L * .90 - r * .07, ziel); else auf(-.21, .03 + r * .10, L * .80 - r * .06, ziel); b.ell.set(s * .45, -1, -.15); b.hd.set(i ? .03 : -.35, r * .35, 1); b.hu.set(i ? 0 : .25, 1, 0); wh = ziel; }
      if (an === 'griff') { const k = bog(a, .26, .84); auf(-s * .07, .02 + sin(t * 17 + s) * .02 * k, L * .93, k, brust); b.ell.set(s, -.5, 0); b.hd.set(-s * .2, .15, 1); b.hu.set(-s * .7, .7, 0); wh = k; }
      if (an === 'schlag' && i === 1) { const q = lies(HIEB, a, HIEB_A); auf(q[1], q[2], q[3], q[0]); b.ell.set(-.9, -.55, -.35); b.hu.set(q[4], q[5], q[6]); b.hd.set(-.15, -q[6], q[5] + .2); wh = q[0]; }
      if (an === 'stoss' && i === 1) { const k = bog(a, .3, .6); auf(.12, -.02, L * .97, k); b.ell.set(-1, -.3, 0); }
      if (an === 'schrei') { const k = bog(a, .2, .75); auf(s * .28, -.12 + sin(t * 31) * .01, L * .45, k); b.ell.set(s, -.2, -.6); }
      if (an === 'greifen' && i === 1) { const k = bog(a, .38, .6), y = this.akt?.y ?? 1.0; auf(.10, kl(y - P[b.oa].y, -.75, .35), L * .82, k); b.ell.set(-.6, -1, -.2); b.hd.set(0, -.15, 1); b.hu.set(.2, 1, 0); wh = k * .7; }
      if (an === 'spritze') { const k = bog(a, .22, .78); if (i) auf(.27, -.27, .24, k); else auf(-.05, -.29, .27, k); }
      if (an === 'gehalten') { auf(-s * .05, -.10 + sin(t * 11 + s) * .05, .36, .85); b.ell.set(s, -.6, 0); }
      if (H.armheb) { auf(s * .30, .16 + sin(t * 1.1 + s) * .03, L * .50, .9); b.ell.set(s, -.3, -.4); }
      if (w > .003) { z.sub(P[b.ha]).multiplyScalar(ziel > .01 || w < 1 ? w : 1).add(P[b.ha]); const el = P[b.ua], sh = P[b.oa], ha = P[b.ha], w0 = V().subVectors(el, sh).normalize(), w1 = V().subVectors(ha, el).normalize(), pol = V().subVectors(el, t1.addVectors(sh, ha).multiplyScalar(.5)).normalize().multiplyScalar(1 - w * .96).addScaledVector(b.ell.normalize(), w), zz = z.clone(), e2 = V(); knick(sh, zz, b.l1, b.l2, pol, e2); G[b.oa].premultiply(qa.setFromUnitVectors(w0, t1.subVectors(e2, sh).normalize())); G[b.ua].premultiply(qa.setFromUnitVectors(w1, t1.subVectors(zz, e2).normalize())); qb.copy(qa); G[b.ha].premultiply(qa); el.copy(e2); ha.copy(zz); }
      if (wh > .003) { rahmen(qa, b.d0, b.u0, V().copy(b.hd), V().copy(b.hu)); G[b.ha].slerp(qa, wh); }
      // Verdrehung des Unterarms zur Haelfte auf den Drehknochen, sonst schnuert sich der Aermel ein
      { const ax = t1.copy(this.ab[b.ha]).normalize(); qa.copy(G[b.ua]).invert().multiply(G[b.ha]); const p = qa.x * ax.x + qa.y * ax.y + qa.z * ax.z; qb.set(ax.x * p, ax.y * p, ax.z * p, qa.w); if (qb.lengthSq() < 1e-6) qb.identity(); qb.normalize(); if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); qa.identity().slerp(qb, .55); G[b.dr].multiplyQuaternions(G[b.ua], qa); P[b.dr].copy(this.ab[b.dr]).applyQuaternion(G[b.ua]).add(P[b.ua]); }
      // Finger: locker, greifend oder gespreizt
      const zu = b.griff += ((an === 'griff' ? (a < .35 ? -.1 : .75) : H['griff' + (i ? 'R' : 'L')] ?? .28) - b.griff) * (1 - exp(-dt * 14)), kr = this.stil.klaue || 0; qa.setFromAxisAngle(b.kr, zu * 1.25 + kr); G[b.f1].copy(G[b.ha]).multiply(qa); qa.setFromAxisAngle(b.kr, zu * 2.7 + kr * 1.6); G[b.f2].copy(G[b.ha]).multiply(qa); qa.setFromAxisAngle(b.d0, -b.s * zu * .5); qb.setFromAxisAngle(b.kr, zu * .5); G[b.da].copy(G[b.ha]).multiply(qa).multiply(qb);
    } void vorn;
  }
  hand(i, out) { return this.kn[this.arm[i].ha].getWorldPosition(out); }
  /** Gegenstand in die Faust geben: haengt am Handknochen. stab: Schaft (z) quer durch die Faust, sonst Lauf (z) in Fingerrichtung */
  nimm(i, g, art = 'stab') { const b = this.arm[i]; g.position.copy(b.d0).multiplyScalar(art === 'stab' ? .082 : .075).addScaledVector(b.n0, art === 'stab' ? .034 : .030).addScaledVector(b.u0, art === 'stab' ? 0 : .012); if (art === 'stab') rahmen(g.quaternion, VORN, OBEN, b.u0, b.d0); else rahmen(g.quaternion, VORN, OBEN, b.d0, b.u0); this.kn[b.ha].add(g); return g; }
  /** Gegenstand an einen Knochen haengen; p in Koordinaten der Ruhehaltung */
  trag(name, g, p, r = 0) { const i = this.i[name]; g.position.set(...p).sub(this.ruhe[i]); g.rotation.set(0, r, 0); this.kn[i].add(g); return g; }
  weg() { this.gruppe.removeFromParent(); this.skelett.dispose(); this.mat.dispose(); this.matH?.dispose(); }
}
