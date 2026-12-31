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
| `web/js/figur.js`, `web/fig/` | Figuren mit Skelett, Bewegungen aus Aufnahmen |
| `web/js/daten_modelle.js` | Moebel und Requisiten aus Scans, erzeugt von `web-tools/modelle.py` |
| `web/js/ui.js`, `ton.js` | Oberflaeche, erzeugter Ton |
| `web/licht/` | fertig gebackenes Licht, eine Karte je Raum |
| `web/tex/` | Texturen: aus Fotoscans (`web-tools/scans.py`), gerechnet (`texturen.py`), zu den Moebeln (`m_*`, `modelle.py`) |

## Licht

Alle festen Lampen, Fenster und das gestreute Licht sind vorab gerechnet, wie
in alten Zelda- und Resident-Evil-Spielen. Im Spiel kostet eine Lampe deshalb
nichts. Live gerechnet werden nur Laterne, Flackern und Figurenschatten.

Nach jeder Aenderung an `haus.js`, `teile.js`, `stoffe.js` oder Texturen:

```
node web-tools/backen.mjs                 # nur Raeume, deren Daten sich geaendert haben
node web-tools/backen.mjs --alle          # alles (nach Aenderung an Bauteil oder Stoff)
```

## Vorlagen und Herkunft

Alles in `web/` ist fertig; diese Werkzeuge braucht nur, wer etwas davon neu
bauen will. Sie laden ihre Vorlagen nach `~/.cache/`.

| Werkzeug | baut | Vorlage | Lizenz |
|---|---|---|---|
| `web-tools/scans.py [name]` | Oberflaechen, Anderswelt, Blut und Schmutz | [Poly Haven](https://polyhaven.com) (laedt selbst) | CC0 |
| `web-tools/modelle.py [name]` | Moebel und Requisiten; braucht `pip install bpy` | Poly Haven (laedt selbst) | CC0 |
| `web-tools/texturen.py [name]` | Gemaelde, Buecher, Marmor, Messing, Kohle, Wald, Regen | gerechnet | - |
| `web-tools/koerper.py [name]` | Figuren; Aussehen in `koerper_figuren.py` | [MakeHuman](https://github.com/makehumancommunity/makehuman) nach `~/.cache/koerper/makehuman-master`, [Kleiderpakete](https://static.makehumancommunity.org/assets/assetpacks.html) (`*_cc0.zip`) nach `~/.cache/koerper/p_<paket>` | CC0 |
| `web-tools/bewegung.py` | `web/fig/bewegung.bin` | [100STYLE](https://zenodo.org/records/8127870) (Schleichen, Hinken, Gegner) und [CMU](http://mocap.cs.cmu.edu) (Gehen, Laufen, Handlungen) nach `~/.cache/bewegung` | CC BY 4.0 / frei |

**100STYLE verlangt Namensnennung:** Ian Mason, Sebastian Starke, Taku Komura:
"Real-Time Style Modelling of Human Locomotion via Feature-Wise Transformations
and Local Motion Phases" (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
hier auf andere Koerper uebertragen und gekuerzt. Im Spiel steht das unter
Einstellungen > Herkunft; der Eintrag muss bleiben.

In den Kleiderpaketen tragen einzelne Dateien trotz des Namens `_cc0` noch
"AGPL3" im Kopf der `.mhclo`. Solche nicht verwenden.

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
node web-tools/pruef_bilder.mjs           # Raum erst zeigen, wenn seine Bilder da sind; Grafikspeicher begrenzt
node web-tools/pruef_editor.mjs           # Editor mit echten Eingaben
node web-tools/pruef_bedienung.mjs        # Stick, Knopfgroessen, fuenf Bildschirme
sh   web-tools/durchspielen_viele.sh      # ein Programm spielt das Spiel sechsmal durch
```

Fast alle kennen `--fehler`: Dann wird absichtlich etwas kaputt gemacht, und
die Pruefung muss anschlagen.
