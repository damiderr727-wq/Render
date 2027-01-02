'use strict';
// Eigene Pixelschrift. Je Zeile eines Zeichens eine Ziffer zur Basis 32.
const GL = {};
('A ehhvhhh B uhhuhhu C ehggghe D uhhhhhu E vgguggv F vgguggg G ehgnhhf H hhhvhhh I s88888s J 7222iic K hikokih L ggggggv M hrllhhh N hpljhhh O ehhhhhe P uhhuggg Q ehhhlid R uhhukih S fgge11u T v444444 U hhhhhhe V hhhhha4 W hhhllla X hha4ahh Y hha4444 Z v1248gv ' +
  'a 00e1fhf b gguhhhu c 00fgggf d 11fhhhf e 00ehvgf f 68s8888 g 00fhhhf1e h gguhhhh i g0ggggg j 4044444k8 k ggikoki l ggggggo m 00qllll n 00uhhhh o 00ehhhe p 00uhhhugg q 00fhhhf11 r 00moggg s 00fge1u t 88s8886 u 00hhhhf v 00hhha4 w 00hhlla x 00ha4ah y 00hhhhf1e z 00v248v ' +
  '0 ehjlphe 1 4c4444e 2 eh1248v 3 v2421he 4 26aiv22 5 vgu11he 6 68guhhe 7 v124888 8 ehhehhe 9 ehhf12c . 000000g , 0000088g ! ggggg0g ? eh12404 : 00g000g \' gg " kk - 000s – 000v ( 8ggggg8 ) g88888g / 11244gg + 0044v44 … 000000l » 00ka5ak « 005aka5 ß cikihhm · 000g > go sugo'.replace('> go sugo', '> gosuso')).split(' ').forEach((v, i, a) => { if (i % 2 === 0) GL[v] = a[i + 1]; });
GL['>'] = 'gosusog'; GL['<'] = '137f731'; GL['x'] = '00ha4ah'; GL['%'] = 'hi248bh';
const GW = {};
for (const k in GL) { const r = [...GL[k]].map(c => parseInt(c, 32)); GL[k] = r; let w = 1; for (const v of r) for (let i = 0; i < 5; i++) if (v & (16 >> i)) w = Math.max(w, i + 1); GW[k] = w; }
const UML = { 'Ä': 'A', 'Ö': 'O', 'Ü': 'U', 'ä': 'a', 'ö': 'o', 'ü': 'u' };
const chW = c => c === ' ' ? 3 : GW[UML[c] || c] || 3;
const textW = (s, k = 1) => { let w = 0; for (const c of s) w += (chW(c) + 1) * k; return w - k; };
const _txt = new Map();
function textCv(s, col, k, out) {
  const key = s + '|' + col + '|' + k + '|' + out; let c = _txt.get(key); if (c) return c;
  if (_txt.size > 500) _txt.clear();
  const b = new Buf(textW(s, k) + 2 * k + 2, 12 * k + 2), C = hex(col); let x = 1;
  for (const ch of s) {
    const u = UML[ch], g = GL[u || ch];
    if (g) { g.forEach((v, y) => { for (let i = 0; i < 5; i++) if (v & (16 >> i)) b.rect(x + i * k, 1 + (y + 2) * k, k, k, C); }); if (u) { const y = u < 'a' ? 0 : 1; b.rect(x + k, 1 + y * k, k, k, C); b.rect(x + 3 * k, 1 + y * k, k, k, C); } }
    x += (chW(ch) + 1) * k;
  }
  if (out) b.outline(hex(out), true);
  c = b.canvas(); _txt.set(key, c); return c;
}
// Ausrichtung: a = 0 links, .5 mittig, 1 rechts
function text(g, s, x, y, col = '#fff4e0', o = {}) { const k = o.k || 1, c = textCv(s, col, k, o.out === undefined ? '#120a18' : o.out); g.drawImage(c, Math.round(x - (o.a || 0) * textW(s, k)) - 1, Math.round(y) - 1 - 2 * k); }
function wrap(s, w) { const L = []; for (const para of s.split('\n')) { let l = ''; for (const q of para.split(' ')) { const n = l ? l + ' ' + q : q; if (textW(n) > w && l) { L.push(l); l = q; } else l = n; } L.push(l); } return L; }
