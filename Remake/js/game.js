'use strict';
// Spielablauf: Raum, Spielerin, Kampf, Kamera, Licht.

let VW = 400, VH = 260;
const KERNE = {
  puls: { name: 'Puls', info: 'Ein Stoß, geradeaus.', cost: 28, col: ['#ffffff', '#8fe8f2', '#3fa6c9'] },
  dreischlag: { name: 'Dreischlag', info: 'Drei Stöße zugleich, als Fächer.', cost: 30, col: ['#ffffff', '#b4e07a', '#2f8a5c'] },
  wucht: { name: 'Wucht', info: 'Eine träge Druckwelle. Geht durch alles.', cost: 42, col: ['#ffffff', '#ffd070', '#cc8c3c'] },
  splitter: { name: 'Splitter', info: 'Ein schneller Riss, der durchschlägt.', cost: 22, col: ['#ffffff', '#f078cc', '#a04cb0'] },
};
const WAFFEN = {
  klinge: { id: 'klinge', name: 'Kristallklinge', info: 'Ausgewogen. Ein weiter, gebogener Hieb.', dmg: 5, reach: 42, hh: 19, cd: .34, dur: .20, sweep: 1.5, thick: 15, pal: ['#ffffff', '#a8f4fa', '#3fa6c9'] },
  nadel: { id: 'nadel', name: 'Nadel', info: 'Schmal, weit und schnell. Trifft nur, wohin du zielst.', dmg: 4, reach: 56, hh: 9, cd: .25, dur: .15, sweep: 1, thick: 8, thrust: 1, pal: ['#ffffff', '#ffe08a', '#cc8c3c'] },
  sichel: { id: 'sichel', name: 'Sichel', info: 'Schwer und langsam. Räumt alles um dich ab.', dmg: 9, reach: 50, hh: 29, cd: .56, dur: .27, sweep: 2.0, thick: 20, pal: ['#ffffff', '#e0b4ff', '#7450b8'] },
};
const SIEGEL = {
  nachhall: { name: 'Nachhall', k: 1, info: 'Kernstöße treffen um die Hälfte härter.' },
  dauerton: { name: 'Dauerton', k: 2, info: 'Jeder Treffer bringt mehr Resonanz.' },
  bruchstein: { name: 'Bruchstein', k: 2, info: 'Deine Klinge schlägt ein Drittel härter.' },
  federstaub: { name: 'Federstaub', k: 1, info: 'Du springst höher.' },
  windschliff: { name: 'Windschliff', k: 2, info: 'Du läufst schneller, der Herzschlag kehrt früher zurück.' },
  hohlklang: { name: 'Hohlklang', k: 2, info: 'Zwei Flammen mehr in der Hülle.' },
  ebbe: { name: 'Ebbe', k: 1, info: 'Du heilst fast doppelt so schnell.' },
  dornenkleid: { name: 'Dornenkleid', k: 1, info: 'Wer dich trifft, wird selbst getroffen.' },
  magnet: { name: 'Lockruf', k: 1, info: 'Scherben fliegen dir zu.' },
};
const ABIL = {
  dash: { name: 'HERZSCHLAG', info: 'Ein Stoß nach vorn, auch in der Luft.', lore: 'Etwas Großes schlief hier. Du leihst dir seinen Takt.' },
  slam: { name: 'BASSTON', info: 'In der Luft nach unten halten und Herzschlag drücken. Bricht rissigen Boden.', lore: 'Manche Akkorde lösen sich nicht auf. Man muss sie schlagen.' },
  wall: { name: 'KLANGSCHRITT', info: 'Gegen Wände drücken, um daran zu haften. Von dort abspringen.', lore: 'Der Stein hat zugehört. Jetzt trägt er dich.' },
  double: { name: 'FLÜGELSCHLAG', info: 'In der Luft noch einmal springen.', lore: 'Der Vogel ist fort. Sein Schlag hängt noch in der Luft.' },
};
const SEALS = ['Zeichen des Leibes', 'Zeichen der Stimme', 'Zeichen der Hülle', 'Zeichen der Flamme'];

const newSave = () => ({ v: 1, room: 'H1', x: 7.5, y: 14, abil: {}, kerne: ['puls'], kern: 'puls', waffen: ['klinge'], waffe: 'klinge', siegel: [], an: [], kerben: 3, glut: 0, geld: 0, got: {}, brk: {}, boss: {}, seen: {}, lore: {}, seals: [], t: 0, tode: 0, ende: 0, kauf: {} });
const G = { mode: 'titel', t: 0, save: newSave(), ents: [], shots: [], coins: [], hit: 0, shake: 0, cam: { x: 0, y: 0 }, fade: 0, say: null, banner: null, room: null, P: null, boss: null, flash: 0, inten: 0 };
const P0 = () => Object.assign(newBody(0, 0), { hp: 5, res: 0, inv: 0, atk: null, acd: 0, abuf: 0, alt: false, run: 0, cloth: new Cloth(), heal: 0, kt: 0, rest: false, dead: 0, land: 0, ctl: 0, safe: [0, 0], blink: 3, hurt: 0, buf: new Buf(CW, CH), cv: mkCanvas(CW, CH), trail: [] });
const has = s => G.save.an.includes(s);
const maxHp = () => 5 + G.save.glut + (has('hohlklang') ? 2 : 0);
const sfx = (n, v) => typeof AU !== 'undefined' && AU.sfx(n, v);

