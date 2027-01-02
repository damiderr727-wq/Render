'use strict';
// Zwoelf Bewohner. Jeder hat genau eine Idee und kuendigt sie an, bevor er sie ausfuehrt.

const cssr = r => r.slice(1).reverse().map(css);
const EN = {
  kriecher: { hp: 10, w: 24, h: 15, gold: 2, c: cssr(C_.moos), walk: 26 },
  falter: { hp: 9, w: 20, h: 18, gold: 2, c: cssr(C_.falt), fly: 1, oy: 8 },
  dornling: { hp: 15, w: 24, h: 20, gold: 3, c: cssr(C_.rind) },
  spucker: { hp: 14, w: 20, h: 34, gold: 3, c: cssr(C_.lila), heavy: 1 },
  lanzer: { hp: 26, w: 20, h: 36, gold: 5, c: cssr(C_.stahl), walk: 34, heavy: 1, ox: 4 },
  kraeher: { hp: 14, w: 28, h: 18, gold: 3, c: cssr(C_.feder), fly: 1, oy: 10 },
  chorist: { hp: 20, w: 18, h: 38, gold: 4, c: cssr(C_.robe), fly: 1, oy: 2, light: [46, '#ffcf66'] },
  glocke: { hp: 30, w: 28, h: 36, gold: 5, c: cssr(C_.gold), walk: 20, heavy: 1 },
  kaefer: { hp: 22, w: 30, h: 22, gold: 4, c: cssr(C_.eis), walk: 24, light: [36, '#70d8ff'] },
  qualle: { hp: 15, w: 24, h: 26, gold: 3, c: cssr(C_.lila), fly: 1, oy: 14, light: [50, '#f078cc'] },
  schalenlos: { hp: 28, w: 18, h: 40, gold: 6, c: cssr(C_.asche), walk: 40 },
  splitterauge: { hp: 22, w: 24, h: 24, gold: 5, c: cssr(C_.gold), fly: 1, oy: 9, light: [60, '#ffc860'] },
};
const solAt = (x, y) => tileSolid(Math.floor(x / T), Math.floor(y / T));
function clearLine(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8); for (let i = 1; i < n; i++) if (solAt(lerp(x0, x1, i / n), lerp(y0, y1, i / n))) return false; return true; }

