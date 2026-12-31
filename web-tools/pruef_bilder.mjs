// Sind beim Betreten eines Raums alle seine Bilder da (sonst stehen Waende schwarz), und bleibt der Bildspeicher unter der Grenze?
// Jedes Bild kommt absichtlich verspaetet an.   node web-tools/pruef_bilder.mjs [--fehler]   (--fehler betritt die Raeume, ohne zu warten, und lueftet nicht)
import { auf } from './spiel_test.mjs'; const { p, fehler, zu } = await auf(), probe = process.argv.includes('--fehler');
await p.route('**/tex/*', async r => { await new Promise(ok => setTimeout(ok, 120)); await r.continue(); });
const L = await p.evaluate(async probe => {
  const { lueften } = await import('./js/grafik.js'), w = spiel.welt, aus = [], GRENZE = 260; spiel.schnell = true; await spiel.probe('halle', 0, 0, 8, 0); let n = 0, spitze = 0, ohne = 0;
  for (const id of Object.keys(spiel.haus.raeume)) {
    const q = spiel.haus.raeume[id], R = w.raum(id); if (!probe) await R.warte; let fehlt = new Set();
    R.gruppe.traverse(o => { const U = o.material?.uniforms; for (const k of ['map', 'nmap']) { const t = U?.[k]?.value; if (t?.versprechen) { n++; if (!t.image) fehlt.add(o.userData.stoff + '.' + k); } } }); if (fehlt.size) aus.push(`${id}: ${fehlt.size} Bilder fehlen beim Betreten, z.B. ${[...fehlt].slice(0, 3).join(' ')}`);
    spiel.versetz((q.x0 + q.x1) / 2, q.y, (q.z0 + q.z1) / 2, 0); spiel.betrete(id, true); for (let i = 0; i < 2; i++) { spiel.schritt(1 / 30); spiel.zeige(1 / 30); }
    ohne = Math.max(ohne, lueften(1e12) / 1e6); if (!probe) lueften(GRENZE * 1e6, 0); const b = lueften(1e12) / 1e6; spitze = Math.max(spitze, b); if (b > GRENZE) aus.push(`${id}: ${b | 0} MB Bilder im Grafikspeicher, Grenze ${GRENZE}`);
  } 
  // Tuer ohne Filmsequenz: sie darf erst aufgehen, wenn der Raum dahinter fertig ist
  spiel.schnell = false; spiel.bosskampf = false; spiel.opt.tuer = 'aus'; let zufrueh = 0, zu = 0, T = 0; for (const t of w.tueren.filter(t => t.o.b && t.schloss !== 'nie').slice(0, 6)) { const von = t.o.a, nach = t.o.b; spiel.raum = von; spiel.z.tueren[t.id] = 1; t.ziel = 0; const R = w.baue(nach); if (probe) R.fertig = true; T++; spiel.tuere(t); if (t.ziel && !R.licht) zufrueh++; await R.warte; await 0; if (!t.ziel) zu++; t.ziel = 0; }
  if (zufrueh) aus.push(`${zufrueh} von ${T} Tueren gehen auf, bevor der Raum dahinter fertig ist`); if (zu) aus.push(`${zu} von ${T} Tueren bleiben zu`);
  return { n, aus, spitze: spitze | 0, ohne: ohne | 0, T }; }, probe);
for (const t of L.aus) console.log('!!', t); console.log(`${L.n} Bilder in Raeumen und ${L.T} Tueren geprueft, hoechstens ${L.spitze} MB:`, L.aus.length ? L.aus.length + ' schlecht' : 'alle da, Speicher unter der Grenze', fehler.length ? fehler.length + ' Meldungen' : ''); await zu(); process.exit(L.aus.length || fehler.length ? 1 : 0);
