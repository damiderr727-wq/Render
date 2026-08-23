"""
Konzeptblatt fuer Cadence - noch NICHT im Spiel.

Dritter Anlauf, und diesmal mit einem anderen Werkzeug.

Die beiden ersten Entwuerfe waren aus Formeln gebaut: Ellipsen fuer den
Kopf, Bezierstriche fuer die Glieder, ein Kegel fuer den Mantel. Auf
dreissig Pixel Hoehe geht das nicht auf. Zwei ueberlappende Ellipsen
sind dort keine zwei Formen mehr, sondern ein Klecks, und was als Kopf
mit Schnauze gedacht war, wurde ein Keil. Deshalb kamen alle Vorwuerfe
zu Recht: Dorito mit Kopf, keine Beine, Maske statt Gesicht.

Bei dieser Groesse zaehlt jeder einzelne Pixel, also wird jeder einzelne
Pixel gesetzt. Die Figur steht unten als RASTER - eine Zeichnung, kein
Rechenergebnis. Die Animation verformt spaeter dieses Raster; die
Gestalt selbst bleibt, was sie ist.

    python3 Tools/konzept_cadence.py
"""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image

from pixelkit import Canvas, Rng, hexc, mix, shade, hash01

OUT = Path(__file__).resolve().parent.parent / "vorschau" / "konzept_cadence.png"


# --------------------------------------------------------------- Paletten
#
# Der Kontrast liegt zwischen FELL und KITTEL, und er liegt im Wert:
# helles Fell, dunkler Kittel. Damit steht der Kopf immer vorn, egal
# welche Farbe die Kleidung hat.
PALETTEN = {
    "A  Kristall": dict(
        F=hexc("#b6d4ca"), H=hexc("#f4fffb"), L=hexc("#7d9f99"),
        K=hexc("#173c44"), P=hexc("#3d8286"), Q=hexc("#0e2830"), M=hexc("#07141a"),
        g=hexc("#8a5a3c"), s=hexc("#5fd6b4"), o=hexc("#e6a8c4"),
        n=hexc("#c9bda0"), E=hexc("#12181c"), G=hexc("#ff7ad0"),
        k=hexc("#bff3ff"), K2=hexc("#6fb8cc"), W=hexc("#f2fffb")),
    "B  Rotmantel": dict(
        F=hexc("#dcc4a8"), H=hexc("#fff6e8"), L=hexc("#9a8270"),
        K=hexc("#8e1f28"), P=hexc("#cf4a44"), Q=hexc("#5e131c"), M=hexc("#33090f"),
        g=hexc("#3a2418"), s=hexc("#ffb070"), o=hexc("#e09088"),
        n=hexc("#d8c49c"), E=hexc("#241014"), G=hexc("#ffd76a"),
        k=hexc("#ffe6c0"), K2=hexc("#c08a58"), W=hexc("#fff4de")),
    "C  Tiefviolett": dict(
        F=hexc("#c2b6da"), H=hexc("#f8f2ff"), L=hexc("#8a80a2"),
        K=hexc("#241a3e"), P=hexc("#5a4a86"), Q=hexc("#171030"), M=hexc("#0b0716"),
        g=hexc("#5a4020"), s=hexc("#b088ff"), o=hexc("#c890c0"),
        n=hexc("#c6b8a4"), E=hexc("#140e24"), G=hexc("#7ce0ff"),
        k=hexc("#cfe0ff"), K2=hexc("#7d8ecf"), W=hexc("#faf4ff")),
}


