'use strict';
// Die Welt. Ein einziger zusammenhaengender Plan: jeder Raum sitzt auf einem Raster
// aus Zellen zu 32 x 18 Kacheln. Oeffnungen liegen einfach am Rand - was nebeneinander
// liegt und beidseitig offen ist, ist verbunden. Die Karte ergibt sich daraus von selbst.
// Kacheln: 0 Luft, 1 Fels, 2 Dornen, 3 Bruchboden (Basston), 4 rissige Wand (Klinge)

const ROOMS = {}, RLIST = [];
class Room {
  constructor(id, reg, cx, cy, cw, ch, name) {
    Object.assign(this, { id, reg, cx, cy, cw, ch, name, w: cw * 32, h: ch * 18, ents: [], brk: [], gates: [], props: [], water: null, seed: 11 + RLIST.length * 7 });
    this.t = new Uint8Array(this.w * this.h).fill(1); ROOMS[id] = this; RLIST.push(this);
  }
  at(x, y) { return this.t[clamp(y, 0, this.h - 1) * this.w + clamp(x, 0, this.w - 1)]; }
  solid(x, y) { return this.at(x, y) === 1; }
  _f(x, y, w, h, v) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.t[j * this.w + i] = v; return this; }
  air(...a) { return this._f(...a, 0); }
  sol(...a) { return this._f(...a, 1); }
  th(...a) { return this._f(...a, 2); }
  pit(x, y, w, d = 2) { this.air(x, y, w, d); return this.th(x, y + d - 1, w, 1); }
  br(x, y, w, h, v = 3) { this._f(x, y, w, h, v); this.brk.push({ x, y, w, h, v, id: this.id + ':' + this.brk.length }); return this; }
  e(type, x, y, o = {}) { this.ents.push({ type, x, y, ...o, key: this.id + '/' + type + this.ents.length }); return this; }
  gate(x, y, h, hard = false) { this.gates.push({ x, y, h, hard }); return this; }
  pr(type, x, y) { this.props.push({ type, x, y }); return this; }
}
const R_ = (...a) => new Room(...a);

// ---------------------------------------------------------------- Hain
R_('H1', 'hain', 0, 2, 2, 1, 'ERWACHEN')
  .air(3, 3, 61, 11).sol(3, 3, 9, 3).sol(12, 3, 6, 1).sol(18, 12, 7, 2).sol(21, 10, 4, 2).sol(29, 3, 9, 4).pit(34, 14, 4).sol(44, 12, 5, 2).sol(52, 3, 12, 5).sol(60, 3, 4, 7)
  .e('start', 7, 14).e('sign', 12, 14, { t: 'move' }).e('sign', 17, 14, { t: 'jump' }).e('sign', 28, 14, { t: 'atk' }).e('kriecher', 31, 14).e('sign', 40, 14, { t: 'kern' }).e('kriecher', 46, 12).e('kriecher', 56, 14).e('echo', 60, 14, { say: 'echo1' });
R_('H2', 'hain', 2, 2, 2, 1, 'DIE LICHTUNG')
  .air(0, 10, 4, 4).air(3, 2, 58, 12).air(60, 10, 4, 4).sol(8, 2, 7, 2).sol(34, 2, 5, 3).air(44, 14, 5, 4).sol(44, 17, 2, 1).sol(51, 11, 6, 3).sol(54, 9, 3, 2).sol(57, 12, 2, 2)
  .e('rest', 17, 14).e('npc', 27, 14, { who: 'larve' }).e('falter', 40, 7).e('falter', 56, 5).e('lore', 36, 14, { t: 'hain1' });