// ------------------------------------------------------------------ Raum
const _back = {}, _terr = {};
const backOf = reg => { if (!_back[reg]) { const B = BACK[reg](); _back[reg] = { sky: B.sky.canvas(), rays: B.rays, layers: B.layers.map(l => ({ ...l, cv: l.b.canvas(), b: null, fill: l.fill && css(l.fill) })) }; } return _back[reg]; };
function terrOf(r) {
  if (_terr[r.id]) return _terr[r.id];
  const R = REG[r.reg], o = { cv: renderTerrain(r, R).canvas(), brk: [], deco: [] };
  for (const k of r.brk) { // Bruchstellen als eigenes Stueck mit Rissen
    const f = { w: k.w, h: k.h, seed: r.seed + 3, at: (x, y) => 1, solid: (x, y) => y >= 0 || k.v === 4 };
    const b = renderTerrain(f, R); b.map((c, x, y) => mixc(c === R.deep ? pick(R.ramp, .28 + noise(x * .4, y * .4, 3) * .2, x, y) : c, R.ramp[4], .25)); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const q = voro(x, y, k.v === 4 ? 13 : 10, r.seed)[0]; if (q < 1.1) b.set(x, y, k.v === 3 ? R.acc[1] : R.ramp[1]); else if (k.v === 4 && (x === 0 || x === b.w - 1)) b.set(x, y, R.ramp[5]); } o.brk.push(b.canvas());
  }
  const rn = new Rng(r.seed * 977), D = DECO[r.reg], busy = r.ents.map(e => [e.x, e.y]); let last = -9;
  for (let y = 3; y < r.h; y++) for (let x = 2; x < r.w - 2; x++) {
    if (!r.solid(x, y) || r.at(x, y - 1) || r.at(x, y - 2) || r.at(x, y - 3) || !r.solid(x - 1, y) || !r.solid(x + 1, y) || r.at(x - 1, y - 1) || r.at(x + 1, y - 1)) continue;
    if (x - last < 6 && last <= x || rn.f() > .22 || busy.some(b => Math.abs(b[0] - x) < 3 && b[1] === y)) continue;
    let n = rn.f() * D.reduce((a, d) => a + d[1], 0), ty; for (const d of D) { n -= d[1]; if (n <= 0) { ty = d[0]; break; } } const tall = PROPS[ty].h / 16; let ok = true; for (let k = 1; k < tall; k++) if (r.solid(x, y - k)) ok = false; if (!ok) continue;
    o.deco.push({ type: ty, x: x * T + 8, y: y * T + 1, v: rn.i(0, 3) }); last = x;
  }
  if (r.reg === 'kathedrale') for (let y = 2; y < r.h - 8; y++) for (let x = 3; x < r.w - 3; x += 1) if (r.solid(x, y - 1) && !r.at(x, y) && r.solid(x + 1, y - 1) && [1, 2, 3, 4, 5, 6, 7].every(k => !r.at(x, y + k)) && rn.f() > .93) o.deco.push({ type: 'banner', x: x * T + 8, y: y * T, v: 0, top: 1 });
  if (r.id === 'K6') for (const x of [8, 22, 27, 41, 50]) o.deco.unshift({ type: 'regal', x: x * T, y: 14 * T, v: x });
  if (r.id === 'E5') o.deco.unshift({ type: 'baum', x: 12 * T, y: 14 * T + 2, v: 1 });
  return _terr[r.id] = o;
}
const tileSolid = (tx, ty) => {
  const r = G.room; let q = r, x = tx, y = ty;
  if (tx < 0 || ty < 0 || tx >= r.w || ty >= r.h) { q = roomAt(tx + r.cx * 32, ty + r.cy * 18); if (!q) return ty >= 0 || tx < 0 || tx >= r.w; x = tx + (r.cx - q.cx) * 32; y = ty + (r.cy - q.cy) * 18; if (q.at(x, y) === 1) return true; }
  const t = q.at(x, y); if (t === 1) return true;
  if (t >= 3) { for (const b of q.brk) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return !G.save.brk[b.id]; }
  if (q === r) for (const g of r.gates) if (x === g.x && y >= g.y && y < g.y + g.h && gateShut(g)) return true;
  return false;
};
const gateShut = g => g.hard ? !G.save.boss[G.room.ents.find(e => e.type === 'boss').b] : G.boss && G.boss.on;
const thornAt = (x, y) => G.room.at(Math.floor(x / T), Math.floor(y / T)) === 2;

function enterRoom(r, x, y) {
  const first = !G.room || G.room.reg !== r.reg; G.room = r; G.P.x = x; G.P.y = y; G.ents = []; G.shots = []; G.coins = []; FX.p = []; FX.rings = []; G.boss = null; G.save.seen[r.id] = 1; G.P.trail = [];
  for (const e of r.ents) spawn(e);
  terrOf(r); backOf(r.reg); G.fade = 1; camSnap();
  if (first) { G.banner = { s: REG[r.reg].name, t: 0, big: 1 }; } else if (r.name) G.banner = { s: r.name, t: 0 };
  if (typeof AU !== 'undefined') AU.region(r.reg);
  clearTimeout(G.pre); G.pre = setTimeout(() => preload(r), 500);
}
function preload(r) { const n = RLIST.filter(q => !_terr[q.id] && q.cx <= r.cx + r.cw && q.cx + q.cw >= r.cx && q.cy <= r.cy + r.ch && q.cy + q.ch >= r.cy)[0]; if (n) { terrOf(n); backOf(n.reg); G.pre = setTimeout(() => preload(r), 120); } }
function spawn(e) {
  const S = G.save, x = e.x * T + 8, y = e.y * T, got = S.got[e.key];
  const thing = (o) => G.ents.push(Object.assign({ kind: 'thing', def: e, x, y, t: Math.random() * 6 }, o));
  switch (e.type) {
    case 'start': break;
    case 'rest': thing({ thing: 'rest', act: 'Rasten' }); break;
    case 'sign': thing({ thing: 'sign' }); break;
    case 'lore': thing({ thing: 'lore', act: 'Lesen' }); break;
    case 'npc': thing({ thing: e.who, act: e.who === 'schnecke' ? 'Handeln' : 'Sprechen' }); break;
    case 'echo': if (!got) thing({ thing: 'echo', act: 'Zuhören' }); break;
    case 'kern': case 'klinge': case 'siegel': case 'seal': case 'glut': case 'coins': if (!got) thing({ thing: 'item', item: e.type, act: e.type === 'coins' ? null : 'Nehmen' }); break;
    case 'boss': if (!S.boss[e.b]) G.ents.push(mkBoss(e)); else if (e.drop && !S.abil[e.drop[1]]) dropAbil(e.drop); break;
    default: if (!G.dead[e.key]) G.ents.push(mkEnemy(e));
  }
}
const dropAbil = d => G.ents.push({ kind: 'thing', thing: 'abil', abil: d[1], x: d[2] * T + 8, y: d[3] * T, t: 0, act: 'Berühren', def: {} });
G.dead = {};

