# Arbeitsweise in diesem Projekt

## Berichten

**Am Ende jeder Antwort kurz auflisten, welche Dateien sich geaendert haben** -
getrennt nach geaendert / neu / geloescht, mit einem Halbsatz wozu.

Antworten auf Deutsch, direkt, ohne Beschoenigen. Fehler benennen. Nicht raten -
messen oder fragen.

## Zwei Fassungen

Das Spiel ist die **Web-Fassung in `web/`** (Three.js, laeuft im iPad-Browser).
`Sources/` ist die alte Swift-Fassung und bleibt unveraendert liegen, solange
niemand ausdruecklich etwas daran will.

## Nach jeder Aenderung an der Web-Fassung

Sie laesst sich hier ausfuehren - also ausfuehren, Bilder ansehen, messen.
Pruefungen und Aufrufe stehen in der `README.md`; mindestens die betroffenen
laufen lassen, vor dem Push alle samt `web-tools/durchspielen_viele.sh`.

- Haus, Bauteil, Stoff oder Textur geaendert: Licht neu backen
  (`web-tools/backen.mjs`, bei Bauteil/Stoff/Textur mit `--alle`). Der
  Pruefwert eines Raums erkennt nur geaenderte **Hausdaten**.
- Neue Pruefregel: mit `--fehler` gegenpruefen. Eine Pruefung, die nicht
  scheitern kann, ist wertlos.
- Nie einen `//`-Kommentar mitten in eine lange Zeile setzen. Das hat schon
  dreimal den Rest der Zeile verschluckt.
- Geloeschte Dinge in den Hausdaten bekommen `weg: 1`. Herausschneiden
  verschiebt den Zufall aller folgenden Teile.

## Nur fuer die alte Swift-Fassung

In dieser Umgebung gibt es **kein swiftc**. Die Pruefwerkzeuge sind der einzige
Ersatz:

```
python3 tools/pruefsuite.py Sources     # zehn statische Fehlerklassen
python3 tools/treppe_messen.py          # Treppenhaus begehbar?
python3 tools/kamera_zonen.py           # klemmen Kamerazonen?
python3 tools/kosten_zaehlen.py         # Lichter, Flaechen, Partikel
python3 tools/geometrie_pruefen.py      # doppelte Waende, Fenster in der Wand
```

Ehrlich dazusagen, dass nicht kompiliert wurde.

## Code

- Nur Swift: Strings **ASCII-only**, keine Umlaute - Swift Playgrounds verschluckt
  sich daran. Also "Taefelung", nicht "Täfelung".
- Kommentare, Toasts, Raumnamen, UI auf Deutsch.
- Kleine, exakt verankerte Aenderungen. In diesem Projekt wurden schon dreimal
  Funktionen zerstoert, weil ueber Blockgrenzen hinweg ersetzt wurde.
- Keine zwei konkurrierenden Bauer fuer dieselbe Sache stehen lassen. Genau so
  entstand das kaputte Treppenhaus.

## Die teuren Fallen (Swift)

Ausfuehrlich in `docs/UEBERGABE_Claude_Code.md`. Die drei, die am meisten
Zeit gekostet haben:

1. **SceneKit-Lichtskala ist 1000**, nicht 1. `intensity = 240` sind 24 %.
2. **Helligkeit = Albedo x Licht.** (gilt auch im Web) Eine Textur mit 21 % Mittelwert wird nie
   hell, egal wie stark die Lampe ist. Erst die Textur messen, dann am Licht
   drehen.
3. **`hits()` blendet eine Sperre erst aus, wenn `y1 < y + 0.15`.** Ein
   Fuellkoerper, der bis zur Trittflaeche reicht, sperrt den Lauf, auf dem man
   steht. Daran war das Treppenhaus zweimal unpassierbar.
