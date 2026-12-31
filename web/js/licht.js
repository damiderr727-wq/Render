// Lichtwerk: Auftraege an den Hintergrundrechner, erst grob (sofort zu sehen), dann fein; Ergebnisse bleiben im Geraet gespeichert.
import { raumhash } from './bau.js';
const STAND = 1, GROB = 4, FEIN = 28;
const db = () => new Promise(ok => { try { const q = indexedDB.open('nachtschatten_licht', 1); q.onupgradeneeded = () => q.result.createObjectStore('l'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } });
export class Lichtwerk {
  constructor(welt) { this.w = welt; this.q = []; this.jetzt = null; this.bei = null; this.speicher = db(); }
  key(id, h) { return `${STAND}:${id}:${h}`; }
  async hol(id, h) { const d = await this.speicher; if (!d) return null; return new Promise(ok => { try { const q = d.transaction('l').objectStore('l').get(this.key(id, h)); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch { ok(null); } }); }
  async leg(id, h, e) { const d = await this.speicher; if (!d) return; try { const s = d.transaction('l', 'readwrite').objectStore('l'), pre = `${STAND}:${id}:`, q = s.getAllKeys(); q.onsuccess = () => { const alt = q.result.filter(k => k.startsWith(pre)); if (alt.length > 3) s.delete(alt[0]); s.put(e, this.key(id, h)); }; } catch { /* Speicher voll: dann eben beim naechsten Mal neu rechnen */ } }
  /** Raum neu belichten lassen; ein laufender Auftrag fuer denselben Raum ist damit hinfaellig */
  async auftrag(id) { const h = raumhash(this.w.haus, id); if (this.jetzt && this.jetzt.id === id) { if (this.jetzt.h === h) return; this.abbruch(); } this.q = this.q.filter(a => a.id !== id); const da = await this.hol(id, h); if (da) { this.w.uebernimm(id, h, da, true); this.meld(); return; } if (this.q.some(a => a.id === id)) return; this.q.unshift({ id, h, spp: GROB }); this.los(); }
  abbruch() { if (this.a) this.a.terminate(); this.a = null; this.jetzt = null; }
  meld(f = 0) { this.bei && this.bei(this.jetzt ? { id: this.jetzt.id, f, fein: this.jetzt.spp === FEIN, rest: this.q.length } : null); }
  los() { if (this.jetzt || !this.q.length) return this.meld(); const j = this.jetzt = this.q.shift(); if (raumhash(this.w.haus, j.id) !== j.h) { this.jetzt = null; return this.los(); } if (!this.a) { this.a = new Worker(new URL('./licht_arbeiter.js', import.meta.url), { type: 'module' }); this.a.onmessage = m => this.da(m.data); this.a.onerror = e => { console.warn('Lichtrechner:', e.message); this.abbruch(); }; } const o = this.w.haus; this.a.postMessage({ haus: { raeume: { [j.id]: o.raeume[j.id], ...Object.fromEntries(o.oeffnungen.filter(q => q.a === j.id || q.b === j.id).flatMap(q => [q.a, q.b]).filter(Boolean).map(k => [k, k === j.id ? o.raeume[k] : { ...o.raeume[k], teile: [] }])) }, oeffnungen: o.oeffnungen }, id: j.id, h: j.h, spp: j.spp }); this.meld(); }
  da(m) { const j = this.jetzt; if (!j || m.id !== j.id || m.h !== j.h) return; if (m.f !== undefined) return this.meld(m.f); this.jetzt = null; if (m.fehler) { console.warn('Lichtrechner:', m.id, m.fehler); return this.los(); } if (raumhash(this.w.haus, m.id) === m.h) { this.w.uebernimm(m.id, m.h, m.e, true); if (m.spp === FEIN) this.leg(m.id, m.h, m.e); else this.q.push({ id: m.id, h: m.h, spp: FEIN }); } this.los(); }
  get frei() { return !this.jetzt && !this.q.length; }
}