// ------------------------------------------------------------------ Schaden
const over = (ax, ay, aw, ah, bx, by, bw, bh) => Math.abs(ax - bx) < (aw + bw) / 2 && ay - ah < by && by - bh < ay;
function hurtPlayer(d, sx, thorn) {
  const P = G.P; if (P.dead || P.inv > 0 && !thorn || P.slam && !thorn || G.mode !== 'spiel') return false;
  P.held = false; P.hp -= d; P.inv = 1.35; P.hurt = .3; P.heal = 0; G.hit = .11; G.shake = 7; G.flash = .12; P.slam = false; P.dashT = 0; sfx('aua');
  FX.burst(P.x, P.y - 14, 22, { c: ['#ffffff', '#ffc46b', '#f2604c', '#8c1a33'], v: 150 }); FX.ring(P.x, P.y - 14, 34, '#ffc46b', .3);
  if (has('dornenkleid')) for (const e of G.ents) if (e.hp > 0 && Math.hypot(e.x - P.x, e.y - P.y) < 60) hurtEnemy(e, 8, Math.sign(e.x - P.x));
  if (P.hp <= 0) { P.dead = .01; P.atk = null; sfx('tod'); G.save.tode++; return true; }
  if (thorn) { P.back = .28; } else { P.vx = (Math.sign(P.x - sx) || 1) * 190; P.vy = -190; P.lock = .2; P.ground = false; } return true;
}
function hurtEnemy(e, d, dir, o = {}) {
  if (e.hp <= 0 || e.ghost) return false; if (e.guard && e.guard(dir, o)) { sfx('pling'); FX.burst(e.x - dir * 8, e.y - e.h / 2, 7, { c: ['#fff6d0', '#f6cc6a'], a: dir > 0 ? Math.PI : 0, sp: 1.4, v: 160 }); return 'block'; }
  e.hp -= d; e.fl = .1; G.hit = Math.max(G.hit, e.boss ? .035 : .05); G.shake = Math.max(G.shake, 2.2); sfx('treffer');
  const P = G.P; if (!o.shot) { P.res = Math.min(100, P.res + (has('dauerton') ? 17 : 11)); }
  FX.burst(e.x, e.y - e.h / 2, 8, { a: dir ? (dir > 0 ? 0 : Math.PI) : -Math.PI / 2, sp: 1.6, v: 190, c: WAFFEN[G.save.waffe].pal }); FX.add({ x: e.x, y: e.y - e.h / 2, l: .09, s: 7, c: ['#ffffff'] });
  if (!e.boss && !e.heavy) { e.vx = dir * 150; e.kb = .14; if (o.up) e.vy = -120; }
  if (e.hp <= 0) killEnemy(e); return true;
}
function killEnemy(e) {
  if (e.boss) { e.die(); return; }
  e.gone = true; if (e.key) G.dead[e.key] = 1; sfx('zerfall'); G.hit = .07; G.shake = 4; const c = e.cfg.c; FX.burst(e.x, e.y - e.h / 2, 26, { c, v: 170, l: .7, g: 320 }); FX.ring(e.x, e.y - e.h / 2, 30, c[1], .3); coins(e.x, e.y - e.h / 2, e.cfg.gold);
}
function coins(x, y, n) { while (n > 0) { const v = n >= 5 ? 5 : 1; n -= v; G.coins.push({ x, y, vx: (Math.random() - .5) * 170, vy: -90 - Math.random() * 150, v, t: 0 }); } }
// Treffer einer Flaeche gegen alles, was lebt
function strike(x, y, w, h, d, dir, o = {}) {
  let n = 0; for (const e of G.ents) { if (!(e.hp > 0) || e.ghost || o.seen && o.seen.has(e)) continue; const B = e.boxes ? e.boxes() : [[e.x, e.y, e.w, e.h]]; if (B.some(b => over(x, y, w, h, ...b))) { o.seen && o.seen.add(e); const r = hurtEnemy(e, d, dir, o); if (r) n++; } }
  if (!o.shot) for (const s of G.shots) if (s.foe && s.soft && Math.abs(s.x - x) < w / 2 + 5 && s.y > y - h - 5 && s.y < y + 5) { s.gone = 1; n++; FX.burst(s.x, s.y, 8, { c: s.col, v: 110 }); sfx('pling'); }
  for (let j = Math.floor((y - h) / T); j <= Math.floor(y / T); j++) for (let i = Math.floor((x - w / 2) / T); i <= Math.floor((x + w / 2) / T); i++) if (G.room.at(i, j) === 4) breakAt(i, j, o);
  return n;
}
function breakAt(tx, ty, o) {
  for (const b of G.room.brk) if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h && !G.save.brk[b.id]) {
    if (b.v === 4) { if (o.seen) { if (o.seen.has(b)) return; o.seen.add(b); } b.n = (b.n || 0) + 1; G.shake = 4; sfx('stein'); FX.burst(tx * T + 8, ty * T + 8, 10, { c: REG[G.room.reg].ramp.slice(3, 7).map(css) }); if (b.n < 3) return; }
    G.save.brk[b.id] = 1; G.shake = 9; sfx('bruch'); for (let k = 0; k < b.w * b.h * 4; k++) FX.add({ x: (b.x + Math.random() * b.w) * T, y: (b.y + Math.random() * b.h) * T, vx: (Math.random() - .5) * 160, vy: -Math.random() * 170, g: 600, l: 1, s: 3, c: REG[G.room.reg].ramp.slice(3, 7).reverse().map(css) }); return true;
  }
}
function shoot(o) { G.shots.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 4, t: 0, l: 3, d: 1, foe: true, soft: true, col: ['#ffffff', '#ffcf66', '#cc8c3c'] }, o)); }