# ------------------------------------------------------------- Die Figur
#
# Von oben nach unten gelesen:
#
#   n   die Hoerner des Frosches - duenn, geknickt, mit Knoten
#   L o das Ohr, nach hinten gelegt, innen rosa
#   F H der Schaedel mit Schnauze; E das Auge, G der Funke darin
#   g   der Gurt
#   K P M der Kittel: Koerperton, Lichtkante, Schattenrand
#   s   der leuchtende Saum
#   L   die Beine - digitigrad: Knie vor, Sprunggelenk zurueck, Pfote vor
#   k   die Klinge in der vorderen Hand
#
# Die drei Zonen sind bewusst gleich hoch: Kopf, Rumpf, Beine. Genau das
# unterscheidet ein Tier von einem Kegel.
# Das Maedchen im roten Mantel, uebernommen - und dann geaendert.
#
# Fuenf Anlaeufe lang habe ich einen TIERKOPF gebaut: Schnauze, Fell,
# Tiergesicht. Daher kam die Maus, und daher kam sie immer wieder. Die
# Vorlage hat gar keinen Tierkopf. Sie hat eine KAPUZE, und darin ein
# kleines helles Gesicht. Das Tierhafte kommt in dieser Fassung nur
# aus zwei Dingen, die an der Kapuze sitzen: zwei Ohrspitzen im Stoff
# und zwei kleine Rehhoerner darueber.
#
# Und es gibt Tiefe. Der Mantel traegt drei Stufen: M im Ruecken, K im
# Koerper, P an der Lichtkante vorn. Ohne die steht dort eine
# ausgeschnittene Flaeche.
#
#   K P M  Mantel: Koerper, Lichtkante vorn, Schattenruecken
#   F H L  Gesicht
#   W      Haarstraehnen unter der Kapuze
#   E      Augen
#   n      Rehhoerner
#   k K2   das Kristallschwert auf ihrem Ruecken
#   s      Saum
# Die Umrisse des Maedchens im roten Mantel, so genau wie moeglich
# uebernommen - und erst danach geaendert.
#
# Seitenansicht nach rechts. Die Kapuze ist eine Masse mit einer
# Spitze, die nach HINTEN faellt; das Gesicht ist ein kleines helles
# Feld vorn darin. Der Mantel laeuft von der Schulter bis unters Knie
# und wird nach unten breiter, aber nicht zur Glocke.
#
# Vier Stufen, nicht eine - daran lag die Flachheit:
#   P  Lichtkante vorn (die Sonne steht rechts)
#   K  Koerperton
#   Q  Faltenschatten, laeuft senkrecht durch den Stoff
#   M  Ruecken, am dunkelsten
#
# Das Schwert haengt richtig herum: der Griff sitzt oben an der
# Schulter, wo die Hand hinkommt, die Klinge zeigt nach hinten unten.
# Ihre Masse, eins zu eins - und ein paar Pixel obendrauf.
#
# Der Fehler aller bisherigen Entwuerfe war die GROESSE: meine Figur
# mass fuenfundzwanzig Pixel in der Breite bei dreissig Hoehe. Die
# Vorlage ist schmal und kurz - zwanzig hoch, vierzehn breit an der
# weitesten Stelle -, und genau daher kommt ihre Kompaktheit. Eine
# breite Figur wirkt automatisch wie ein Kegel, egal was man
# hineinzeichnet.
#
# Ihre Zonen, abgezaehlt:  Kapuze 8, Mantel 8, Beine 4.
# Obendrauf kommen nur zwei Zeilen Hoerner und die Ohrspitzen.
# Der Fehler, der neun Entwuerfe lang durchlief: es gab keinen KOPF.
#
# Ich habe eine durchgehende Masse von der Kapuze bis zum Saum
# gezeichnet - und dann schwebt das Gesicht mitten in einem Kegel,
# egal wie gut es gezeichnet ist. Bei der Vorlage bricht die
# Silhouette dazwischen ein:
#
#   Kapuze   breit   (elf Pixel)
#   Hals     SCHMAL  (sechs)      <- das ist der ganze Trick
#   Mantel   breit   (siebzehn)
#
# Diese Einschnuerung ist der Unterschied zwischen einer Figur und
# einer Glocke. Sie kostet zwei Zeilen.
# Endlich die Vorlage richtig gelesen.
#
# Zehn Entwuerfe lang habe ich ein kleines Gesichtsfenster in eine
# grosse rote Masse gesetzt. Die Vorlage macht das Gegenteil: die
# HELLE Flaeche ist riesig. Es ist ihr Haar - es rahmt das Gesicht,
# faellt beidseitig herunter und laeuft als Straehne mitten durch den
# Mantel bis unter die Huefte. Der Mantel ist der Rahmen, nicht der
# Koerper.
#
# Damit stimmt endlich auch das Wertgefuege: die grosse helle Flaeche
# in der Mitte, dunkler Stoff drumherum, und die Augen als einzige
# schwarze Punkte darin.
#
#   K P Q M  Mantel: Koerper, Lichtkante, Falte, Ruecken
#   W L      Haar, hell und Schattenseite
#   F        Gesicht (eine Spur waermer als das Haar)
#   E        Augen
#   n        Rehhoerner
#   g k 2    Griff und Klinge des Kristallschwerts
#   s        Saum
# Aus dem vergroesserten Bild Zeile fuer Zeile abgezaehlt.
#
# Was ich zehn Entwuerfe lang falsch hatte, und zwar jedes Mal gleich:
#
#   Die HELLE Flaeche ist die grosse. Haar und Gesicht nehmen die
#   halbe Figur ein; der Mantel ist der Rahmen darum, nicht der
#   Koerper. Ich hatte es immer andersherum - grosse dunkle Masse,
#   kleines Gesichtsfenster - und daher war jeder Versuch ein Kegel
#   mit einem Loch.
#
#   Die AUGEN sind gross. Zwei mal drei Pixel, tiefschwarz, weit
#   auseinander. Keine Punkte.
#
#   Das Haar laeuft als STRAEHNE mitten durch den Mantel bis unter
#   die Huefte. Sie teilt die rote Flaeche und gibt ihr Richtung.
#
# Und dann die drei Zutaten aus der Anmerkung:
#   gruen  - Ohrspitzen in der Kapuze, Rehhoerner darueber
#   lila   - das Kristallschwert links auf dem Ruecken
#   blau   - die Beine unter dem Saum
#
# Drei Sachen, die im letzten Durchgang noch schieflagen und hier
# einzeln behoben sind - sie sind der Grund, warum die Figur wieder
# tierisch aussah:
#
#   SCHNAUZE. Die helle Straehne fing zwischen den Augen an und lief
#   von dort nach unten schmaler werdend. Das ist ein Schnabel, egal
#   wie es gemeint war. Jetzt bricht ein dunkler Kragen (Zeile 16-17)
#   zwischen Gesicht und Rumpf; die helle Bahn im Mantel beginnt erst
#   darunter und ist eine Blende am Kleid, kein Koerperteil.
#
#   HOERNER. Sie waren zwei dicke schwarze Balken und lasen sich als
#   Loecher im Bild. Jetzt duenn, knochenfarben und nach aussen
#   gestellt, mit einer Sprosse - so sitzt ein Rehgeweih.
#
#   OHREN. Die Kapuze war eine glatte Kuppel. Jetzt laeuft sie in zwei
#   Spitzen aus, die sich nach unten verbreitern; die Mulde dazwischen
#   macht sie erst zu Ohren.
#
# Und der Hals: Kapuze achtzehn breit, Hals acht, Schulter achtzehn.
# Ohne diese Einschnuerung bleibt jede Figur eine Glocke.
#
# --------------------------------------------------------------------
# NEUANFANG, und diesmal wirklich einer.
#
# Der Vorwurf traf: "von Grund auf neu" und ich lande wieder bei
# derselben Figur. Stimmt - ich habe zwar jedes Detail umgebaut, aber
# die Anlage nie: frontal, vierundzwanzig Pixel breit, symmetrisch.
# Genau daran lagen alle drei uebrigen Maengel.
#
#   BREITE. Vierundzwanzig frontal heisst zwangslaeufig fette Figur.
#   Die Vorlage ist vierzehn. Diese hier ist an der breitesten Stelle
#   dreizehn, und das ist der Mantelsaum.
#
#   POSE. Ein Jump-and-run wird von der Seite gespielt. Eine frontale
#   Figur muss fuer jede Bewegung gedreht werden und hat weder Vorn
#   noch Hinten. Diese schaut nach rechts: Gesicht an der Vorderkante,
#   Kapuzenzipfel und Ohr nach hinten gelegt, Schwert auf dem Ruecken
#   also LINKS, Mantel schleppt hinterher.
#
#   SYMMETRIE. Zwei gleiche Haelften sind ein Ornament, keine Figur.
#   Hier ist nichts gespiegelt: vorne Licht (P), hinten Schatten (M),
#   vorderes Bein hell, hinteres Bein dunkel.
#
# Die Vorlage steuert die Masse bei - kurze kompakte Gestalt, Kapuze
# fast ein Drittel der Hoehe, Mantel bis unters Knie, Beinchen darunter.
# Von mir kommen nur die drei Zutaten: Ohr in der Kapuze, Rehgeweih,
# Kristallschwert auf dem Ruecken.
#
# Kein Gesichtsvorsprung. Die Kapuzenvorderkante ist die aeusserste
# Linie der Silhouette, das Gesicht liegt DAHINTER. Solange das gilt,
# kann keine Schnauze entstehen, egal was im Gesicht passiert.
BREITE = 18

