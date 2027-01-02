'use strict';
// Fenster, Takt, Ablauf.
let FW = 400, FH = 260, OY = 0, BR = 18, SC = 3; const SAFE = { t: 0, r: 0, b: 0, l: 0 };
const scr = document.getElementById('spiel'), sg = scr.getContext('2d', { alpha: false }), wc = document.createElement('canvas'), wg = wc.getContext('2d', { alpha: false });
function size() {
  const dpr = window.devicePixelRatio || 1, w = Math.max(200, innerWidth), h = Math.max(160, innerHeight), W = Math.round(w * dpr), H = Math.round(h * dpr), port = H > W * 1.05;
  // ganze Geraetepixel je Spielpixel, damit nichts verwischt
  SC = port ? Math.max(1, Math.floor(W / 300)) : Math.max(1, Math.ceil(W / 512), Math.round(H / 264)); while (!port && W / SC < 320 && SC > 1) SC--;
  FW = Math.ceil(W / SC); FH = Math.ceil(H / SC); VW = FW; VH = port ? Math.min(FH, 270) : Math.min(FH, 320); OY = port ? 0 : (FH - VH) >> 1; scr.width = FW; scr.height = FH; scr.style.width = FW * SC / dpr + 'px'; scr.style.height = FH * SC / dpr + 'px'; wc.width = VW; wc.height = VH; BR = Math.round(clamp(Math.min(w, h) * .078, 27, 44) * dpr / SC);
  const q = getComputedStyle(document.getElementById('rand')); for (const [k, s] of [['t', 'Top'], ['r', 'Right'], ['b', 'Bottom'], ['l', 'Left']]) SAFE[k] = Math.round((parseFloat(q['padding' + s]) || 0) * dpr / SC); if (port) OY = SAFE.t; if (G.room && G.P) camSnap();
}
const btnCv = (a, r, on, k) => memo(`b${a}${r}${on}${k}`, () => { const S = Math.ceil(r) * 2 + 3, b = new Buf(S, S), c = S / 2; b.disc(c, c, r, hex(on ? '#ffc46b' : '#c9a088')); b.disc(c, c, r - 1.4, hex(on ? '#5a2a3c' : '#241830')); if (!on) b.disc(c, c - r * .2, r - 3.2, hex('#2e2040'), r * .72); const cv = b.canvas(), g = cv.getContext('2d'); let ic; if (a === 'jump') { const q = new Buf(17, 17); q.poly([[8.5, 1], [16, 9], [11, 9], [11, 12], [6, 12], [6, 9], [1, 9]], hex('#fff4e0')); q.rect(4, 14, 9, 2, hex('#ffc46b')); ic = q.canvas(); } else if (a === 'atk') ic = gear('w', k); else if (a === 'dash') ic = iconCv('dash'); else if (a === 'kern') ic = gear('k', k); else { g.fillStyle = '#fff4e0'; for (let i = -1; i <= 1; i++) g.fillRect(c - 4 | 0, c + i * 3 - .5 | 0, 8, 1); return cv; } g.drawImage(ic, Math.round(c - ic.width / 2), Math.round(c - ic.height / 2)); return cv; });
function drawTouch(g) {
  if (!TOUCH.on || G.mode !== 'spiel' || G.say || G.get) return; const S = G.save; for (const q of IN.pads()) { if (q.a === 'dash' && !S.abil.dash) continue; const c = btnCv(q.a, Math.round(q.r), IN.k[q.a] ? 1 : 0, q.a === 'atk' ? S.waffe : q.a === 'kern' ? S.kern : ''); g.globalAlpha = q.a === 'kern' && G.P.res < KERNE[S.kern].cost ? .4 : IN.k[q.a] ? .95 : .72; g.drawImage(c, Math.round(q.x - c.width / 2), Math.round(q.y - c.height / 2)); }
  const s = IN.stick, R = Math.round(BR * 1.25), x = s ? s.x0 : SAFE.l + R + BR * 1.1, y = s ? s.y0 : FH - SAFE.b - R - BR * .9; const ring = memo('ring' + R, () => { const b = new Buf(R * 2 + 3, R * 2 + 3), c = R + 1; b.disc(c, c, R, hex('#c9a088')); b.disc(c, c, R - 1.3, hex('#241830')); for (const [a, d] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) b.disc(c + a * (R - 5), c + d * (R - 5), 1.4, hex('#c9a088')); return b.canvas(); }), kn = memo('kn' + R, () => { const r = Math.round(R * .46), b = new Buf(r * 2 + 3, r * 2 + 3), c = r + 1; b.disc(c, c, r, hex('#fff4e0')); b.disc(c, c, r - 1.2, hex('#cc2b3a')); b.disc(c, c - r * .25, r * .62, hex('#f2604c'), r * .45); return b.canvas(); }); g.globalAlpha = s ? .62 : .42; g.drawImage(ring, Math.round(x - R - 1), Math.round(y - R - 1)); g.globalAlpha = s ? .95 : .6; const kx = s ? s.x : x, ky = s ? s.y : y; g.drawImage(kn, Math.round(kx - kn.width / 2), Math.round(ky - kn.height / 2)); g.globalAlpha = 1;
}
let carry = null;
function step() {
  let I = IN.read(); G.t += DT; if (G.mode === 'titel') { UI.nav(I); return; } if (G.mode === 'intro' || G.mode === 'ende') { stepSeq(I); return; }
  if (G.mode === 'menu' || G.mode === 'laden') { if (I.menu || I.back && !I.ok) closeMenu(); else UI.nav(I); return; }
  G.save.t += DT; G.fade = Math.max(0, G.fade - DT * 3.4); G.flash = Math.max(0, G.flash - DT); if (G.later) { G.later.t -= DT; if (G.later.t <= 0) { const f = G.later.f; G.later = null; f(); } }
  if (G.get) { G.get.t += DT; if (G.get.t > .8 && (I.ok || I.any)) { G.get = null; G.calm = .2; } return; } if (G.say) { stepSay(I); FX.step(); return; } if (I.menu && !G.P.dead) { openMenu(); return; }
  if (G.calm > 0) { G.calm -= DT; I = { ...I, jump: false, atk: false, dash: false, act: false, kernR: false, any: false }; }
  if (carry) { for (const k of ['jump', 'atk', 'dash', 'kernR']) I[k] = I[k] || carry[k]; carry = null; } if (G.hit > 0) { G.hit -= DT; carry = I; return; }
  const P = G.P; P.lk = P.ground && !I.x && Math.abs(P.vx) < 5 && I.y ? (P.lk || 0) + DT : 0; P.look = P.lk > .55 ? I.y : 0;
  stepPlayer(I); for (const e of G.ents) if (e.kind === 'foe' && !e.gone) e.step(); G.ents = G.ents.filter(e => !e.gone); stepShots(); stepThings(I); FX.step(); stepCam();
  let th = 0; for (const e of G.ents) if (e.kind === 'foe' && Math.hypot(e.x - P.x, e.y - P.y) < 190) th++; const want = G.boss && G.boss.on ? (G.boss.lv > 1 ? 1 : .5) : Math.min(1, .2 + th * .2); G.inten += (want - G.inten) * .01; AU.inten = G.boss ? want : G.inten;
}
function draw() {
  const g = wg; g.imageSmoothingEnabled = false; if (G.mode === 'titel') drawTitle(g); else if (G.mode === 'intro' || G.mode === 'ende') { UI.hots = []; drawSeq(g); } else { drawWorld(g); if (G.fade > 0) { g.globalAlpha = Math.floor(G.fade * 6) / 6; g.fillStyle = '#0a0612'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; } if (G.mode === 'spiel' && !G.get) drawHud(g); if (G.say) drawSay(g); if (G.get) drawGet(g); if (G.mode === 'menu') drawMenu(g); if (G.mode === 'laden') drawShop(g); }
  sg.imageSmoothingEnabled = false; if (FH > VH) { sg.fillStyle = '#0d0716'; sg.fillRect(0, 0, FW, FH); } sg.drawImage(wc, 0, OY); drawTouch(sg);
}
let last = 0, acc = 0;
function frame(n) { requestAnimationFrame(frame); acc += Math.min(.1, (n - last) / 1000 || 0); last = n; let k = 0; while (acc >= DT - .001 && k++ < 5) { step(); acc -= DT; } if (k) draw(); }
function boot(d) { opts(); addEventListener('resize', size); size(); IN.init(scr); toTitle(); if (d && d.v === 1) { G.save = Object.assign(newSave(), d); begin(); } requestAnimationFrame(frame); }
const H_ = window.claude && window.claude.hot; if (H_ && H_.snapshot) H_.snapshot(() => G.mode === 'titel' ? null : G.save); if (!window.PROBE) { if (H_ && H_.ready) H_.ready(boot); else boot(H_ && H_.data); }