// ------------------------------------------------------------------ Spielerin
function stepPlayer(I) {
  const P = G.P, S = G.save, W = WAFFEN[S.waffe];
  for (const k of ['inv', 'acd', 'abuf', 'land', 'hurt']) P[k] = Math.max(0, P[k] - DT);
  if (P.dead) { P.dead += DT; if (P.dead < .7 && Math.random() > .3) FX.add({ x: P.x + (Math.random() - .5) * 14, y: P.y - Math.random() * 24, vy: -60, g: -40, l: .8, s: 2, c: ['#fff6d0', '#ffc46b', '#f2604c'] }); if (P.dead > 1.5) respawn(); return; }
  if (P.back > 0) { P.back -= DT; G.fade = Math.max(G.fade, 1 - P.back / .28); if (P.back <= 0) { P.x = P.safe[0]; P.y = P.safe[1]; P.vx = P.vy = 0; P.inv = 1; G.fade = 1; camSnap(); } return; }
  if (P.rest) { if (I.any) { P.rest = false; } return; }
  const A = S.abil, St = { run: has('windschliff') ? 1.12 : 1, jump: has('federstaub') ? 1.09 : 1, cd: has('windschliff') ? .6 : 1 };
  const healing = P.heal > 0; const J = healing ? { x: 0, y: 0 } : { x: I.x, y: I.y, jump: I.jump, jumpH: I.jumpH, dash: I.dash }; if (P.atk && P.ground && P.atk.t < .12) J.x *= .55;
  const ev = physStep(P, J, tileSolid, A, St);
  for (const c of ev) {
    if (c === 'j') { sfx('sprung'); dust(P.x, P.y, 5); } else if (c === 'D') { sfx('fluegel'); FX.ring(P.x, P.y - 4, 22, '#c8fff4', .3); FX.burst(P.x, P.y - 6, 12, { a: Math.PI / 2, sp: 2.2, v: 120, g: 0, c: ['#ffffff', '#c8fff4', '#8fe8f2'] }); } else if (c === 'w') { sfx('sprung'); dust(P.x + P.wallDir * 5, P.y - 10, 7); }
    else if (c === 'd') { sfx('dash'); P.inv = Math.max(P.inv, .16); FX.ring(P.x, P.y - 12, 20, '#f2604c', .22); dust(P.x, P.y, 6); } else if (c === 's') { sfx('dash'); FX.ring(P.x, P.y - 12, 26, '#ffd070', .25); }
    else if (c === 'l') { P.land = .1; dust(P.x, P.y, 6); sfx('land'); }
    else if (c === 'S') { G.shake = 11; G.hit = .06; P.land = .16; P.inv = .3; sfx('bass'); FX.ring(P.x, P.y - 2, 64, '#ffd070', .4, 3); FX.ring(P.x, P.y - 2, 40, '#ffffff', .3, 2); dust(P.x, P.y, 22, 170); strike(P.x, P.y + 4, 96, 30, 12, 0, { seen: new Set(), shot: 1, up: 1 }); for (let i = -1; i <= 1; i++) if (G.room.at(Math.floor(P.x / T) + i, Math.floor((P.y + 2) / T)) === 3) { breakAt(Math.floor(P.x / T) + i, Math.floor((P.y + 2) / T), {}); P.vy = 60; P.ground = false; break; } }
  }
  if (P.slam) P.inv = Math.max(P.inv, .1);
  if (P.dashT > 0 || P.slam) P.trail.push({ x: P.x, y: P.y, t: 0, d: P.dir, cv: null }); for (const q of P.trail) q.t += DT; P.trail = P.trail.filter(q => q.t < .22);
  if (P.ground && Math.abs(P.vx) > 20) { const o = P.run; P.run = (P.run + Math.abs(P.vx) * DT / 46) % 1; if (Math.floor(o * 2) !== Math.floor(P.run * 2)) { sfx('schritt'); if (Math.random() > .5) dust(P.x - P.dir * 4, P.y, 1); } }
  if (P.wall && Math.random() > .6) FX.add({ x: P.x + P.wall * 5, y: P.y - 18, vy: -20, l: .3, c: ['#c8b8c8'] });
  // Hieb: die Richtung gilt ab dem ersten Bild und aendert sich danach nicht mehr
  if (I.atk) P.abuf = .13;
  if (P.abuf > 0 && P.acd <= 0 && P.dashT <= 0 && !P.slam && !healing) { P.abuf = 0; P.acd = W.cd; P.alt = !P.alt; const dir = I.y < -.5 ? 'u' : I.y > .5 && !P.ground ? 'd' : 's'; if (P.wall) P.dir = -P.wall; P.atk = { dir, t: 0, seen: new Set(), alt: P.alt, hit: 0 }; sfx(S.waffe === 'sichel' ? 'hiebs' : 'hieb'); }
  if (P.atk) {
    const a = P.atk; a.t += DT; const k = a.t / W.dur;
    if (a.t > .02 && k < .75) {
      const R = W.reach, hh = W.hh, box = a.dir === 's' ? [P.x + P.dir * (R / 2 + 2), P.y - 12 + hh, R + 4, hh * 2] : a.dir === 'u' ? [P.x, P.y - 14, hh * 2.1, R + 2] : [P.x, P.y + R - 8, hh * 2.1, R + 4];
      const d = Math.round(W.dmg * (has('bruchstein') ? 1.34 : 1)); const n = strike(...box, d, a.dir === 's' ? P.dir : 0, { seen: a.seen });
      if (a.dir === 'd' && !a.pogo && (n || thornAt(P.x, P.y + 10) || thornAt(P.x - 8, P.y + 18) || thornAt(P.x + 8, P.y + 18))) { a.pogo = 1; P.vy = -305; P.held = false; P.air = 1; P.dashed = false; P.ground = false; if (!n) { sfx('pling'); FX.burst(P.x, P.y + 14, 8, { a: -Math.PI / 2, sp: 2 }); } }
      if (a.dir === 's' && n && !a.hit) { a.hit = 1; if (!P.ground || 1) P.vx -= P.dir * 90; }
    }
    if (k >= 1) P.atk = null;
  }
  // Kern: antippen = Stoss, halten = heilen
  if (I.kernH && !P.slam) { P.kt += DT; if (P.kt > .22 && P.ground && P.hp < maxHp() && P.res >= 33 && Math.abs(P.vx) < 60) { P.heal += DT / (has('ebbe') ? .5 : .9); if (Math.random() > .4) { const a = Math.random() * TAU; FX.add({ x: P.x + Math.cos(a) * 24, y: P.y - 12 + Math.sin(a) * 24, vx: -Math.cos(a) * 70, vy: -Math.sin(a) * 70, l: .32, dr: 1, c: ['#8fe8f2', '#ffffff'] }); } if (P.heal >= 1) { P.heal = .01; P.res -= 33; P.hp++; sfx('heil'); G.flash = .05; FX.ring(P.x, P.y - 12, 40, '#ffc46b', .4); FX.burst(P.x, P.y - 12, 18, { c: ['#fff6d0', '#ffc46b'], g: -60, v: 80 }); } } else P.heal = 0; }
  else { if (I.kernR && P.kt < .24) fireKern(); P.kt = 0; P.heal = 0; }
  // Dornen und sicherer Stand
  if (thornAt(P.x, P.y - 3) || thornAt(P.x - 3, P.y - 8) || thornAt(P.x + 3, P.y - 8) || thornAt(P.x, P.y - 20)) hurtPlayer(1, P.x, true);
  if (P.ground && !P.dead) { const tx = Math.floor(P.x / T), ty = Math.floor((P.y + 2) / T); let ok = G.room.at(tx, ty) === 1 && G.room.at(tx - 1, ty) === 1 && G.room.at(tx + 1, ty) === 1; for (let i = -2; i <= 2; i++) if (G.room.at(tx + i, ty - 1) === 2 || G.room.at(tx + i, ty) === 2) ok = false; if (ok) P.safe = [P.x, P.y]; }
  P.blink -= DT; if (P.blink < -.12) P.blink = 2 + Math.random() * 3;
  // Raumwechsel
  const r = G.room, cx = P.x, cy = P.y - 12;
  if (cx < 0 || cx >= r.w * T || cy < 0 || cy >= r.h * T) { const gx = Math.floor(cx / T) + r.cx * 32, gy = Math.floor(cy / T) + r.cy * 18, n = roomAt(gx, gy); if (n && !(G.boss && G.boss.on)) { const up = cy < 0; enterRoom(n, P.x + (r.cx - n.cx) * 512, P.y + (r.cy - n.cy) * 288); if (up && P.vy > -345) P.vy = -345; P.safe = [P.x, P.y]; } else { P.x = clamp(P.x, 2, r.w * T - 2); } }
}
const dust = (x, y, n, v = 60) => { for (let i = 0; i < n; i++) FX.add({ x: x + (Math.random() - .5) * 8, y: y - 1, vx: (Math.random() - .5) * v * 2, vy: -Math.random() * v * .6, g: 60, l: .35, s: Math.random() > .5 ? 2 : 1, c: G.room.reg === 'hain' ? ['#c3d69a', '#84b184', '#2c6660'] : ['#e8e0e0', '#a89cb0', '#5a5068'], dr: .9 }); };
function fireKern() {
  const P = G.P, K = KERNE[G.save.kern]; if (P.res < K.cost) { sfx('leer'); return; } P.res -= K.cost; const m = has('nachhall') ? 1.5 : 1, x = P.x + P.dir * 12, y = P.y - 12, b = { foe: false, x, y, col: K.col, kern: G.save.kern, seen: new Set() }; G.shake = 3; sfx('kern_' + G.save.kern); P.vx -= P.dir * 60; FX.ring(x, y, 18, K.col[1], .2);
  if (G.save.kern === 'puls') shoot({ ...b, vx: P.dir * 290, d: 12 * m, r: 7, l: .9 }); else if (G.save.kern === 'dreischlag') for (const a of [-.24, 0, .24]) shoot({ ...b, vx: P.dir * Math.cos(a) * 250, vy: Math.sin(a) * 250, d: 7 * m, r: 5, l: .7, seen: new Set() }); else if (G.save.kern === 'wucht') shoot({ ...b, vx: P.dir * 130, d: 16 * m, r: 15, l: 1.5, pierce: 1, ghost: 1 }); else shoot({ ...b, vx: P.dir * 460, d: 10 * m, r: 5, l: .8, pierce: 1 });
}
function respawn() { const S = G.save; G.dead = {}; G.boss = null; const r = ROOMS[S.room]; G.P = Object.assign(P0(), { hp: 99 }); G.P.hp = maxHp(); enterRoom(r, S.x * T, S.y * T); G.P.rest = !!S.sat; store(); }
function store() { try { localStorage.setItem('resonanz-remake', JSON.stringify(G.save)); } catch (e) { } }
function load() { try { const s = JSON.parse(localStorage.getItem('resonanz-remake')); return s && s.v === 1 ? Object.assign(newSave(), s) : null; } catch (e) { return null; } }