R_('H3', 'hain', 4, 1, 1, 3, 'HOHLER STAMM')
  .air(4, 3, 24, 47).sol(0, 32, 9, 2).air(0, 28, 5, 4).sol(13, 29, 5, 1).sol(21, 26, 7, 2).sol(13, 23, 4, 1).sol(4, 20, 6, 2)
  .sol(18, 18, 14, 2).sol(23, 16, 9, 2).sol(27, 14, 5, 4).air(26, 10, 6, 4).sol(13, 9, 4, 1).sol(0, 10, 8, 2).air(0, 6, 5, 4)
  .sol(4, 47, 6, 3).sol(12, 44, 6, 1).sol(21, 41, 7, 2).sol(14, 38, 4, 1).sol(19, 35, 4, 1).sol(11, 35, 3, 1)
  .air(28, 46, 4, 4).sol(28, 46, 4, 4).air(28, 46, 4, 4).br(28, 46, 2, 4, 4).br(13, 50, 5, 3).air(15, 53, 3, 1)
  .e('sign', 6, 32, { t: 'dash' }).e('falter', 16, 26).e('spucker', 24, 26).e('dornling', 20, 50).e('kriecher', 24, 41).e('falter', 16, 41).e('falter', 15, 14).e('coins', 24, 50, { n: 12 });
R_('H4', 'hain', 2, 3, 2, 1, 'WURZELGRUND')
  .air(0, 10, 3, 4).air(2, 4, 59, 10).air(44, 0, 8, 5).sol(38, 11, 4, 3).air(37, 2, 8, 3).sol(44, 8, 4, 1).sol(39, 5, 4, 1).sol(46, 2, 4, 1).sol(14, 4, 5, 4).sol(20, 12, 7, 2).pit(28, 14, 4).sol(8, 12, 4, 2).pit(54, 14, 4).sol(59, 11, 2, 3).sol(53, 4, 8, 3)
  .e('dornling', 23, 12).e('kriecher', 34, 14).e('spucker', 40, 11).e('dornling', 16, 14).e('kern', 60, 11, { k: 'dreischlag' }).e('lore', 5, 14, { t: 'hain2' });
R_('H5', 'hain', 0, 3, 2, 1, 'GRUND DES HIRTEN')
  .air(4, 3, 58, 11).air(60, 10, 4, 4).sol(56, 3, 6, 7).sol(4, 3, 4, 8).gate(56, 10, 4).e('boss', 20, 14, { b: 'hirt', tx: 52, x0: 8, x1: 56, drop: ['abil', 'dash', 12, 14] });
R_('H6', 'hain', 2, 1, 2, 1, 'DIE KRONEN')
  .air(2, 2, 60, 15).air(60, 6, 4, 4).th(2, 16, 60, 1).sol(56, 10, 8, 2).sol(47, 9, 4, 1).sol(38, 10, 4, 2).sol(28, 7, 4, 1).sol(19, 9, 4, 2).sol(2, 8, 10, 2)
  .e('falter', 44, 5).e('falter', 34, 4).e('falter', 24, 5).e('seal', 5, 8, { n: 0 }).e('lore', 10, 8, { t: 'kronen' });
// ------------------------------------------------------------- Bruecke
R_('B1', 'bruecke', 5, 1, 4, 1, 'TAUSENDSCHRITT-BRÜCKE')
  .air(0, 0, 128, 18).sol(0, 14, 7, 4).sol(0, 0, 3, 10).sol(7, 14, 121, 2).sol(24, 16, 5, 2).sol(50, 16, 5, 2).sol(76, 16, 5, 2).sol(93, 16, 35, 2).sol(125, 0, 3, 10)
  .air(35, 14, 6, 2).sol(44, 12, 6, 2).air(61, 14, 7, 2).sol(70, 11, 4, 3).sol(74, 12, 3, 2)
  .gate(98, 9, 5).gate(124, 10, 4, true)
  .e('kraeher', 24, 7).e('lanzer', 30, 14).e('kraeher', 50, 6).e('lanzer', 57, 14).e('kraeher', 82, 6).e('lanzer', 88, 14).e('lore', 12, 14, { t: 'br1' })
  .e('boss', 116, 14, { b: 'waechter', tx: 103, x0: 99, x1: 124, drop: ['abil', 'slam', 111, 14] }).e('rest', 95, 14);
R_('B2', 'bruecke', 9, 1, 1, 1, 'DAS TORHAUS')
  .air(0, 10, 32, 4).air(3, 4, 26, 10).sol(13, 4, 6, 1).e('rest', 8, 14).e('npc', 21, 14, { who: 'schnecke' });
