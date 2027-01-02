# RESONANZ, Web-Fassung

Neu gebaut, ohne Abhaengigkeiten und ohne Build: `index.html` im Browser oeffnen.

- `js/phys.js` Bewegung, `js/world.js` die 26 Raeume, `js/game.js` Ablauf und Bild
- `js/enemies.js`, `js/bosses.js` Gegner, `js/sprites.js` ihre Pixel
- `js/audio.js` erzeugt Musik (Bach, `js/scores.js`) und Geraeusche im Browser

Pruefen:

- `node tools/check.js` laeuft die ganze Welt mit der echten Physik ab (erreichbar? Sackgassen?)
- `node tools/play.js <ablauf.js> <ordner>` spielt einen Ablauf in Chromium und macht Bilder
