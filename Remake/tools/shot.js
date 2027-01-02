// node tools/shot.js <seite.html> <ziel.png> [w h dpr]  - Standbild einer Probe-Seite
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const [, , f, out, w = 1200, h = 800, d = 1] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +d });
  p.on('console', m => console.log(m.text())); p.on('pageerror', e => console.log('FEHLER', e.stack));
  await p.goto('file://' + path.resolve(f)); await p.waitForTimeout(600); await p.screenshot({ path: out }); await b.close();
})();