R_('B3', 'bruecke', 5, 2, 3, 2, 'UNTER DEN PFEILERN')
  .air(0, 28, 7, 4).air(7, 0, 86, 32).sol(24, 0, 5, 27).sol(50, 0, 5, 26).sol(76, 0, 5, 24).sol(0, 0, 7, 28)
  .pit(33, 32, 5).sol(41, 29, 5, 3).pit(59, 32, 5).sol(66, 30, 4, 2).sol(70, 28, 4, 4).sol(7, 20, 4, 2).sol(20, 14, 4, 2).sol(44, 22, 6, 2).sol(29, 15, 4, 2).sol(70, 20, 6, 2).sol(55, 12, 4, 2)
  .sol(81, 22, 4, 2).sol(89, 15, 4, 2).sol(81, 9, 6, 2).sol(93, 0, 3, 32).air(81, 0, 12, 4)
  .e('kraeher', 15, 22).e('lanzer', 20, 32).e('klinge', 43, 29, { w: 'nadel' }).e('kraeher', 66, 16).e('glut', 31, 15).e('seal', 84, 9, { n: 1 }).e('lanzer', 88, 32).e('coins', 90, 32, { n: 15 }).e('lore', 12, 32, { t: 'br2' });
// ---------------------------------------------------------- Kathedrale
R_('K1', 'kathedrale', 10, 0, 2, 2, 'WESTWERK')
  .air(0, 28, 64, 4).air(4, 4, 56, 28).sol(4, 25, 9, 2).sol(18, 22, 7, 2).sol(51, 25, 9, 2).sol(38, 21, 8, 2).sol(27, 17, 7, 2).sol(4, 13, 9, 2).sol(51, 13, 9, 2).br(40, 32, 5, 3).air(42, 35, 3, 1)
  .e('rest', 10, 32).e('sign', 37, 32, { t: 'slam' }).e('chorist', 30, 13).e('chorist', 48, 18).e('glocke', 52, 32).e('glocke', 28, 32).e('coins', 6, 25, { n: 10 }).e('siegel', 56, 13, { s: 'bruchstein' }).e('lore', 20, 32, { t: 'ka1' }).e('siegel', 7, 13, { s: 'dauerton' });
R_('K2', 'kathedrale', 12, 1, 3, 1, 'LANGHAUS')
  .air(0, 10, 96, 4).air(3, 2, 90, 12).sol(9, 11, 3, 3).sol(20, 8, 7, 2).air(14, 0, 5, 3).sol(12, 2, 2, 4).sol(19, 2, 2, 3).pit(32, 14, 6).sol(43, 12, 7, 2).sol(46, 10, 4, 2).pit(54, 14, 7).sol(66, 11, 4, 1).sol(76, 12, 8, 2)
  .e('chorist', 40, 7).e('glocke', 28, 14).e('glocke', 70, 14).e('chorist', 62, 6).e('chorist', 80, 6).e('lore', 88, 14, { t: 'ka2' }).e('sign', 6, 14, { t: 'wall' });
R_('K3', 'kathedrale', 12, -2, 1, 3, 'GLOCKENTURM')
  .air(6, 3, 20, 47).air(14, 50, 5, 4).air(26, 46, 6, 4).sol(6, 41, 6, 2).sol(18, 37, 8, 2).sol(6, 31, 8, 2).air(3, 27, 4, 4).sol(19, 27, 3, 6).sol(13, 23, 9, 2).sol(6, 20, 1, 1)
  .th(6, 9, 1, 11).th(25, 15, 1, 8).sol(12, 18, 7, 2).sol(24, 14, 8, 1).air(24, 10, 8, 4)
  .e('chorist', 12, 35).e('glocke', 22, 37).e('chorist', 20, 21).e('glut', 4, 31).e('chorist', 10, 12).e('lore', 21, 50, { t: 'turm' });
R_('K4', 'kathedrale', 11, 2, 3, 1, 'KRYPTA')
  .air(4, 4, 88, 10).air(8, 0, 7, 4).air(4, 2, 8, 3).sol(4, 11, 3, 3).sol(10, 8, 4, 1).sol(5, 5, 3, 1).sol(11, 2, 3, 1).sol(18, 4, 6, 3).br(27, 14, 4, 4).sol(36, 12, 6, 2).sol(38, 10, 4, 2).pit(44, 14, 7).sol(51, 11, 5, 3).pit(60, 14, 5).sol(65, 11, 4, 1).pit(69, 14, 6).sol(75, 10, 17, 4).sol(58, 4, 12, 3)
  .e('glocke', 20, 14).e('schalenlos', 40, 10).e('chorist', 54, 7).e('schalenlos', 80, 10).e('kern', 88, 10, { k: 'wucht' }).e('siegel', 24, 14, { s: 'dornenkleid' }).e('lore', 33, 14, { t: 'krypta' });