RUHE = [z.ljust(BREITE, ".") for z in [
    ".........n....n...",   #  0  Geweih: ein Stamm je Seite, nach aussen
    "........nn....nn..",   #  1     mit je einer Sprosse
    "..........n..n....",   #  2
    "..MK......n..n....",   #  3  Ohrspitze hinten, Geweih sitzt auf dem Scheitel
    "..MKK....KnKKnK...",   #  4
    "..MKKKK.KKKKKKP...",   #  5  die Kerbe bei x7 trennt Ohr vom Scheitel
    "..gMKKKKKKKKKKKP..",   #  6  Kapuze geschlossen, Schwertknauf dahinter
    "..gMKKKKKKKKKKKP..",   #  7
    ".ggMKKKKKKWWFFFP..",   #  8  Parierstange; Haar tritt vorn aus
    ".kkMKKKKKWWWFEFP..",   #  9  das Auge - IM Gesicht, nicht an der Kante
    ".2kMKKKKKWWWFEFP..",   # 10
    "2k.MKKKKKWWWFFFP..",   # 11
    "2k.MKKKKKWWWFLFP..",   # 12  Mund, ein Pixel
    "2k.MKKKKKKWWFFP...",   # 13
    "k...MKKKKKWWFP....",   # 14
    "k.......MLWWFP....",   # 15  Hals, sechs breit - der Knick
    "....MQKKKKKKKKP...",   # 16  Schulter
    "...MQQKKKKKKKKP...",   # 17
    "...MQQKKKKKKKKP...",   # 18
    "..MQQKKKQKKKKKP...",   # 19  ab hier eine Faltenbahn im Stoff
    "..MQQKKKQKKKKKP...",   # 20
    ".MQQKKKKQKKKKKP...",   # 21
    ".MQQKKKKQKKKKKP...",   # 22
    "MQQKKKKKQKKKKKP...",   # 23
    "MQQKKKKKQKKKKKP...",   # 24
    "MQsKsKsKsKsKsKP...",   # 25  Saum
    ".....LL...FF......",   # 26  hinteres Bein im Schatten, vorderes im Licht
    ".....LL...FF......",   # 27
    "....LLL...FFF.....",   # 28
]]