class Foe {
  constructor(d) {
    const c = EN[d.type]; Object.assign(this, { kind: 'foe', type: d.type, def: d, key: d.key, cfg: c, x: d.x * T + 8, y: d.y * T, w: c.w, h: c.h, hp: c.hp, vx: 0, vy: 0, fl: 0, kb: 0, st: '', stT: 0, cd: .6 + Math.random(), an: Math.random(), dir: -1, heavy: c.heavy, light: c.light, t: Math.random() * 9 });
    this.hx = this.x; this.hy = this.y; if (c.fly) this.hy = this.y = d.y * T + 8;
  }
  set(s, t = 0) { this.st = s; this.stT = t; }
  sees(rx, ry = 70) { const P = G.P; return !P.dead && Math.abs(P.x - this.x) < rx && Math.abs(P.y - this.y) < ry && clearLine(this.x, this.y - this.h / 2, P.x, P.y - 14); }
  face() { this.dir = G.P.x < this.x ? -1 : 1; }
  // Bodengaenger: kehrt an Kante, Wand und Dornen um
  ground(v) {
    if (this.kb <= 0) this.vx = v; this.vy = Math.min(400, this.vy + 1000 * DT);
    const s = Math.sign(this.vx), ex = this.x + s * (this.w / 2 + 2); if (s && this.gr && (!solAt(ex, this.y + 4) || thornAt(ex, this.y - 3))) { this.vx = 0; this.turn = 1; }
    const [hx, hy] = moveBox(this, tileSolid, this.w, this.h, this.vx * DT, this.vy * DT); if (hx) this.turn = 1; this.gr = hy > 0; if (hy) this.vy = 0;
    if (this.turn && !this.st && this.kb <= 0) { this.dir = -s || -this.dir; } this.turn = 0;
  }
  air(tx, ty, k, mx) { if (this.kb <= 0) { const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1, q = Math.min(mx, d * 3); this.vx += (dx / d * q - this.vx) * k; this.vy += (dy / d * q - this.vy) * k; } moveBox(this, tileSolid, this.w, this.h, this.vx * DT, this.vy * DT); }
  step() {
    const P = G.P; if (Math.abs(this.x - P.x) > 420 || Math.abs(this.y - P.y) > 300) return;
    this.t += DT; this.fl = Math.max(0, this.fl - DT); this.kb = Math.max(0, this.kb - DT); this.cd -= DT; if (this.stT > 0) this.stT -= DT; this.an += DT * (this.rate || 1.4);
    AI[this.type].call(this, P); if (!this.gone && !P.dead && over(this.x, this.y, this.w - 4, this.h - 3, P.x, P.y, 9, 20)) hurtPlayer(1, this.x);
  }
  draw(g, cx, cy) {
    const c = this.cfg, F = artFrames(this.type, this.img || ''), cv0 = F[Math.floor(this.an * F.length) % F.length], cv = this.fl > 0 || this.st === 'pre' && Math.floor(this.t * 16) % 3 === 0 ? white(cv0) : cv0;
    const x = Math.round(this.x - cx + (this.st === 'pre' ? Math.sin(this.t * 60) : 0)), y = Math.round(this.y - cy); if (x < -50 || x > VW + 50) return;
    g.save(); g.translate(x, y); if (this.dir < 0) g.scale(-1, 1); g.drawImage(cv, -(cv.width >> 1) + (c.ox || 0), -cv.height + 2 + (c.oy || 0)); g.restore();
  }
}
const mkEnemy = d => new Foe(d);
const aim = (e, v, oy = 0) => { const P = G.P, dx = P.x - e.x, dy = P.y - 12 - (e.y - e.h / 2) + oy, d = Math.hypot(dx, dy) || 1; return [dx / d * v, dy / d * v]; };
const quake = (x, y, c, v = 150) => { for (const s of [-1, 1]) shoot({ x: x + s * 10, y: y - 6, vx: s * v, r: 6, l: 1.1, soft: false, col: c, ghost: 1, step(q) { if (!solAt(q.x, y + 4) || solAt(q.x, y - 6)) q.gone = 1; if (Math.random() > .3) FX.add({ x: q.x, y: y - 1, vy: -60 - Math.random() * 60, g: 200, l: .3, s: 2, c }); }, draw(g, x, yy, q) { const h = 12 + Math.sin(q.t * 30) * 3; for (let i = -5; i <= 5; i++) { const k = Math.round(h * (1 - Math.abs(i) / 6)); g.fillStyle = c[1]; g.fillRect(x + i, yy + 6 - k, 1, k); g.fillStyle = c[0]; g.fillRect(x + i, yy + 6 - k, 1, 3); } } }); };