R_('K5', 'kathedrale', 15, 0, 2, 2, 'ORGELEMPORE')
  .air(0, 28, 8, 4).air(6, 13, 54, 19).sol(0, 13, 8, 15).gate(7, 28, 4).sol(56, 20, 4, 12).air(56, 16, 5, 4).e('boss', 34, 32, { b: 'kantor', tx: 13, x0: 8, x1: 56, drop: ['abil', 'wall', 50, 32] }).e('siegel', 58, 20, { s: 'nachhall' });
R_('K6', 'kathedrale', 13, 0, 2, 1, 'SKRIPTORIUM')
  .air(0, 10, 4, 4).air(3, 3, 57, 11).sol(12, 11, 8, 1).sol(22, 8, 8, 1).sol(34, 11, 6, 3).sol(43, 8, 7, 1).sol(54, 11, 6, 3)
  .e('chorist', 24, 5).e('schalenlos', 46, 14).e('klinge', 57, 11, { w: 'sichel' }).e('echo', 30, 14, { say: 'echo2' }).e('lore', 16, 14, { t: 'skript' }).e('coins', 46, 8, { n: 14 });
// --------------------------------------------------------- Kavernen
R_('C0', 'kavernen', 4, 4, 1, 1, 'WURZELSPALT')
  .air(4, 4, 24, 10).air(13, 0, 8, 5).air(26, 10, 6, 4).sol(18, 2, 3, 1).sol(4, 11, 5, 3).sol(11, 8, 4, 1).sol(20, 5, 4, 1).e('qualle', 22, 9).e('coins', 6, 11, { n: 8 });
R_('C1', 'kavernen', 11, 3, 1, 2, 'DER ABSTIEG')
  .air(3, 4, 26, 28).air(27, 0, 4, 5).air(0, 28, 32, 4).sol(24, 8, 8, 2).sol(15, 11, 5, 2).sol(3, 14, 8, 2).sol(14, 17, 5, 1).sol(22, 20, 7, 2).sol(13, 23, 5, 2).sol(3, 25, 6, 2).sol(10, 28, 3, 1)
  .e('rest', 17, 32).e('kaefer', 7, 14).e('qualle', 20, 15).e('kaefer', 25, 20).e('lore', 26, 32, { t: 'kav1' });
R_('C2', 'kavernen', 8, 4, 3, 1, 'KRISTALLFELD')
  .air(0, 10, 96, 4).air(3, 3, 90, 11).sol(10, 11, 6, 3).sol(20, 3, 8, 4).pit(24, 14, 6).sol(34, 12, 4, 2).br(41, 14, 4, 3).air(43, 17, 2, 1).sol(50, 3, 10, 5).sol(52, 12, 6, 2).pit(62, 14, 7).sol(74, 11, 7, 3).sol(77, 9, 4, 2).sol(84, 3, 9, 4)
  .e('kaefer', 18, 14).e('qualle', 27, 9).e('kaefer', 47, 14).e('qualle', 65, 8).e('kaefer', 77, 9).e('kaefer', 88, 14).e('siegel', 79, 9, { s: 'windschliff' }).e('lore', 38, 14, { t: 'kav2' });
R_('C3', 'kavernen', 5, 4, 3, 1, 'DER SPIEGELSEE')
  .air(0, 10, 96, 4).air(3, 2, 90, 12).air(14, 14, 66, 2).sol(24, 13, 5, 5).sol(36, 11, 5, 7).sol(49, 13, 4, 5).sol(60, 10, 6, 8).sol(72, 13, 4, 5).sol(44, 6, 6, 1).sol(32, 2, 8, 3).sol(68, 2, 9, 3)
  .e('qualle', 31, 8).e('qualle', 45, 10).e('qualle', 56, 7).e('kaefer', 63, 10).e('kern', 47, 6, { k: 'splitter' }).e('echo', 88, 14, { say: 'echo3' });