# Dieselbe Gestalt, nur liegt das Gesicht im Kapuzenschatten: das Haar
# bleibt hell, die Gesichtsflaeche faellt zurueck, und das Auge glueht
# als Einziges heraus.
MYSTISCH = list(RUHE)
for _i, _z in {
    8:  ".ggMKKKKKKWWLLLP..",
    9:  ".kkMKKKKKWWWLGLP..",
    10: ".2kMKKKKKWWWLGLP..",
    11: "2k.MKKKKKWWWLLLP..",
    12: "2k.MKKKKKWWWLLLP..",
    13: "2k.MKKKKKKWWLLP...",
}.items():
    MYSTISCH[_i] = _z.ljust(BREITE, ".")

def raster(p: dict, gitter: list[str], *, spiegeln: bool = False) -> Canvas:
    """Setzt ein Zeichenraster in Pixel um. "2" ist die zweite
    Klingenstufe - eine Klinge aus einer Farbe ist ein Strich."""
    h = len(gitter)
    w = max(len(z) for z in gitter)
    c = Canvas(w, h)
    for y, zeile in enumerate(gitter):
        for x, ch in enumerate(zeile):
            if ch == ".":
                continue
            col = p.get("K2") if ch == "2" else p.get(ch)
            if col is None:
                continue
            c.set(w - 1 - x if spiegeln else x, y, col)
    return c