// ------------------------------------------------------------------ Geschosse, Scherben
function stepShots() {
  const P = G.P;
  for (const s of G.shots) {
    s.t += DT; s.vy += s.g * DT; if (s.step) s.step(s); s.x += s.vx * DT; s.y += s.vy * DT; if (s.t > s.l) s.gone = 1;
    if (!s.ghost && tileSolid(Math.floor(s.x / T), Math.floor(s.y / T))) { s.gone = 1; FX.burst(s.x, s.y, 8, { c: s.col, v: 90 }); if (!s.foe) breakAt(Math.floor(s.x / T), Math.floor(s.y / T), { seen: new Set() }); continue; }
    if (s.foe) { if (s.t > (s.arm || 0) && Math.abs(s.x - P.x) < s.r + 4 && Math.abs(s.y - (P.y - 12)) < s.r + 9) { if (hurtPlayer(s.d, s.x) && !s.keep) s.gone = 1; } }
    else { for (const e of G.ents) if (e.hp > 0 && !e.ghost && !s.seen.has(e)) { const B = e.boxes ? e.boxes() : [[e.x, e.y, e.w, e.h]]; if (B.some(b => over(s.x, s.y + s.r, s.r * 2, s.r * 2, ...b))) { s.seen.add(e); hurtEnemy(e, Math.round(s.d), Math.sign(s.vx), { shot: 1 }); if (!s.pierce) { s.gone = 1; break; } } } if (Math.random() > .4) FX.add({ x: s.x, y: s.y + (Math.random() - .5) * s.r, l: .25, c: s.col.slice(1) }); }
  }
  G.shots = G.shots.filter(s => !s.gone);
  for (const c of G.coins) { c.t += DT; const d = Math.hypot(P.x - c.x, P.y - 12 - c.y); if (c.t > .35 && (d < 26 || has('magnet') && d < 130)) { c.x += (P.x - c.x) / d * 240 * DT; c.y += (P.y - 12 - c.y) / d * 240 * DT; } else { c.vy = Math.min(300, c.vy + 700 * DT); const nx = c.x + c.vx * DT, ny = c.y + c.vy * DT; if (tileSolid(Math.floor(nx / T), Math.floor(c.y / T))) c.vx *= -.5; else c.x = nx; if (tileSolid(Math.floor(c.x / T), Math.floor((ny + 2) / T))) { c.vy *= -.4; c.vx *= .75; } else c.y = ny; } if (c.t > .3 && d < 11) { c.gone = 1; G.save.geld += c.v; G.geldT = 2; sfx('scherbe'); } if (thornAt(c.x, c.y)) c.vy = -120; }
  G.coins = G.coins.filter(c => !c.gone);
}
// ------------------------------------------------------------------ Dinge
function stepThings(I) {
  const P = G.P; G.near = null;
  for (const e of G.ents) { if (e.kind !== 'thing') continue; e.t += DT; const d = Math.abs(e.x - P.x), dy = Math.abs(e.y - P.y); e.close = d < 40 && dy < 40; if (e.thing === 'item' && e.item === 'coins' && d < 14 && dy < 20) { e.gone = 1; G.save.got[e.def.key] = 1; coins(e.x, e.y - 10, e.def.n); sfx('zerfall'); } if (e.act && d < 20 && dy < 28 && P.ground && !(G.boss && G.boss.on)) G.near = e; }
  if (G.near && I.act && !P.atk) useThing(G.near);
}
function useThing(e) {
  const S = G.save, P = G.P, K = e.def.key; P.vx = 0;
  if (e.thing === 'rest') { P.x = e.x - 13; P.dir = 1; P.hp = maxHp(); P.rest = true; G.dead = {}; Object.assign(S, { room: G.room.id, x: e.x / T - .8, y: e.y / T, sat: 1 }); store(); sfx('rast'); FX.ring(e.x, e.y - 30, 90, '#8fe8f2', .8, 2); FX.ring(e.x, e.y - 30, 50, '#ffffff', .6, 1); G.toast = { s: 'Gespeichert', t: 0 }; for (const q of G.room.ents) if (EN[q.type] && !G.ents.some(z => z.key === q.key)) G.ents.push(mkEnemy(q)); return; }
  if (e.thing === 'lore') { S.lore[e.def.t] = 1; return say([LORE[e.def.t]], { title: null }); }
  if (e.thing === 'echo') return say(LORE[e.def.say], { who: 'echo', name: 'Echo', end() { S.got[K] = 1; e.gone = 1; FX.burst(e.x, e.y - 16, 30, { c: ['#ffffff', '#8fe8f2'], g: -80, v: 60, l: 1 }); sfx('heil'); } });
  if (e.thing === 'larve') return say(larveSays(), { who: 'larve', name: 'Die alte Larve' });
  if (e.thing === 'schnecke') return say(S.kauf.hallo ? ['Da bist du wieder. Das Haus ist offen.'] : LORE.schnecke, { who: 'schnecke', name: 'Mirr, die das Haus trägt', end() { S.kauf.hallo = 1; openShop(); } });
  if (e.thing === 'abil') { S.abil[e.abil] = 1; e.gone = 1; const a = ABIL[e.abil]; G.get = { name: a.name, info: hintText(e.abil) || a.info, lore: a.lore, t: 0, icon: e.abil }; sfx('fund'); store(); return; }
  if (e.thing === 'item') {
    e.gone = 1; S.got[K] = 1; sfx('fund'); const d = e.def; let g;
    if (d.type === 'kern') { S.kerne.push(d.k); S.kern = d.k; g = { name: 'Kern: ' + KERNE[d.k].name, info: KERNE[d.k].info, icon: 'kern' }; } if (d.type === 'klinge') { S.waffen.push(d.w); S.waffe = d.w; g = { name: WAFFEN[d.w].name, info: WAFFEN[d.w].info, icon: 'klinge' }; }
    if (d.type === 'siegel') { S.siegel.push(d.s); g = { name: 'Siegel: ' + SIEGEL[d.s].name, info: SIEGEL[d.s].info + ' Anlegen kannst du es an einer Rast.', icon: 'siegel' }; } if (d.type === 'glut') { S.glut++; P.hp = maxHp(); g = { name: 'Glut', info: 'Deine Hülle fasst eine Flamme mehr.', icon: 'glut' }; }
    if (d.type === 'seal') { S.seals.push(d.n); g = { name: SEALS[d.n], info: `Eines von vieren. Du trägst ${S.seals.length}.`, lore: LORE.seal[d.n], icon: 'seal' }; } G.get = { ...g, t: 0 }; store();
  }
}
// ------------------------------------------------------------------ Kamera
function camTarget() { const P = G.P, r = G.room, W = r.w * T, H = r.h * T; let x = P.x + P.dir * 26 - VW / 2, y = P.y - VH * .60 + (P.look || 0) * 50; if (G.boss && G.boss.on) { x = lerp(P.x, G.boss.x, .35) - VW / 2; } return [W <= VW ? (W - VW) / 2 : clamp(x, 0, W - VW), H <= VH ? (H - VH) / 2 : clamp(y, 0, H - VH)]; }
function camSnap() { const [x, y] = camTarget(); G.cam.x = x; G.cam.y = y; }
function stepCam() { const [x, y] = camTarget(), c = G.cam; c.x += (x - c.x) * .075; c.y += (y - c.y) * (G.P.vy > 250 ? .2 : .1); G.shake = Math.max(0, G.shake - G.shake * .12 - .05); }