ROOMS.C3.water = { x: 14, w: 66, y: 14.4 };
R_('C4', 'kavernen', 12, 4, 2, 1, 'NEST DER WEBERIN')
  .air(0, 10, 6, 4).air(6, 2, 52, 12).gate(6, 10, 4).sol(0, 2, 6, 8).e('boss', 36, 14, { b: 'weberin', tx: 13, x0: 7, x1: 58, drop: ['abil', 'double', 50, 14] });
R_('C5', 'kavernen', 8, 5, 2, 1, 'DIE GEODE')
  .air(4, 3, 56, 11).air(41, 0, 8, 4).sol(44, 2, 4, 1).sol(38, 5, 3, 1).sol(45, 8, 5, 1).sol(38, 11, 4, 3).pit(26, 14, 9).sol(22, 12, 4, 2).pit(12, 14, 10).sol(16, 9, 3, 1).sol(4, 9, 8, 5)
  .e('qualle', 30, 8).e('qualle', 14, 6).e('seal', 6, 9, { n: 2 }).e('glut', 57, 14).e('kaefer', 51, 14);
// ------------------------------------------------------- Finsternis
R_('E1', 'finsternis', 13, -2, 3, 1, 'ASCHEFELD')
  .air(0, 10, 96, 4).air(3, 0, 90, 14).pit(14, 14, 8).sol(28, 11, 5, 3).pit(33, 14, 10).sol(37, 9, 3, 1).sol(43, 11, 5, 3).pit(56, 14, 12).sol(61, 11, 3, 1).sol(74, 12, 8, 2).sol(78, 9, 4, 3)
  .e('schalenlos', 25, 14).e('splitterauge', 36, 5).e('schalenlos', 52, 14).e('splitterauge', 62, 6).e('schalenlos', 88, 14).e('lore', 8, 14, { t: 'asche' });
R_('E2', 'finsternis', 16, -4, 1, 3, 'STUFEN DER AUFGESTIEGENEN')
  .air(3, 0, 26, 50).air(0, 46, 5, 4).air(0, 28, 4, 4).air(28, 10, 4, 4).sol(12, 45, 5, 1).sol(23, 40, 6, 2).sol(12, 36, 5, 2).sol(0, 32, 8, 2).sol(18, 30, 4, 1).sol(25, 25, 4, 1).sol(13, 21, 5, 2).sol(4, 16, 5, 1).sol(15, 13, 4, 1).sol(25, 14, 7, 2)
  .e('splitterauge', 18, 33).e('schalenlos', 20, 50).e('splitterauge', 10, 24).e('splitterauge', 21, 17).e('coins', 27, 40, { n: 20 });
R_('E3', 'finsternis', 17, -4, 1, 1, 'DER VORHOF')
  .air(0, 10, 32, 4).air(2, 0, 28, 14).e('rest', 11, 14).e('lore', 22, 14, { t: 'vorhof' });
R_('E4', 'finsternis', 18, -4, 2, 1, 'DER THRON')
  .air(0, 10, 4, 4).air(3, 0, 57, 14).gate(4, 8, 6).e('boss', 42, 14, { b: 'gott', tx: 14, x0: 6, x1: 59 });
R_('E5', 'finsternis', 13, -3, 3, 1, 'GARTEN DER ERSTEN')
  .air(92, 10, 4, 4).air(4, 0, 89, 14).pit(76, 14, 8).sol(68, 11, 4, 3).pit(56, 14, 12).sol(60, 8, 4, 1).pit(36, 14, 12).sol(41, 10, 3, 1).sol(28, 12, 8, 2)
  .e('splitterauge', 62, 4).e('schalenlos', 52, 14).e('splitterauge', 42, 5).e('schalenlos', 31, 12).e('seal', 8, 14, { n: 3 }).e('echo', 18, 14, { say: 'echo4' }).e('lore', 24, 14, { t: 'garten' });

const roomAt = (gx, gy) => RLIST.find(r => gx >= r.cx * 32 && gx < (r.cx + r.cw) * 32 && gy >= r.cy * 18 && gy < (r.cy + r.ch) * 18);