def verformt(p: dict, *, phase: float = 0.0, schritt: float | None = None,
             heben: float = 0.0, neigung: float = 0.0) -> Canvas:
    """
    Dasselbe Raster, aber lebendig.

    Die Figur wird nicht neu gezeichnet, sondern zeilenweise verschoben:
    oben mehr als unten (Neigung), der Kopf hebt und senkt sich (Atem),
    und die Beine bekommen ihren Schritt. Das ist die billigste ehrliche
    Animation, die es gibt - und bei dieser Groesse die einzige, die die
    Zeichnung nicht zerstoert.
    """
    basis = raster(p, RUHE)
    c = Canvas(basis.w + 6, basis.h + 4)
    atem = 1 if math.sin(phase) > 0.4 else 0
    takt = math.sin(schritt) if schritt is not None else 0.0

    for y in range(basis.h):
        t = 1 - y / basis.h                      # 1 oben .. 0 unten
        versatz = int(neigung * t * 2.6)
        # Der Oberkoerper atmet: alles oberhalb der Huefte eine Zeile hoch.
        hoch = atem if y < 26 else 0
        # Die Beine schreiten: die unteren Zeilen wandern gegenlaeufig.
        if y >= 26 and schritt is not None:
            versatz += int(takt * 2.0 * ((y - 25) / 3))
        for x in range(basis.w):
            px = basis.get(x, y)
            if px[3]:
                c.set(x + 3 + versatz, y + 2 - hoch - int(heben), px)
    return c


# ------------------------------------------------------------ Der Schlag
#
# Der Frosch macht es vor: die Zunge faehrt hinaus, kruemmt sich, und die
# Kruemmung nimmt ueber den Weg ZU. Eine gleichmaessige Kurve ist ein
# Rad; eine zunehmende ist ein Peitschenschlag. Dazu die Klinge vorneweg
# und ein Band dahinter, das nach hinten ausfranst.