const AI = {
  kriecher() { this.ground(this.dir * this.cfg.walk); },
  falter(P) {
    const s = this.sees(150, 110); if (s) this.face(); const w = Math.sin(this.t * 2.2); this.rate = s ? 2.6 : 1.8;
    if (s) this.air(P.x + Math.sin(this.t * 1.3) * 34, P.y - 20 + w * 26, .03, 62); else this.air(this.hx + Math.sin(this.t * .7) * 40, this.hy + w * 12, .04, 40);
  },
  dornling(P) {
    if (this.gr && !this.st) { this.img = ''; this.ground(0); if (this.cd <= 0) { const s = this.sees(160, 80); if (s) { this.face(); this.set('pre', .32); } else { this.cd = .5; } } }
    else if (this.st === 'pre') { this.ground(0); if (this.stT <= 0) { this.set('hop'); this.img = 'air'; this.vy = -290; this.hv = clamp((P.x - this.x) * 1.6, -115, 115); this.gr = false; sfx('hopp'); } }
    else { const v = this.hv || 0; if (this.kb <= 0) this.vx = v; this.vy += 850 * DT; const [hx, hy] = moveBox(this, tileSolid, this.w, this.h, this.vx * DT, this.vy * DT); if (hx) this.hv = -v * .5; if (hy < 0) this.vy = 0; if (hy > 0) { this.gr = true; this.vy = 0; this.set(''); this.img = ''; this.cd = .55 + Math.random() * .5; this.hv = 0; dust(this.x, this.y, 5); } }
  },
  spucker(P) {
    this.ground(0); const s = this.sees(190, 110); if (s) this.face(); if (this.st === 'pre' && this.stT <= 0) { this.set('atk', .35); this.img = 'atk'; const dx = P.x - this.x, t = .85, dy = P.y - 12 - (this.y - 28); shoot({ x: this.x + this.dir * 8, y: this.y - 28, vx: clamp(dx / t, -190, 190), vy: dy / t - 210 * t, g: 420, r: 4, l: 3, col: ['#fff4c0', '#f6cc6a', '#a04cb0'] }); sfx('spuck'); } else if (this.st === 'atk' && this.stT <= 0) { this.set(''); this.img = ''; this.cd = 1.5; } else if (!this.st && s && this.cd <= 0) this.set('pre', .4);
  },
  lanzer(P) {
    if (this.st === 'pre') { this.img = 'pre'; this.ground(0); if (this.stT <= 0) { this.set('atk', .32); this.img = 'atk'; this.seen = 0; sfx('hiebs'); } }
    else if (this.st === 'atk') { this.ground(this.stT > .14 ? this.dir * 200 : 0); if (!this.seen && over(this.x + this.dir * 30, this.y - 12, 34, 12, P.x, P.y, 9, 20)) { this.seen = hurtPlayer(1, this.x); } if (this.stT <= 0) { this.set('rest', .55); this.img = ''; } }
    else if (this.st === 'rest') { this.ground(0); if (this.stT <= 0) { this.set(''); this.cd = .5; } }
    else { const s = this.sees(130, 40); if (s) this.face(); const d = Math.abs(P.x - this.x); this.ground(s && d < 46 ? 0 : this.dir * this.cfg.walk * (s ? 1.4 : 1)); this.rate = 1.4; if (s && d < 84 && this.cd <= 0) { this.set('pre', .45); } }
  },
  kraeher(P) {
    if (this.st === 'pre') { this.air(this.x, this.y - 10, .1, 30); if (this.stT <= 0) { this.set('atk', .75); this.img = 'atk'; [this.dx, this.dy] = aim(this, 245, 0); sfx('kraeh'); } }
    else if (this.st === 'atk') { const [hx, hy] = moveBox(this, tileSolid, this.w, this.h, this.dx * DT, this.dy * DT); this.dy -= 260 * DT; if (this.stT <= 0 || hx || hy) { this.set(''); this.img = ''; this.cd = 1.5 + Math.random(); } }
    else { const s = this.sees(210, 170); if (s) this.face(); this.rate = 2; if (s) this.air(P.x + Math.cos(this.t * .9) * 90, P.y - 92 + Math.sin(this.t * 2) * 8, .05, 100); else { this.air(this.hx + Math.sin(this.t * .5) * 70, this.hy + Math.sin(this.t * 1.7) * 9, .04, 55); this.dir = this.vx < 0 ? -1 : 1; } if (s && this.cd <= 0) this.set('pre', .38); }
  },
  chorist(P) {
    const s = this.sees(200, 130); if (s) this.face(); this.air(this.hx + Math.sin(this.t * .6) * 26, this.hy + Math.sin(this.t * 1.5) * 8 + 16, .05, 30);
    if (this.st === 'pre' && this.stT <= 0) { this.set('atk', .5); this.img = 'atk'; const [vx, vy] = aim(this, 96), a = Math.atan2(vy, vx); for (const q of [-.38, 0, .38]) shoot({ x: this.x, y: this.y - 24, vx: Math.cos(a + q) * 96, vy: Math.sin(a + q) * 96, r: 4, l: 3.2, draw: drawNote }); sfx('chor'); } else if (this.st === 'atk' && this.stT <= 0) { this.set(''); this.img = ''; this.cd = 2.1; } else if (!this.st && s && this.cd <= 0) { this.set('pre', .5); this.img = 'atk'; }
  },
  glocke(P) {
    if (this.st === 'pre') { this.ground(0); if (this.stT <= 0) { this.set('atk'); this.img = 'atk'; this.vy = -330; this.gr = false; this.hv = clamp((P.x - this.x) * 1.2, -70, 70); } }
    else if (this.st === 'atk') { this.vx = this.hv; this.vy += 1000 * DT; const [, hy] = moveBox(this, tileSolid, this.w, this.h, this.vx * DT, this.vy * DT); if (hy < 0) this.vy = 0; if (hy > 0) { this.vy = 0; this.gr = true; this.set('rest', .8); this.img = ''; quake(this.x, this.y, ['#fff4c0', '#f6cc6a', '#cc8c3c']); G.shake = 6; sfx('glocke'); } }
    else if (this.st === 'rest') { this.ground(0); this.rate = 0; if (this.stT <= 0) { this.set(''); this.cd = 1.4; } }
    else { this.rate = 1.2; const s = this.sees(120, 60); if (s) this.face(); this.ground(this.dir * this.cfg.walk); if (s && this.cd <= 0) { this.set('pre', .5); this.img = 'pre'; } }
  },
  kaefer(P) {
    if (this.st === 'pre') { this.ground(0); if (this.stT <= 0) { this.set('roll', 1.5); this.img = 'atk'; } }
    else if (this.st === 'roll') { this.rate = 3.4; const o = this.x; this.vy += 1000 * DT; const [hx, hy] = moveBox(this, tileSolid, this.w, this.h, this.dir * 165 * DT, this.vy * DT); if (hy) this.vy = 0; if (Math.random() > .5) dust(this.x, this.y, 1); const e = this.x + this.dir * 12; if (hx) { this.dir *= -1; this.stT -= .5; G.shake = 3; sfx('stein'); } else if (thornAt(e, this.y - 3) || !solAt(e, this.y + 4)) { this.x = o; this.dir *= -1; this.stT -= .4; } if (this.stT <= 0) { this.set('rest', 1); this.img = ''; this.rate = 0; } }
    else if (this.st === 'rest') { this.ground(0); if (this.stT <= 0) { this.set(''); this.cd = 1; } }
    else { this.rate = 1.2; this.ground(this.dir * this.cfg.walk); if (this.sees(150, 30) && this.cd <= 0) { this.face(); this.set('pre', .4); } }
  },
  qualle(P) {
    this.air(this.hx + Math.sin(this.t * .5) * 24, this.hy + Math.sin(this.t * .9) * 22, .03, 34); this.rate = .8;
    if (this.st === 'pre') { if (this.stT <= 0) { this.set('atk', .4); this.img = 'atk'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + this.t; shoot({ x: this.x, y: this.y - 12, vx: Math.cos(a) * 85, vy: Math.sin(a) * 85, r: 3, l: 1.3, col: ['#ffffff', '#9ff0ff', '#3f8cc0'] }); } sfx('blitz'); } } else if (this.st === 'atk') { if (this.stT <= 0) { this.set(''); this.img = ''; this.cd = 2.4; } } else if (this.cd <= 0 && this.sees(130, 110)) { this.set('pre', .5); this.img = 'atk'; }
  },
  schalenlos(P) {
    if (this.st === 'pre') { this.ground(0); if (this.stT <= 0) { this.set('atk', .38); this.img = 'atk'; this.seen = 0; sfx('hieb'); } }
    else if (this.st === 'atk') { this.ground(this.dir * (this.stT > .1 ? 230 : 0)); if (!this.seen && over(this.x + this.dir * 16, this.y - 16, 26, 14, P.x, P.y, 9, 20)) this.seen = hurtPlayer(1, this.x); if (this.stT <= 0) { this.set('rest', .5); this.img = ''; } }
    else if (this.st === 'rest') { this.ground(0); if (this.stT <= 0) { this.set(''); this.cd = .4; } }
    else { const s = this.sees(170, 60); if (s) this.face(); this.rate = s ? 2.4 : 1.2; this.ground(this.dir * (s ? 88 : 26)); if (s && Math.abs(P.x - this.x) < 62 && this.cd <= 0) { this.set('pre', .34); this.img = 'pre'; } }
  },
  splitterauge(P) {
    const s = this.sees(230, 170); if (s) this.face(); this.rate = .6;
    if (this.st === 'pre') { this.air(this.x, this.y, .1, 10); if (this.stT <= 0) { this.set('atk', .2); this.img = ''; const [vx, vy] = aim(this, 290); shoot({ x: this.x, y: this.y - 12, vx, vy, r: 4, l: 1.6 }); sfx('strahl'); } } else if (this.st === 'atk') { this.air(this.x - this.dir * 30, this.y, .2, 90); if (this.stT <= 0) { this.set(''); this.cd = 1.7; } } else { if (s) this.air(P.x - this.dir * 100, P.y - 46 + Math.sin(this.t * 1.8) * 18, .03, 58); else this.air(this.hx, this.hy + Math.sin(this.t) * 12, .03, 30); if (s && this.cd <= 0) { this.set('pre', .6); this.img = 'pre'; } }
  },
};
function drawNote(g, x, y, s, lights) { lights.push([x, y, 30, '#ffcf66', 1]); const q = Math.round(Math.sin(s.t * 9)); g.fillStyle = '#120a18'; g.fillRect(x - 4, y - 7 + q, 10, 13); g.fillStyle = '#f6cc6a'; g.fillRect(x - 3, y + q, 5, 4); g.fillRect(x + 1, y - 6 + q, 1, 8); g.fillRect(x + 2, y - 6 + q, 3, 3); g.fillStyle = '#fff4c0'; g.fillRect(x - 2, y + q, 2, 2); }