// ------------------------------------------------------------------ Bild
let LC = null;
function drawWorld(g) {
  const r = G.room, R = REG[r.reg], P = G.P, B = backOf(r.reg), Te = terrOf(r), t = G.t;
  const sh = G.shake, cx = Math.round(G.cam.x + (Math.random() - .5) * sh), cy = Math.round(G.cam.y + (Math.random() - .5) * sh);
  // Himmel und Ebenen; der Ebenen-Ursprung haengt an der Welt, nicht am Raum
  const wx = cx + r.cx * 512, base = (r.cy + r.ch) * 288, wy = cy + r.cy * 288;
  g.drawImage(B.sky, Math.round((BW - VW) / 2), 0, VW, Math.min(BH, VH), 0, 0, VW, VH);
  for (const l of B.layers) {
    let x = -((Math.round(wx * l.px + (l.drift || 0) * t) % BW + BW) % BW), y;
    if (l.wrapY) { y = -((Math.round(wy * l.py) % BH + BH) % BH); for (; y < VH; y += BH) for (let X = x; X < VW; X += BW) g.drawImage(l.cv, X, y); }
    else { y = Math.round(VH - BH + (l.y || 0) + (base - wy - VH) * l.py); for (let X = x; X < VW; X += BW) g.drawImage(l.cv, X, y); if (l.fill && y + BH < VH) { g.fillStyle = l.fill; g.fillRect(0, y + BH, VW, VH); } }
  }
  if (r.reg === 'kathedrale') { g.fillStyle = 'rgba(14,8,34,.34)'; g.fillRect(0, 0, VW, VH); }
  if (B.rays) drawRays(g, B.rays, wx, t);
  // Requisiten hinter allem
  const lights = [];
  for (const d of Te.deco) { const Q = PROPS[d.type], x = d.x - cx, y = d.y - cy; if (x < -110 || x > VW + 110 || y < -20 || y > VH + 160) continue; const L = propCv(d.type, d.v); g.drawImage(L[Math.floor(t * 7 + d.v) % L.length], Math.round(x - Q.w / 2), Math.round(d.top ? y : y - Q.h)); if (Q.lt) lights.push([x + Q.lt[0], y + Q.lt[1], Q.lt[2], Q.lt[3], 1]); }
  for (const e of G.ents) if (e.kind === 'thing') drawThing(g, e, cx, cy, lights);
  g.drawImage(Te.cv, clamp(cx, 0, 1e6), clamp(cy, 0, 1e6), VW, VH, Math.max(0, -cx), Math.max(0, -cy), VW, VH);
  if (cx < 0 || cy < 0 || cx + VW > r.w * T || cy + VH > r.h * T) { g.fillStyle = css(R.deep); if (cx < 0) g.fillRect(0, 0, -cx, VH); if (cx + VW > r.w * T) g.fillRect(r.w * T - cx, 0, VW, VH); if (cy < 0) g.fillRect(0, 0, VW, -cy); if (cy + VH > r.h * T) g.fillRect(0, r.h * T - cy, VW, VH); }
  r.brk.forEach((b, i) => { if (!G.save.brk[b.id]) g.drawImage(Te.brk[i], b.x * T - cx, b.y * T - cy); });
  for (const q of r.gates) drawGate(g, q, cx, cy, R);
  for (const e of G.ents) if (e.kind !== 'thing') { e.draw(g, cx, cy); if (e.light) lights.push([e.x - cx, e.y - e.h / 2 - cy, e.light[0], e.light[1], 1]); }
  for (const c of G.coins) { const x = Math.round(c.x - cx), y = Math.round(c.y - cy), s = c.v > 1 ? 4 : 3; g.fillStyle = '#1b2a4a'; g.fillRect(x - 1, y - 1, s + 2, s + 2); g.fillStyle = '#84d4e0'; g.fillRect(x, y, s, s); g.fillStyle = '#ffffff'; g.fillRect(x + Math.floor(t * 8 + c.x) % s, y, 1, s); }
  drawPlayer(g, cx, cy);
  for (const s of G.shots) drawShot(g, s, cx, cy, lights);
  FX.draw(g, cx, cy);
  if (r.water) drawWater(g, r.water, cx, cy, t);
  weather(g, r.reg, cx, cy, t);
  // Licht: Grundton mal Bild, darin gerasterte Kreise
  if (r.reg !== 'bruecke' || G.boss) {
    if (!LC || LC.width !== VW || LC.height !== VH) LC = mkCanvas(VW, VH); const l = LC.getContext('2d'); l.globalCompositeOperation = 'source-over'; l.fillStyle = R.amb; l.fillRect(0, 0, VW, VH); l.globalCompositeOperation = 'lighter';
    if (!P.dead) lights.push([P.x - cx, P.y - 14 - cy, 96, '#8a7a78', 1]); for (const [x, y, q, c] of lights) { if (x < -q || y < -q || x > VW + q || y > VH + q) continue; l.drawImage(lightCv(q, c, 1.2), Math.round(x - q), Math.round(y - q)); }
    g.globalCompositeOperation = 'multiply'; g.drawImage(LC, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .20; for (const [x, y, q, c, a] of lights) if (c !== '#8a7a78') { const Q = Math.round(q * .7); g.drawImage(lightCv(Q, c, 1.6), Math.round(x - Q), Math.round(y - Q)); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  if (G.near && !G.say && !G.P.rest) { const e = G.near, x = Math.round(e.x - cx), y = Math.round(e.y - cy - (e.thing === 'rest' ? 66 : e.thing === 'schnecke' ? 70 : 50) + Math.sin(t * 4)); text(g, e.act, x, y, '#fff4e0', { a: .5 }); g.fillStyle = '#ffc46b'; for (let i = 0; i < 3; i++) g.fillRect(x - i, y + 11 + i, 1 + i * 2, 1); }
  if (G.flash > 0) { g.fillStyle = '#fff4e0'; g.globalAlpha = Math.min(.7, G.flash * 5); g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
}
let _ray = null;
function drawRays(g, c, wx, t) {
  if (!_ray || _ray.c !== c) { const b = new Buf(420, 300), C = hex(c); for (let y = 0; y < 300; y++) for (let x = 0; x < 420; x++) { const u = x - (300 - y) * .55; let v = 0; for (const [p, w] of [[60, 16], [110, 8], [190, 24], [270, 10]]) v = Math.max(v, 1 - Math.abs(u - p) / w); v *= 1 - y / 330; if (v > 0 && Math.floor(v * 3 + bay4(x, y)) > 0 && bay(x, y) < v * .7) b.d[y * 420 + x] = C; } _ray = { c, cv: b.canvas() }; }
  g.globalAlpha = .13 + Math.sin(t * .5) * .03; g.globalCompositeOperation = 'lighter'; for (let x = -((Math.round(wx * .35) % 420 + 420) % 420); x < VW; x += 420) g.drawImage(_ray.cv, x, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function drawGate(g, q, cx, cy, R) { q.k = clamp((q.k || 0) + (gateShut(q) ? .08 : -.05), 0, 1); if (q.k <= 0) return; const H = q.h * T, x = q.x * T - cx, y = q.y * T - cy, h = Math.round(H * q.k); for (let i = 0; i < 3; i++) { const X = x + 2 + i * 5; g.fillStyle = '#120a18'; g.fillRect(X - 1, y + H - h, 5, h); g.fillStyle = css(R.acc[0]); g.fillRect(X, y + H - h + 1, 3, h); g.fillStyle = css(R.acc[1]); g.fillRect(X, y + H - h + 1, 1, h); } }
function drawWater(g, w, cx, cy, t) {
  const y0 = Math.round(w.y * T - cy), x0 = Math.max(0, w.x * T - cx), x1 = Math.min(VW, (w.x + w.w) * T - cx); if (y0 > VH || x1 <= x0) return; const H = VH - y0;
  if (!drawWater.c || drawWater.c.width !== VW) drawWater.c = mkCanvas(VW, 120); const c = drawWater.c.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.drawImage(g.canvas, 0, Math.max(0, y0 - 120), VW, 120, 0, 0, VW, 120);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, Math.min(H, 27)); g.clip(); for (let i = 0; i < Math.min(H, 28); i++) { const s = Math.round(Math.sin(i * .6 + t * 2.2) * (1 + i * .12)); g.drawImage(drawWater.c, 0, clamp(118 - Math.floor(i * 2.6), 0, 119), VW, 1, s, y0 + i, VW, 1); }
  g.fillStyle = '#1a4a80'; g.globalAlpha = .42; g.fillRect(x0, y0, x1 - x0, H); g.globalAlpha = 1; for (let x = Math.floor(x0); x < x1; x += 1) { const q = Math.sin((x + cx) * .09 + t * 1.6) + Math.sin((x + cx) * .037 - t); if (q > .5) { g.fillStyle = '#b0ecec'; g.fillRect(x, y0, 1, 1); } if (q > 1.3) { g.fillStyle = '#62b4cc'; g.fillRect(x, y0 + 5, 1, 1); g.fillRect(x + 3, y0 + 11, 2, 1); } } g.restore();
}
function weather(g, reg, cx, cy, t) {
  const N = { hain: 34, bruecke: 14, kathedrale: 26, kavernen: 30, finsternis: 46 }[reg];
  for (let i = 0; i < N; i++) { const a = hash(i, 1, 5), b = hash(i, 2, 5), c = hash(i, 3, 5), pl = .6 + c * .8; let vx, vy, col, s = 1;
    if (reg === 'hain') { vx = 7 + Math.sin(t * .7 + i) * 5; vy = -5 - a * 6; col = c > .6 ? '#fbf6cc' : '#d6e6ae'; if (Math.sin(t * 2 + i * 7) < -.3) continue; } else if (reg === 'bruecke') { vx = 46 + a * 40; vy = 13 + b * 12; col = c > .5 ? '#ffffff' : '#a3bd66'; s = c > .7 ? 2 : 1; } else if (reg === 'kathedrale') { vx = 3; vy = 6 + a * 4; col = '#b48ae0'; if (Math.sin(t + i * 5) < 0) continue; } else if (reg === 'kavernen') { vx = 2; vy = -9 - a * 8; col = c > .7 ? '#f078cc' : '#9ff0ff'; if (Math.sin(t * 1.6 + i * 3) < 0) continue; } else { vx = -22 - a * 26; vy = 10 + b * 16; col = c > .8 ? '#ffc860' : '#a8909a'; s = c > .9 ? 2 : 1; }
    const X = ((a * 977 + vx * t - cx * pl) % (VW + 20) + VW + 20) % (VW + 20) - 10, Y = ((b * 733 + vy * t + Math.sin(t + i) * 8 - cy * pl) % (VH + 20) + VH + 20) % (VH + 20) - 10; g.fillStyle = col; g.fillRect(Math.round(X), Math.round(Y), s, s); }
}
function drawPlayer(g, cx, cy) {
  const P = G.P, t = G.t; if (P.dead > .25) return;
  let mode = 'idle'; if (P.rest) mode = 'sit'; else if (P.dashT > 0) mode = 'dash'; else if (P.wall) mode = 'wall'; else if (!P.ground) mode = 'air'; else if (Math.abs(P.vx) > 20) mode = 'run'; if (P.heal > 0) mode = 'sit'; if (P.dead) mode = 'dead';
  const lean = { run: 2, dash: 6, wall: -2 }[mode] || 0, drop = { sit: 5, dash: 3, dead: 7 }[mode] || 0; if (P.lastDir !== P.dir) { for (const q of P.cloth.p) { q.x *= -1; q.ox *= -1; } P.lastDir = P.dir; }
  if (G.hit <= 0) P.cloth.step(-3.5 + lean * .7, -16 + drop, clamp(-P.vx * P.dir / 124, -2.6, 1) * .95, clamp(-P.vy / 260, -1.4, 1.3), t);
  const face = P.wall ? -P.wall : P.dir, W = WAFFEN[G.save.waffe]; drawCadence(P.buf, { mode, run: P.run, vy: P.vy, t, land: P.land > .03, blink: P.blink < 0, glow: P.heal > 0 || P.slam, atk: P.atk && { dir: P.atk.dir, t: P.atk.t / W.dur, alt: P.atk.alt }, look: P.look > 0 ? 1 : 0 }, P.cloth); P.buf.canvas(P.cv);
  const X = Math.round(P.x - cx), Y = Math.round(P.y - cy), put = (c, x, y, d) => { g.save(); g.translate(x, y); if (d < 0) g.scale(-1, 1); g.drawImage(c, d < 0 ? -CX - 1 : -CX, -CY); g.restore(); };
  for (const q of P.trail) { if (!q.cv) q.cv = tinted(P.cv, P.slam ? '#ffd070' : '#f2604c'); g.globalAlpha = .5 * (1 - q.t / .22); put(q.cv, Math.round(q.x - cx), Math.round(q.y - cy), q.d); } g.globalAlpha = 1;
  if (!(P.inv > 0 && P.dashT <= 0 && !P.slam && P.hurt <= 0 && Math.floor(t * 18) % 2 && P.back === undefined | 0 && 0) && !(P.inv > .05 && P.inv < 1 && Math.floor(t * 16) % 2 && !P.slam && P.dashT <= 0)) put(P.hurt > .2 || P.dead ? tinted(P.cv, '#fff4e0') : P.cv, X, Y, face);
  if (P.atk) { const a = P.atk, k = Math.min(4, Math.floor(a.t / W.dur * 5)), c = slashCv(a.dir, a.alt, k, W), ox = a.dir === 's' ? 4 : 1, oy = a.dir === 's' ? -12 : a.dir === 'u' ? -16 : -6; g.save(); g.translate(X + ox * P.dir, Y + oy); if (P.dir < 0) g.scale(-1, 1); g.drawImage(c, -60, -60); g.restore(); }
}
function drawShot(g, s, cx, cy, lights) {
  const x = Math.round(s.x - cx), y = Math.round(s.y - cy), t = s.t; if (s.draw) return s.draw(g, x, y, s, lights); const [c0, c1, c2] = s.col, r = s.r, D = Math.sign(s.vx) || 1; lights.push([x, y, 30 + r * 2, c1, 1]);
  if (s.foe) { g.fillStyle = '#120a18'; g.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1); g.fillRect(x - r + 1, y - r, r * 2 - 1, r * 2 + 1); g.fillStyle = c2; g.fillRect(x - r + 1, y - r + 1, r * 2 - 1, r * 2 - 1); g.fillStyle = c1; g.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2); g.fillStyle = c0; const q = Math.max(1, r - 2); g.fillRect(x - q + 1, y - q + 1, q, q); if (Math.random() > .6) FX.add({ x: s.x, y: s.y, l: .3, c: [c1, c2] }); return; }
  const arc = (R, th, c, off = 0) => { g.fillStyle = c; for (let i = -R; i <= R; i++) { const k = Math.round(Math.sqrt(Math.max(0, R * R - i * i)) * .6); g.fillRect(x + D * (k + off) - (D < 0 ? th - 1 : 0), y + i, th, 1); } };
  if (s.kern === 'puls') { arc(8, 2, c2, -7); arc(8, 3, c1, -3); arc(6, 2, c0, 0); } else if (s.kern === 'dreischlag') { arc(5, 2, c2, -3); arc(5, 2, c1, 0); arc(3, 1, c0, 2); } else if (s.kern === 'wucht') { const w = Math.round(Math.sin(t * 20)); arc(17 + w, 2, c2, -12); arc(18 + w, 4, c1, -7); arc(15 + w, 3, c0, -2); } else { g.fillStyle = c2; g.fillRect(x - (D > 0 ? 24 : -4), y - 1, 20, 3); g.fillStyle = c1; g.fillRect(x - (D > 0 ? 18 : -2), y - 1, 20, 2); g.fillStyle = c0; g.fillRect(x - (D > 0 ? 8 : 4), y, 14, 1); }
}
function drawThing(g, e, cx, cy, lights) {
  const t = e.t, x = Math.round(e.x - cx), y = Math.round(e.y - cy); if (x < -90 || x > VW + 90) return; const P = G.P;
  if (PROPS[e.thing]) { const Q = PROPS[e.thing], L = propCv(e.thing, 1); g.drawImage(L[Math.floor(t * 6) % L.length], x - (Q.w >> 1), y - Q.h + 1); if (Q.lt) lights.push([x + Q.lt[0], y + Q.lt[1], Q.lt[2], Q.lt[3], 1]); if (e.thing === 'sign' && e.close && !G.say) { const L = wrap(signText(e.def.t), 150), w = Math.max(...L.map(l => textW(l))); G.hint = { L, x, y: y - 40, w }; } return; }
  if (ART[e.thing]) { const F = artFrames(e.thing), c = F[Math.floor(t * 5) % F.length], f = P.x < e.x, by = e.thing === 'echo' ? Math.round(Math.sin(t * 2) * 3) - 4 : 0; g.save(); g.translate(x, y + 1 + by); if (f) g.scale(-1, 1); g.drawImage(c, -(c.width >> 1), -c.height + 2); g.restore(); lights.push(e.thing === 'echo' ? [x, y - 18, 70, '#8fe8f2', 1] : e.thing === 'schnecke' ? [x, y - 24, 80, '#ffb850', 1] : [x + (f ? -10 : 10), y - 22, 50, '#f6cc6a', 1]); return; }
  const by = Math.round(Math.sin(t * 2.4) * 2), c = { kern: ['#8fe8f2', '#3fa6c9'], klinge: ['#e6ffff', '#8fe8f2'], siegel: ['#ffd070', '#cc8c3c'], seal: ['#fff6e0', '#ffc860'], glut: ['#ffc46b', '#f2604c'], coins: ['#84d4e0', '#3f8cc0'] }[e.item] || ['#ffffff', '#ffc46b'];
  if (e.item !== 'coins') { g.drawImage(pedestal(), x - 12, y - 11); } const iy = y - (e.item === 'coins' ? 8 : 24) + (e.item === 'coins' ? 0 : by); g.drawImage(iconCv(e.thing === 'abil' ? e.abil : e.item), x - 8, iy - 8); lights.push([x, iy, e.thing === 'abil' ? 90 : 54, c[0], 1]); if (Math.random() > .86) FX.add({ x: e.x + (Math.random() - .5) * 18, y: e.y - 14 - Math.random() * 16, vy: -18, l: .8, c }); if (e.thing === 'abil' && Math.random() > .97) FX.ring(e.x, e.y - 24, 26, c[1], .6, 1);
}
let _ped; const pedestal = () => _ped || (_ped = (() => { const b = new Buf(24, 12), r = ramp('2a2438 4c4462 8a80a0 d0c8d4'); b.rect(2, 2, 20, 2, r[3]); b.rect(3, 4, 18, 1, r[2]); b.rect(6, 5, 12, 5, r[1]); b.rect(6, 5, 2, 5, r[2]); b.rect(3, 10, 18, 2, r[2]); b.outline(INK); return b.canvas(); })());
const _ico = {};
function iconCv(k) {
  if (_ico[k]) return _ico[k]; const b = new Buf(17, 17), g = C_.gold, e = C_.eis;
  if (k === 'kern') { b.disc(8, 8, 6, e[3]); b.disc(8, 8, 4.5, e[1]); b.disc(8, 8, 2.5, e[4]); } else if (k === 'klinge') { b.line(3, 13, 12, 4, e[3], 3); b.line(4, 13, 13, 3, e[4]); b.line(2, 10, 6, 14, g[3]); } else if (k === 'siegel') { b.disc(8, 8, 6.5, g[2]); b.disc(8, 8, 5, g[1]); for (let i = 0; i < 6; i++) b.line(8, 8, 8 + Math.cos(i * 1.047) * 5, 8 + Math.sin(i * 1.047) * 5, g[4]); } else if (k === 'seal') { b.poly([[8, 0], [16, 8], [8, 16], [0, 8]], g[3]); b.poly([[8, 3], [13, 8], [8, 13], [3, 8]], hex('#1c0a1b')); b.disc(8, 8, 2.2, hex('#ffffff')); } else if (k === 'glut') { b.disc(8, 11, 4.5, hex('#f2604c')); b.poly([[8, 0], [13, 11], [3, 11]], hex('#f2604c')); b.disc(8, 11, 3, hex('#ffc46b')); b.poly([[8, 4], [11, 11], [5, 11]], hex('#ffc46b')); b.disc(8, 12, 1.5, hex('#fff6d0')); } else if (k === 'coins') { crystal(b, 5, 15, 9, -.2, [e[1], e[2], e[4]], 2); crystal(b, 9, 15, 13, 0, [e[1], e[3], e[4]], 2); crystal(b, 13, 15, 7, .2, [e[1], e[2], e[4]], 1); }
  else if (k === 'dash') { for (let i = 0; i < 3; i++) for (let y = -5; y <= 5; y++) b.rect(3 + i * 4 + 5 - Math.abs(y) - 1, 8 + y, 2, 1, hex(['#8c1a33', '#f2604c', '#ffc46b'][i])); } else if (k === 'slam') { b.rect(7, 0, 3, 9, g[3]); b.poly([[2, 8], [15, 8], [8.5, 14]], g[3]); b.rect(0, 15, 17, 2, g[4]); } else if (k === 'wall') { b.rect(12, 0, 4, 17, C_.stahl[2]); b.rect(12, 0, 1, 17, C_.stahl[4]); b.line(10, 12, 3, 5, e[3], 2); b.line(3, 5, 8, 4, e[4], 2); b.line(3, 5, 3, 10, e[4], 2); } else if (k === 'double') { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.taper(8, 12 - i * 2, 8 + s * 7, 7 - i * 3 + 2, 1.6, .6, e[4 - i]); }
  b.outline(INK); return _ico[k] = b.canvas();
}
