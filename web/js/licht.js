// Lichtwerk: Auftraege an den Hintergrundrechner, erst grob (sofort zu sehen), dann fein; Ergebnisse bleiben im Geraet gespeichert.
import { raumhash } from './bau.js';
const STAND = 1, GROB = 4, FEIN = 28;
const db = () => new Promise(ok => { try { const q = indexedDB.open('nachtschatten_licht', 1); q.onupgradeneeded = () => q.result.createObjectStore('l'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } });
export class Lichtwerk {
  constructor(welt) { this.w = welt; this.q = []; this.bei = null; this.platz = Array.from({ length: (navigator.hardwareConcurrency || 2) > 3 ? 2 : 1 }, () => ({ a: null, j: null, f: 0 })); this.speicher = db(); }
  key(id, h) { return `${STAND}:${id}:${h}`; }
  async hol(id, h) { const d = await this.speicher; if (!d) return null; return new Promise(ok => { try { const q = d.transaction('l').objectStore('l').get(this.key(id, h)); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch { ok(null); } }); }
  async leg(id, h, e) { const d = await this.speicher; if (!d) return; try { const s = d.transaction('l', 'readwrite').objectStore('l'), pre = `${STAND}:${id}:`, q = s.getAllKeys(); q.onsuccess = () => { const alt = q.result.filter(k => k.startsWith(pre)); if (alt.length > 3) s.delete(alt[0]); s.put(e, this.key(id, h)); }; } catch { /* Speicher voll: dann eben beim naechsten Mal neu rechnen */ } }
  /** Raum neu belichten lassen; ein laufender Auftrag fuer denselben Raum ist damit hinfaellig */
  async auftrag(id) { const h = raumhash(this.w.haus, id), l = this.platz.find(p => p.j && p.j.id === id); if (l) { if (l.j.h === h) return; this.leer(l); } this.q = this.q.filter(a => a.id !== id); const da = await this.hol(id, h); if (da) { this.w.uebernimm(id, h, da, true); this.meld(); return; } if (this.q.some(a => a.id === id) || this.platz.some(p => p.j && p.j.id === id && p.j.h === h)) return; this.q.unshift({ id, h, spp: GROB }); this.los(); }
  leer(p) { if (p.a) p.a.terminate(); p.a = p.j = null; }
  abbruch() { this.q = []; for (const p of this.platz) this.leer(p); this.meld(); }
  meld() { const p = this.platz.filter(p => p.j).sort((a, b) => a.j.spp - b.j.spp)[0]; this.bei && this.bei(p ? { id: p.j.id, f: p.f, fein: p.j.spp === FEIN, rest: this.q.length } : null); }
  /** freie Rechner beschaeftigen: grobe Auftraege immer vor feinen */
  los() { for (const p of this.platz) while (!p.j && this.q.length) { this.q.sort((a, b) => a.spp - b.spp); const j = this.q.shift(), o = this.w.haus; if (!o.raeume[j.id] || raumhash(o, j.id) !== j.h) continue; if (!p.a) { p.a = new Worker(new URL('./licht_arbeiter.js', import.meta.url), { type: 'module' }); p.a.onmessage = m => this.da(p, m.data); p.a.onerror = e => { console.warn('Lichtrechner:', e.message); this.leer(p); }; } p.j = j; p.f = 0; const nah = {}; for (const q of o.oeffnungen) if (q.a === j.id || q.b === j.id) for (const k of [q.a, q.b]) if (k && k !== j.id) nah[k] = { ...o.raeume[k], teile: [] }; p.a.postMessage({ haus: { raeume: { ...nah, [j.id]: o.raeume[j.id] }, oeffnungen: o.oeffnungen }, id: j.id, h: j.h, spp: j.spp }); } this.meld(); }
  da(p, m) { const j = p.j; if (!j || m.id !== j.id || m.h !== j.h) return; if (m.f !== undefined) { p.f = m.f; return this.meld(); } p.j = null; if (m.fehler) console.warn('Lichtrechner:', m.id, m.fehler); else if (this.w.haus.raeume[m.id] && raumhash(this.w.haus, m.id) === m.h) { this.w.uebernimm(m.id, m.h, m.e, true); if (m.spp === FEIN) this.leg(m.id, m.h, m.e); else this.q.push({ id: m.id, h: m.h, spp: FEIN }); } this.los(); }
  get frei() { return !this.q.length && this.platz.every(p => !p.j); }
}
