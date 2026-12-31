// Hintergrundrechner: backt das Licht eines Raums, waehrend das Spiel weiterlaeuft.
import { baueRaum } from './bau.js'; import { backe } from './back.js';
onmessage = ({ data: { haus, id, h, spp } }) => { try { const m = baueRaum(haus, id); let z = 0; const e = backe(m, haus.raeume[id], { spp, vspp: spp, melde: f => { const t = performance.now(); if (t - z > 150) { z = t; postMessage({ id, h, f }); } } }); postMessage({ id, h, spp, e }, [e.bild.buffer, e.sonden.d.buffer]); } catch (x) { postMessage({ id, h, fehler: String(x && x.message || x) }); } };
