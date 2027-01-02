// Erreichbarkeit. Ein Suchlauf mit der echten Spielphysik: kommt man mit den
// Faehigkeiten, die man zu dem Zeitpunkt hat, ueberall hin - und auch wieder weg?
const fs = require('fs'), vm = require('vm'), path = require('path');
const J = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
vm.runInThisContext(J('px.js') + J('phys.js').replace("'use strict';", 'const T=16;') + J('world.js') + ';globalThis.X={ROOMS,RLIST,roomAt,physStep,newBody,boxHit,T,PW,PHH}');
const { ROOMS, RLIST, roomAt, physStep, newBody, boxHit, T, PW, PHH } = X;
let bad = 0; const fail = m => { bad++; console.log('  FEHLER', m); };
// Raender: offene Randkacheln muessen auf Luft im Nachbarraum treffen
for (const r of RLIST) for (let i = 0; i < 2 * (r.w + r.h); i++) {
  const s = i < r.w ? [i, 0, 0, -1] : i < 2 * r.w ? [i - r.w, r.h - 1, 0, 1] : i < 2 * r.w + r.h ? [0, i - 2 * r.w, -1, 0] : [r.w - 1, i - 2 * r.w - r.h, 1, 0];
  if (r.at(s[0], s[1]) === 1) continue; const gx = r.cx * 32 + s[0] + s[2], gy = r.cy * 18 + s[1] + s[3], n = roomAt(gx, gy);
  if (s[3] === -1 && (!n || n.at(gx - n.cx * 32, gy - n.cy * 18) === 1)) continue; // offener Himmel
  if (!n) { if (s[3] !== -1) fail(`${r.id} offen ins Nichts bei ${s[0]},${s[1]}`); continue; }
  const o = n.at(gx - n.cx * 32, gy - n.cy * 18); if (o === 1 && !(s[3] && r.reg !== n.reg)) fail(`${r.id} ${s[0]},${s[1]} stoesst in ${n.id} auf Fels`);
}
const GW_ = 700, GH_ = 220, GO = 90;
const gsol = A => { const g = new Uint8Array(GW_ * GH_).fill(1); for (const r of RLIST) for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const t = r.at(x, y); g[(r.cy * 18 + y + GO) * GW_ + r.cx * 32 + x] = +(t === 1 || t === 3 && !A.slam || !!(A.sealed && A.sealed(r, x))); } return (x, y) => x < 0 ? 1 : g[(y + GO) * GW_ + x]; };
const thorn = (gx, gy) => { const r = roomAt(gx, gy); return r && r.at(gx - r.cx * 32, gy - r.cy * 18) === 2; };
function explore(A, sx, sy, goal) {
  const sol = gsol(A), seen = new Set(), tiles = new Set(), q = [newBody(sx, sy)];
  const key = p => ((((((((p.x / 8 | 0) * 512 + (p.y / 8 + 180 | 0)) * 16 + (p.ground ? 12 : Math.round(p.vy / 110) + 5)) * 5 + (p.ground ? 0 : Math.round(p.vx / 124) + 2)) * 2 + p.air) * 2 + +p.dashed) * 2 + (p.dashT > 0 ? 1 : 0)) * 2 + (p.lock > 0 ? 1 : 0)); const _old = p => [p.x / 8 | 0, p.y / 8 | 0, p.ground ? 9 : Math.round(p.vy / 110), p.ground ? 0 : Math.round(p.vx / 124), p.air, +p.dashed, p.dashT > 0 ? 1 : 0, p.lock > 0 ? 1 : 0].join();
  const acts = []; for (const x of [-1, 0, 1]) for (const j of [0, 1, 2]) acts.push({ x, j, d: 0 }); acts.push({ x: 0, j: 0, d: 1 }); if (A.slam) acts.push({ x: 0, j: 0, d: 2 });
  let n = 0;
  while (q.length) {
    const p = q.pop(); if (++n > 4e6) { console.log('abgebrochen'); break; }
    for (const a of acts) {
      if (a.j === 2 && p.vy >= 0) continue; if (a.d === 1 && !A.dash) continue;
      for (const flip of a.d === 1 ? [1, -1] : [0]) {
        const o = Object.assign({}, p); if (flip) o.dir = flip; let dead = false;
        for (let k = 0; k < 5; k++) { const up0 = Math.floor(o.y / 288); physStep(o, { x: a.x, y: a.d === 2 ? 1 : 0, jump: a.j === 1 && k === 0, jumpH: a.j > 0, dash: a.d > 0 && k === 0 }, sol, A); 
          const r0 = roomAt(p.x / 16 | 0, Math.floor((p.y - 12) / 16)), r1 = roomAt(Math.floor(o.x / 16), Math.floor((o.y - 12) / 16)); if (!r1) { dead = true; break; } if (r0 && r1 !== r0 && o.vy < 0 && r1.cy + r1.ch <= r0.cy) o.vy = Math.min(o.vy, -345);
          if (thorn(Math.floor(o.x / T), Math.floor((o.y - 3) / T)) || thorn(Math.floor(o.x / T), Math.floor((o.y - 18) / T)) ) { dead = true; break; } }
        if (dead) continue; const kk = key(o); if (seen.has(kk)) continue; seen.add(kk); if (o.ground) tiles.add((Math.floor(o.x / T)) + ',' + Math.round(o.y / T)); if (goal && o.ground && Math.abs(o.x / T - goal[0]) < 1.5 && Math.abs(o.y / T - goal[1]) < 1.1) return tiles; q.push(o);
      }
    }
  }
  return tiles;
}
const st = ROOMS.H1, sx = 7.5 * 16 + st.cx * 512, sy = 14 * 16 + st.cy * 288;
const has = (S, r, e) => { for (const dx of [0, 1, -1]) for (const dy of [0, 1]) if (S.has((r.cx * 32 + e.x + dx) + ',' + (r.cy * 18 + e.y + dy))) return true; return false; };
const stages = [['Anfang', {}], ['Herzschlag', { dash: 1 }], ['Basston', { dash: 1, slam: 1 }], ['Klangschritt', { dash: 1, slam: 1, wall: 1 }], ['Fluegelschlag', { dash: 1, slam: 1, wall: 1, double: 1 }]];
const names = S => { const o = []; for (const r of RLIST) r.ents.forEach((e, i) => { if (has(S, r, e)) o.push(r.id + ':' + i); }); return o; };
// Keine Sackgasse: aus jedem Fund kommt man mit dem, was man dann hat, weiter
const BACKS = [[{ dash: 1, slam: 1 }, 'C0', 'qualle', 'C4', 'boss'], [{ dash: 1, slam: 1 }, 'K4', 'glocke', 'K1', 'rest'], [{ dash: 1, slam: 1 }, 'C5', 'kaefer', 'C4', 'boss'], [{ dash: 1 }, 'B3', 'lanzer', 'H2', 'rest'], [{}, 'H4', 'lore', 'H2', 'rest'], [{ dash: 1, slam: 1, double: 1 }, 'C4', 'boss', 'H2', 'rest'], [{ dash: 1, slam: 1, double: 1 }, 'C4', 'boss', 'K5', 'boss']];
const job = process.argv[2];
if (job === undefined) {
  // Jede Stufe rechnet in einem eigenen Prozess
  const { spawn } = require('child_process'), run = a => new Promise(k => { let o = ''; const c = spawn(process.execPath, [__filename, a]); c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', () => k(o)); });
  const jobs = [...stages.map((_, i) => 's' + i), ...BACKS.map((_, i) => 'b' + i)], res = {}; let i = 0;
  const work = async () => { while (i < jobs.length) { const j = jobs[i++]; res[j] = JSON.parse((await run(j)).trim().split('\n').pop()); } };
  Promise.all(Array.from({ length: Math.max(2, require('os').cpus().length) }, work)).then(() => {
    const got = new Set(); stages.forEach(([n], i) => { const l = res['s' + i], neu = l.filter(k => !got.has(k)); neu.forEach(k => got.add(k)); const lab = k => { const [r, j] = k.split(':'), e = ROOMS[r].ents[j]; return /rest|npc|boss|kern|klinge|siegel|seal|glut|echo/.test(e.type) ? r + ':' + e.type + (e.k || e.w || e.s || e.b || e.who || (e.n !== undefined ? e.n : '')) : ''; }; console.log(`${n}: ${new Set(l.map(k => k.split(':')[0])).size} Raeume | neu: ${neu.map(lab).filter(Boolean).join(' ')}`); });
    for (const r of RLIST) r.ents.forEach((e, j) => { if (!/falter|kraeher|chorist|qualle|splitterauge/.test(e.type) && !got.has(r.id + ':' + j)) fail(`${r.id} ${e.type} (${e.x},${e.y}) nie erreichbar`); });
    BACKS.forEach((b, i) => { console.log(`  ${b[1]} -> ${b[3]} mit ${Object.keys(b[0])}: ${res['b' + i] ? 'ja' : 'NEIN'}`); if (!res['b' + i]) bad++; });
    console.log(bad ? bad + ' Probleme' : 'Alles erreichbar, keine Sackgasse.'); process.exitCode = bad ? 1 : 0;
  });
} else if (job[0] === 's') {
  const A = { ...stages[+job.slice(1)][1] }; if (!A.slam) A.sealed = (r, x) => r.id === 'B1' && x === 124; // hinter den Waechter erst nach dem Kampf
  console.log(JSON.stringify(names(explore(A, sx, sy))));
} else {
  const [A, id, type, goal, gt] = BACKS[+job.slice(1)], r = ROOMS[id], e = r.ents.find(q => q.type === type), g = ROOMS[goal], ge = g.ents.find(q => q.type === gt);
  console.log(JSON.stringify(has(explore(A, (r.cx * 32 + e.x + .5) * 16, (r.cy * 18 + e.y) * 16, [g.cx * 32 + ge.x + .5, g.cy * 18 + ge.y]), g, ge)));
}
