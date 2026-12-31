# Sanatorium Nachtschatten

Survival-Horror fuers iPad. Seit dem Neubau laeuft das Spiel **im Browser**
(Three.js / WebGL2, Ordner `web/`). Die aeltere Swift-Fassung liegt
unveraendert in `Sources/`, wird aber nicht weitergefuehrt.

## Starten

```
node web-tools/dienst.mjs 8080      # dann http://127.0.0.1:8080 oeffnen
```

Kein Bauschritt, keine Pakete: `web/` ist so, wie es ist, die fertige Seite.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `web/js/haus.js` | **Das ganze Haus als Daten**: Raeume, Waende, Tueren, Fenster, Moebel, Kameras |
| `web/js/teile.js` | Baukasten: ein Bauteil je Funktion (Tresen, Bett, Treppe, Palme ...) |
| `web/js/bau.js`, `netz.js` | macht aus den Daten Geometrie, Kollision und Lichtkarten-Aufteilung |
| `web/js/back.js` | Pathtracer fuer das Licht (laeuft in Node und im Browser) |
| `web/js/welt.js`, `grafik.js` | Raeume laden, Shader, Laterne, Spiegelung, Nachbearbeitung, Roehrenbild |
| `web/js/spiel.js`, `lauf.js`, `gegner.js` | Ablauf, Bewegung, Kamera, Gegner |
| `web/js/geschichte.js` | Gegenstaende, Texte, Stellen, Schloesser, Ziele |
| `web/js/editor.js`, `licht.js`, `licht_arbeiter.js` | Editor und Lichtrechner im Hintergrund |
| `web/js/figur.js`, `web/fig/` | Figuren mit Skelett |
| `web/js/ui.js`, `ton.js` | Oberflaeche, erzeugter Ton |
| `web/licht/` | fertig gebackenes Licht, eine Karte je Raum |
| `web/tex/` | Texturen, erzeugt von `web-tools/texturen.py` |

## Licht

Alle festen Lampen, Fenster und das gestreute Licht sind vorab gerechnet, wie
in alten Zelda- und Resident-Evil-Spielen. Im Spiel kostet eine Lampe deshalb
nichts. Live gerechnet werden nur Laterne, Flackern und Figurenschatten.

Nach jeder Aenderung an `haus.js`, `teile.js`, `stoffe.js` oder Texturen:

```
node web-tools/backen.mjs                 # nur Raeume, deren Daten sich geaendert haben
node web-tools/backen.mjs --alle          # alles (nach Aenderung an Bauteil oder Stoff)
```

## Pruefen

```
node web-tools/pruef_haus.mjs             # Raeume, Oeffnungen, Becken
node web-tools/pruef_teile.mjs            # jedes Bauteil baut sauber
node web-tools/pruef_seiten.mjs           # keine unsichtbaren Rueckseiten
node web-tools/pruef_licht.mjs            # Licht passt zum Raum
node web-tools/pruef_wege.mjs             # alles erreichbar, jede Tuer begehbar
node web-tools/pruef_kameras.mjs          # Figur ueberall im Bild
node web-tools/pruef_stellen.mjs          # jede Stelle ist zu sehen
node web-tools/pruef_tueren.mjs            # jede Tuer begehbar, Fluegel verdeckt nichts
node web-tools/pruef_editor.mjs           # Editor mit echten Eingaben
node web-tools/pruef_bedienung.mjs        # Stick, Knopfgroessen, fuenf Bildschirme
sh   web-tools/durchspielen_viele.sh      # ein Programm spielt das Spiel sechsmal durch
```

Fast alle kennen `--fehler`: Dann wird absichtlich etwas kaputt gemacht, und
die Pruefung muss anschlagen.
