'use strict';
// Bewegung. Reine Rechnung ohne Bild und Ton, damit tools/check.js mit genau
// dieser Physik pruefen kann, ob jeder Raum erreichbar ist.

const DT = 1 / 60;
const PH = { run: 124, accG: 1500, accA: 1050, grav: 1150, jump: 374, jump2: 335, fall: 335, dash: 330, dashT: .19, dashCD: .42, slide: 62, wjx: 175, wjy: 352, slam: 540 };
const PW = 10, PHH = 23;

const newBody = (x, y) => ({ x, y, vx: 0, vy: 0, dir: 1, ground: true, coy: 0, jb: 0, air: 1, dashT: 0, dashCD: 0, dashed: false, wall: 0, lock: 0, held: false, slam: false, wallCoy: 0, wallDir: 0 });

// Kasten (x mittig, y Fuss) gegen feste Kacheln
function boxHit(sol, x, y, w, h) {
  const x0 = Math.floor((x - w / 2) / T), x1 = Math.floor((x + w / 2 - .01) / T), y0 = Math.floor((y - h) / T), y1 = Math.floor((y - .01) / T);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (sol(i, j)) return true;
  return false;
}
function moveBox(o, sol, w, h, dx, dy) {
  // kleine Schritte, damit nichts durch Ecken rutscht
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)); let hx = 0, hy = 0;
  for (let k = 0; k < n; k++) {
    if (dx && !hx) { const nx = o.x + dx / n; if (!boxHit(sol, nx, o.y, w, h)) o.x = nx; else { hx = Math.sign(dx); o.x = hx > 0 ? Math.floor((nx + w / 2) / T) * T - w / 2 : Math.ceil((nx - w / 2) / T) * T + w / 2; if (boxHit(sol, o.x, o.y, w, h)) o.x = nx - dx / n; } }
    if (dy && !hy) { const ny = o.y + dy / n; if (!boxHit(sol, o.x, ny, w, h)) o.y = ny; else { hy = Math.sign(dy); o.y = hy > 0 ? Math.floor(ny / T) * T : Math.ceil((ny - h) / T) * T + h; if (boxHit(sol, o.x, o.y, w, h)) o.y = ny - dy / n; } }
  }
  return [hx, hy];
}

// I: {x, y, jump(Druck), jumpH(gehalten), dash(Druck)}  A: {dash, wall, double, slam}  S: {run, jump, dashCD}
// Rueckgabe: Ereignisse als Zeichenkette
function physStep(p, I, sol, A, S = { run: 1, jump: 1, cd: 1 }) {
  let ev = '';
  p.coy = Math.max(0, p.coy - DT); p.jb = Math.max(0, p.jb - DT); p.dashCD = Math.max(0, p.dashCD - DT); p.lock = Math.max(0, p.lock - DT); p.wallCoy = Math.max(0, p.wallCoy - DT);
  if (I.jump) p.jb = .12;
  const ix = Math.abs(I.x) > .3 ? Math.sign(I.x) : 0;
  if (p.slam) {
    p.vx = 0; p.vy = PH.slam; const [, hy] = moveBox(p, sol, PW, PHH, 0, p.vy * DT);
    if (hy > 0) { p.slam = false; p.ground = true; p.vy = 0; p.air = 1; p.dashed = false; ev += 'S'; } return ev;
  }
  if (p.dashT > 0) {
    p.dashT -= DT; p.vx = p.dir * PH.dash; p.vy = 0;
    if (p.dashT <= 0) { p.vx = p.dir * PH.run * .9; }
  } else {
    if (p.lock <= 0) { if (ix) p.dir = ix; const t = ix * PH.run * S.run, a = (p.ground ? PH.accG : PH.accA) * DT; p.vx = Math.abs(t - p.vx) < a ? t : p.vx + Math.sign(t - p.vx) * a; }
    p.vy = Math.min(PH.fall, p.vy + PH.grav * DT);
    if (!I.jumpH && p.held && p.vy < -120) { p.vy *= .5; } if (!I.jumpH) p.held = false;
    if (I.dash && I.y > .5 && !p.ground && A.slam) { p.slam = true; p.vx = 0; return ev + 's'; }
    if (I.dash && A.dash && !p.dashed && p.dashCD <= 0) { if (p.wall && !p.ground) p.dir = -p.wall; p.dashT = PH.dashT; p.dashCD = PH.dashCD * S.cd; p.dashed = !p.ground; p.vy = 0; p.vx = p.dir * PH.dash; p.held = false; ev += 'd'; }
  }
  // Wand
  const side = p.ground || p.dashT > 0 ? 0 : boxHit(sol, p.x + 2, p.y - 4, PW, PHH - 10) ? 1 : boxHit(sol, p.x - 2, p.y - 4, PW, PHH - 10) ? -1 : 0;
  p.wall = 0;
  if (A.wall && side) { p.wallCoy = .1; p.wallDir = side; if (ix === side && p.vy > 0 && p.lock <= 0) { p.wall = side; p.vy = Math.min(p.vy, PH.slide); p.air = 1; p.dashed = false; } }
  if (p.jb > 0 && p.dashT <= 0) {
    if (p.coy > 0) { p.vy = -PH.jump * S.jump; p.coy = 0; p.jb = 0; p.held = true; p.ground = false; ev += 'j'; }
    else if (A.wall && p.wallCoy > 0) { p.vy = -PH.wjy * S.jump; p.vx = -p.wallDir * PH.wjx; p.dir = -p.wallDir; p.lock = .13; p.jb = 0; p.held = true; p.wallCoy = 0; p.air = 1; p.dashed = false; ev += 'w'; }
    else if (A.double && p.air > 0) { p.air--; p.vy = -PH.jump2 * S.jump; p.jb = 0; p.held = true; ev += 'D'; }
  }
  const was = p.ground, vy = p.vy, [hx, hy] = moveBox(p, sol, PW, PHH, p.vx * DT, p.vy * DT);
  if (hx) { p.vx = 0; }
  if (hy < 0) {
    // knapp an der Kante: daran vorbeischieben statt den Kopf zu stossen
    let ok = false; for (const d of [2, 4, 6]) for (const s of [1, -1]) if (!ok && !boxHit(sol, p.x + d * s, p.y - 2, PW, PHH)) { p.x += d * s; ok = true; } if (!ok) p.vy = 0;
  }
  p.ground = hy > 0;
  if (p.ground) { p.vy = 0; p.coy = .09; p.air = 1; p.dashed = false; if (!was && vy > 120) ev += 'l'; }
  return ev;
}