def schlag(p: dict, t: float, *, breite: int = 40, hoehe: int = 30) -> Canvas:
    c = Canvas(breite, hoehe)
    rng = Rng(int(t * 97) + 3)
    kern = mix(p["k"], (255, 255, 255, 255), 0.65)
    saum = p["G"]

    ax, ay = 5, hoehe // 2 + 5

    def punkt(u: float):
        # Von unten vorn ueber vorn nach oben vorn - eine Sichel, die
        # sich zur Spitze hin enger zieht.
        a = -1.05 + u * 2.35
        r = 13.0 * (1 - 0.26 * u ** 1.6)
        return ax + math.cos(a) * r * 1.28, ay - math.sin(a) * r * 0.95

    schleppe = 0.52
    u0 = max(0.0, t - schleppe)
    if t - u0 < 0.05:
        return c

    n = 90
    for i in range(n + 1):
        s = i / n
        u = u0 + (t - u0) * s
        x, y = punkt(u)
        # Linsenprofil: an beiden Enden null, in der Mitte am dicksten.
        dicke = 2.5 * math.sin(math.pi * s) ** 0.55
        if dicke < 0.4:
            continue
        if s < 0.28 and hash01(int(x), int(y)) < (0.28 - s) / 0.28 * 0.8:
            continue
        for j in range(-int(dicke), int(dicke) + 1):
            e = abs(j) / max(0.4, dicke)
            col = kern if e < 0.40 else saum
            c.blend(int(x), int(y) + j,
                    (col[0], col[1], col[2], int(250 * (0.4 + 0.6 * s))))

    # Die Klinge an der Spitze - sie schneidet, das Band ist ihre Spur.
    sx, sy = punkt(t)
    vx, vy = punkt(min(1.0, t + 0.04))
    a = math.atan2(vy - sy, vx - sx)
    for i in range(10):
        u = i / 9
        x = sx + math.cos(a + u * 0.45) * u * 8
        y = sy + math.sin(a + u * 0.45) * u * 8
        hw = 1.4 * (1 - u) ** 0.45 + 0.3
        for dy in range(-int(hw), int(hw) + 1):
            c.set(int(x), int(y) + dy,
                  p["k"] if abs(dy) < hw * 0.7 else kern)

    for _ in range(10):
        u = u0 + (t - u0) * rng.next()
        x, y = punkt(u)
        c.blend(int(x + rng.range(-3, 3)), int(y + rng.range(-3, 3)),
                (255, 255, 255, rng.int(80, 190)))
    return c


# ------------------------------------------------------------- Das Blatt

def blatt() -> Image.Image:
    S = 8
    grund = (26, 24, 34, 255)
    zw, zh = 36 * S, 40 * S
    img = Image.new("RGBA", (5 * zw + 40, 3 * zh + 40), grund)

    def setze(canvas: Canvas, sp: int, ze: int, dx: int = 0, dy: int = 0,
              gross: int = 1) -> None:
        b = canvas.to_image().resize((canvas.w * S * gross, canvas.h * S * gross),
                                     Image.NEAREST)
        img.alpha_composite(b, (20 + sp * zw + dx, 20 + ze * zh + dy))

    A = PALETTEN["A  Kristall"]

    # Zeile 0: die offene Fassung, Zeile 1 die verschattete - beide in
    # allen drei Paletten. Rechts daneben Spiegelung und Silhouette.
    for i, name in enumerate(PALETTEN):
        setze(raster(PALETTEN[name], RUHE), i, 0)
        setze(raster(PALETTEN[name], MYSTISCH), i, 1)
    setze(raster(A, RUHE, spiegeln=True), 3, 0)
    setze(raster(A, MYSTISCH, spiegeln=True), 3, 1)
    sil = raster(A, RUHE)
    for y in range(sil.h):
        for x in range(sil.w):
            if sil.get(x, y)[3]:
                sil.set(x, y, (0, 0, 0, 255))
    setze(sil, 4, 0)

    # Zeile 2: der Schlag in drei Stufen, dann der Kopf gross.
    for i, s in enumerate((0.34, 0.62, 0.95)):
        setze(verformt(A, phase=1.0, neigung=1.6), i, 2)
        h = schlag(A, s)
        b = h.to_image().resize((h.w * S, h.h * S), Image.NEAREST)
        img.alpha_composite(b, (20 + i * zw + 8 * S, 20 + 2 * zh + 3 * S))

    kopf = Canvas(18, 17)
    voll = raster(A, RUHE)
    for y in range(17):
        for x in range(18):
            kopf.set(x, y, voll.get(x, y))
    setze(kopf, 3, 2, gross=2)

    return img


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    blatt().save(OUT)
    print(OUT)
