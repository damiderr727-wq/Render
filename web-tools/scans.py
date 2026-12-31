#!/usr/bin/env python3
"""Texturen aus Fotoscans (Poly Haven, CC0) nach web/tex/, verwittert und auf das Haus abgestimmt.

Laedt die Vorlagen bei Bedarf nach ~/.cache/scans und mischt sie mit den Mustern aus texturen.py.
Je Material wie dort:  <name>.jpg Farbe,  <name>_n.jpg  RG = Normale, B = Rauheit.
Namen mit a_ sind die Stoffe der Anderswelt.

Aufruf: python3 web-tools/scans.py [name ...]
"""
import json, os, sys, urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import texturen as T
from texturen import fbm, glatt, blur, rgb, worley, risse

LAGER = os.path.expanduser('~/.cache/scans'); os.makedirs(LAGER, exist_ok=True)
MINI = {}
def hol(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
def lager(n, k, s):
    q = f'{LAGER}/{n}_{s}.jpg'
    if not os.path.exists(q):
        p = f'{LAGER}/{n}.json'
        if not os.path.exists(p): open(p, 'wb').write(hol(f'https://api.polyhaven.com/files/{n}'))
        d = json.load(open(p))
        if k not in d: return None
        open(q, 'wb').write(hol(d[k]['1k']['jpg']['url']))
    return q
class Scan:
    """c sRGB 0..1, n Normale (x, y, z), r Rauheit, a Verschattung. dreh: Vierteldrehungen gegen den Uhrzeiger"""
    def __init__(s, n, N=1024, dreh=0):
        def b(k, e, m):
            q = lager(n, k, e)
            if not q: return None
            i = Image.open(q).convert(m)
            if i.size != (N, N): i = i.resize((N, N), Image.LANCZOS)
            return np.rot90(np.asarray(i, dtype=np.float32) / 255., dreh)
        s.c = b('Diffuse', 'diff', 'RGB'); v = b('nor_gl', 'nor', 'RGB') * 2 - 1
        for _ in range(dreh % 4): v = np.stack([-v[..., 1], v[..., 0], v[..., 2]], -1)
        s.n = v; s.r = b('Rough', 'rau', 'L'); s.a = b('AO', 'ao', 'L')
        if s.r is None: s.r = np.full((N, N), .7, np.float32)
        if s.a is None: s.a = np.ones((N, N), np.float32)
        s.l = s.c @ np.array([.3, .59, .11], np.float32)
def misch(a, b, t): t = np.asarray(t); return a * (1 - t[..., None]) + b * t[..., None] if a.ndim == 3 else a * (1 - t) + b * t
def rel(l, k=1., s=None):
    """Helligkeitsverlauf um 1; s: grosse Flecken unterhalb von s Bildpunkten herausrechnen"""
    m = blur(l, s) if s else l.mean(); return np.clip(l / np.maximum(m, .02), .05, 3) ** k
def grau(c, t): l = (c @ np.array([.3, .59, .11]))[..., None]; return c * (1 - t) + l * t
def ton(c, h, t=1.): z = rgb(h); m = c.reshape(-1, 3).mean(0); return c * (1 - t) + np.clip(c * (z / np.maximum(m, .02)), 0, 1) * t
def kontrast(c, k): m = c.mean((0, 1)); return np.clip(m * np.clip(c / m, .001, 9) ** k, 0, 1)
def sichern(name, c, n, r, a=None, q=84, relief=1.):
    if a is not None: c = c * (.35 + .65 * a)[..., None]
    c = np.clip(c, 0, 1); n = n * [relief, relief, 1]; n = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-5)
    Image.fromarray((c * 255 + .5).astype(np.uint8)).save(f'{T.AUS}/{name}.jpg', quality=q)
    o = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(r, .04, 1)], -1)
    Image.fromarray((o * 255 + .5).astype(np.uint8)).save(f'{T.AUS}/{name}_n.jpg', quality=84, subsampling=0)
    lin = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); f = [round(float(v), 4) for v in lin.reshape(-1, 3).mean(0)]
    print(f'{name:14s} {c.shape[0]}  Albedo {np.mean(f):.3f}'); return {name: f}
def plus(n, h, st): m = T.normale(h * h.shape[0] / 512., st); return np.stack([n[..., 0] + m[..., 0], n[..., 1] + m[..., 1], n[..., 2]], -1)
def laeufe(N, seed, n=40, lang=.5):
    """Laufspuren von oben nach unten"""
    a = fbm(N, 48, 2, seed, fy=1); b = fbm(N, 4, 4, seed + 1, fy=3); return glatt(.62, .95, a) * glatt(.4, .8, b)

def damast(N):
    """Ranken aus einem gewebten Jacquard, senkrecht gestellt: Muster 0..1"""
    l = blur(Scan('floral_jacquard', N, 1).r, 1.1); a, b = np.percentile(l, [12, 88]); return glatt(.25, .75, np.clip((l - a) / (b - a), 0, 1))
# ---------------------------------------------------------------- Waende
def tapete():
    N = 1024; w, p, m = Scan('decrepit_wallpaper', N), Scan('worn_plaster_wall', N), damast(N)
    web = fbm(N, 256, 1, 103, fy=512); alt = fbm(N, 3, 6, 101); r = rel(w.l, 1.15)
    aus = np.clip(m * (.72 + .5 * fbm(N, 22, 4, 131)) - .3 * glatt(.6, .9, alt), 0, 1)                  # Druck, stellenweise verblasst
    c = misch(np.ones((N, N, 3)) * rgb('#8e8470'), np.ones((N, N, 3)) * rgb('#bdae8c'), aus) * (r * (.92 + .1 * web))[..., None]
    fl = glatt(.56, .9, fbm(N, 4, 6, 102)); c = misch(c, c * [.62, .52, .38], np.maximum(fl * .75, laeufe(N, 141) * .5))
    # abgerissen: Riss folgt einer Rauschkante, Papierrand hell aufgestellt
    q = fbm(N, 5, 6, 104, gain=.6); ab = glatt(.795, .80, q); rand = glatt(.775, .797, q) * (1 - ab)
    c = misch(c, np.ones((N, N, 3)) * rgb('#b6a98f'), rand * .75); c = misch(c, p.c * 1.02, ab)
    n = misch(plus(w.n * [.8, .8, 1], blur(m, .8) * 1.1 + web * .1, 1.0), p.n, ab); n = plus(n, blur(1 - ab, 1.2) * 3.2 + rand * 1.2, 1.1)
    return sichern('tapete', c, n, misch(.72 - .2 * aus, p.r, ab), misch(np.ones((N, N)), 1 - .5 * blur(1 - ab, 5), ab))
def tapete_streif():
    N = 1024; w, p = Scan('decrepit_wallpaper', N), Scan('peeling_painted_wall', N); x = (np.arange(N) / N)[None, :] * np.ones((N, 1)); x = x + .0015 * (fbm(N, 5, 3, 117) - .5)
    s = glatt(.02, .035, x % .25) * (1 - glatt(.12, .135, x % .25)); l = np.exp(-((x % .25 - .187) / .0035) ** 2) + np.exp(-((x % .25 - .203) / .0025) ** 2)
    alt = fbm(N, 3, 6, 111); bl = .55 + .6 * fbm(N, 18, 4, 118); c = misch(np.ones((N, N, 3)) * rgb('#a0967e'), np.ones((N, N, 3)) * rgb('#cfc3a4'), np.clip((s * .75 + l * .6) * bl, 0, 1)) * rel(w.l, 1.2)[..., None]
    fl = glatt(.55, .9, fbm(N, 4, 6, 112)); c = misch(c, c * [.6, .5, .36], np.maximum(fl * .8, laeufe(N, 143) * .6)); q = fbm(N, 6, 6, 119, gain=.58); ab = glatt(.80, .804, q); rand = glatt(.78, .80, q) * (1 - ab)
    pc = ton(grau(p.c, .8), '#8d8371'); c = misch(misch(c, np.ones((N, N, 3)) * rgb('#b9ad94'), rand * .8), pc, ab); n = plus(misch(w.n, p.n, ab), blur(1 - ab, 1.2) * 3 + rand + (s + l) * .12, 1.1)
    return sichern('tapete_streif', c, n, misch(.7 + .1 * fl, p.r, ab), misch(np.ones((N, N)), 1 - .5 * blur(1 - ab, 5), ab))
def putz():
    N = 1024; a, b, d = Scan('worn_plaster_wall', N), Scan('peeling_painted_wall', N), Scan('cracked_concrete_wall', N)
    # gestrichener Putz: Risse und Blasen aus der einen Aufnahme, Ausbrueche aus der anderen
    f = ton(grau(b.c, .92), '#b3ab9a'); k = b.c[..., 0] - b.c[..., 1]; loch = 1 - glatt(.06, .12, blur(k, 1.2)); f = misch(f, ton(grau(a.c, .4), '#8a7f6c'), loch)
    g = fbm(N, 3, 6, 121); aus = glatt(.70, .72, g); f = misch(f, d.c * [.78, .76, .72], aus); rand = glatt(.68, .70, g) * (1 - aus); f = misch(f, f * 1.12, rand)
    fl = glatt(.5, .95, fbm(N, 3, 6, 125)); f = misch(f, f * [.68, .60, .46], np.maximum(fl * .6, laeufe(N, 145) * .55)); f = f * rel(a.l, .25)[..., None]
    n = plus(misch(b.n, d.n, aus), blur(1 - aus, 1.3) * 3, 1.); return sichern('putz', f, n, misch(np.clip(b.r * .9 + .1, 0, 1), d.r, aus), b.a)
def beton():
    N = 1024; a, b = Scan('concrete_wall_006', N), Scan('dirty_concrete', N); t = glatt(.35, .7, fbm(N, 3, 5, 151)); c = misch(ton(grau(a.c, .45), '#7c766b'), grau(b.c, .3) * .78, t * .75)
    nass = glatt(.55, .85, fbm(N, 3, 6, 152)); c = misch(c, c * [.52, .50, .46], nass * .8); return sichern('beton', c, misch(a.n, b.n, t) * [1.3, 1.3, 1], misch(misch(a.r, b.r, t), np.full((N, N), .3), nass * .7), a.a)
def ziegel():
    N = 1024; a, b = Scan('factory_brick', N), Scan('worn_brick_wall', N); c = ton(grau(a.c, .35), '#7d6a5c') * rel(a.l, .5)[..., None]; ru = glatt(.45, .85, fbm(N, 3, 6, 161)); c = misch(c, c * [.42, .40, .38], ru * .8)
    sa = glatt(.66, .8, fbm(N, 5, 6, 162)) * (.4 + .6 * fbm(N, 60, 3, 163)); c = misch(c, np.ones((N, N, 3)) * rgb('#b5ada0'), sa * .45); return sichern('ziegel', c, a.n * [1.5, 1.5, 1], np.clip(a.r - ru * .15, .3, 1), a.a)
def fliese_wand():
    N = 1024; a, d = Scan('long_white_tiles', N, 1), Scan('damaged_plaster', N); s = np.linalg.norm(a.n[..., :2], axis=-1); fuge = np.clip(1 - rel(a.l, 1.5, 24), 0, 1) * 2.2; fuge = np.clip(fuge, 0, 1)
    c = ton(grau(a.c, .3), '#c2bfb0'); c = c * (.9 + .16 * rel(blur(a.l, 6)))[..., None]; c = misch(c, np.ones((N, N, 3)) * rgb('#4a4032'), fuge * .72)
    dr = np.maximum(glatt(.4, .92, fbm(N, 14, 5, 221)) * .35, laeufe(N, 147) * .3); c = misch(c, c * [.62, .50, .32], dr); weg = np.zeros((N, N))    # Schadstellen kaemen in jeder Kachel wieder; Dreck legt der Shader darueber
    c = misch(c, grau(d.c, .4) * .72, weg); n = plus(misch(a.n * [1.2, 1.2, 1], d.n, weg), blur(1 - weg, 1.1) * 4, 1.1); rr = misch(.16 + .5 * fuge + .35 * dr, d.r, weg); return sichern('fliese_wand', c, n, rr, misch(a.a, 1 - .45 * blur(1 - weg, 6), weg))
def fliese_boden():
    N = 1024; a = Scan('worn_tile_floor', N); c = ton(grau(a.c, .55), '#77736a'); c = kontrast(c, .92); return sichern('fliese_boden', c, a.n * [1.2, 1.2, 1], np.clip(a.r * .75, .12, 1), a.a)
def mosaik():
    N = 1024; a = Scan('rounded_square_tiled_wall', N); l = rel(a.l, .9); v = blur(a.l, 5); v = np.clip((v - v.mean()) / v.std() * .5 + .5, 0, 1); fu = np.clip((1 - rel(a.l, 1, 14)) * 3, 0, 1)
    c = misch(np.ones((N, N, 3)) * rgb('#5f8b8b'), np.ones((N, N, 3)) * rgb('#a5c0b8'), v) * l[..., None]; c = misch(c, np.ones((N, N, 3)) * rgb('#3c423a'), fu * .8); dr = glatt(.4, .9, fbm(N, 14, 5, 241)); c = misch(c, c * [.68, .60, .42], dr * .5)
    return sichern('mosaik', c, a.n * [1.2, 1.2, 1], .14 + .5 * fu + .3 * dr, a.a)
def polster():
    N = 1024; a = Scan('hessian_230', N); y, x = np.mgrid[0:N, 0:N] / N; u, v = x * 4, y * 4; ver = np.floor(v) % 2 * .5; d1 = np.abs(((u + v) % 1) - .5) * 2; d2 = np.abs(((u - v) % 1) - .5) * 2   # Rautensteppung
    h = (1 - d1 ** 3) * (1 - d2 ** 3); h = h ** .5; kn = np.minimum(1 - d1, 1 - d2); c = ton(grau(a.c, .6), '#b1a68e') * (.62 + .4 * h)[..., None]; fl = glatt(.45, .9, fbm(N, 3, 6, 361)); c = misch(c, c * [.55, .42, .28], fl * .85)
    bl = glatt(.78, .86, fbm(N, 4, 6, 363)); c = misch(c, np.ones((N, N, 3)) * rgb('#3a1712'), bl * .8); return sichern('polster', c, plus(a.n * [.5, .5, 1], h * 14, 1.3), .88 - .3 * bl)
def fels():
    N = 1024; a, b = Scan('rock_boulder_cracked', N), Scan('brown_mud', N); t = glatt(.4, .75, fbm(N, 3, 5, 331)); c = misch(ton(grau(a.c, .75), '#6e6a63'), ton(grau(b.c, .5), '#57524a'), t * .6); return sichern('fels', c, a.n * [1.5, 1.5, 1], np.clip(a.r * .55 + .05, .1, 1), a.a)

# ---------------------------------------------------------------- Boeden, Holz
def dielen():
    N = 1024; a = Scan('raw_wooden_floor_01', N); c = ton(grau(a.c, .25), '#5d4531'); c = kontrast(c, .8); ab = glatt(.45, .85, fbm(N, 3, 6, 11)); c = misch(c, c * [.55, .5, .46], ab * .75); return sichern('dielen', c, a.n * [1.2, 1.2, 1], np.clip(a.r * .8 - .1 * ab, .3, 1), a.a)
def parkett():
    N = 1024; a = Scan('herringbone_parquet', N); c = ton(grau(a.c, .1), '#6a4427'); c = kontrast(c, 1.15); ab = glatt(.5, .9, fbm(N, 4, 6, 12)); st = glatt(.55, .8, fbm(N, 3, 6, 13)); c = misch(c, c * [.55, .52, .5], st * .6); c = misch(c, grau(c, .55) * 1.25, ab * .4); return sichern('parkett', c, a.n * [1.2, 1.2, 1], np.clip(.30 + .45 * ab + .2 * (a.r - a.r.mean()), .12, 1), a.a)
def holz():
    N = 1024; a = Scan('wood_table_worn', N, 1); c = ton(a.c, '#573423'); return sichern('holz', kontrast(c, 1.2), a.n * [1.3, 1.3, 1], np.clip(a.r * .8, .25, .9), a.a)
def holz_hell():
    """gestrichenes Holz: Lack blaettert, darunter graues Brett"""
    N = 1024; a, b = Scan('wood_peeling_paint_weathered', N, 1), Scan('decrepit_wallpaper', N); r = a.c[..., 0] - a.c[..., 2]; h = glatt(.02, .16, r) * glatt(.38, .72, fbm(N, 3, 5, 14, fy=2)); c = misch(np.ones((N, N, 3)) * rgb('#aca491') * rel(b.l, 1.1)[..., None], ton(grau(a.c, .3), '#4b3b2b'), h)
    c = misch(c, c * [.66, .56, .4], glatt(.55, .9, fbm(N, 4, 6, 15)) * .7); return sichern('holz_hell', c, a.n * [.8, .8, 1], .42 + .45 * h, a.a)
def taefelung():
    """Rahmen und Fuellung wie im Haus vermessen (0,78 x 1,10 m), Maserung aus der Aufnahme"""
    N = 1024; a, b = Scan('wood_table_worn', N, 1), Scan('wood_cabinet_worn_long', N); y, x = np.mgrid[0:N, 0:N] / N; X, Y = x * .78, (1 - y) * 1.10
    d = np.maximum(np.abs(X - .39) - .285, np.abs(Y - .53) - .385); h = glatt(.016, 0, d) * 0; ra = np.clip(1 - glatt(-.004, .0, -d) * 0, 0, 1)
    st = np.interp(d, [-.09, -.045, -.030, -.012, 0., .012, .02], [0., 0., -.55, -.75, .15, .3, 0.]); fue = (d < -.03).astype(float); st = st + fue * glatt(-.030, -.075, d) * .35
    so = glatt(.075, .068, Y) * .5 + np.exp(-((Y - 1.085) / .012) ** 2) * .7; ho = st + so; c = misch(ton(a.c, '#4a2b1b'), ton(b.c, '#54331f'), np.clip(fue + (np.abs(X - .39) > .3), 0, 1) * .55); rin = np.clip(-st, 0, 1); c = misch(c, c * .28, rin); c = misch(c, c * [.6, .56, .52], glatt(.12, .0, Y) * .8 * (.4 + .6 * fbm(N, 20, 4, 17)))
    ab = glatt(.72, .8, fbm(N, 7, 5, 18)) * np.clip(ho, 0, 1); c = misch(c, c * 1.8, ab); return sichern('taefelung', kontrast(c, 1.15), plus(a.n, blur(ho, 1.) * 13, 1.), np.clip(.34 + .3 * a.r + .2 * rin, .2, .95), 1 - .35 * rin)
def schach():
    N = 1024; a = Scan('floor_tiles_06', N); l = blur(a.l, 3); hell = glatt(.42, .52, l / l.max() * .75); lo, ho_ = np.percentile(a.l, [8, 92]); t = np.clip((a.l - lo) / (ho_ - lo), 0, 1.2); c = misch(np.ones((N, N, 3)) * rgb('#1b1917'), np.ones((N, N, 3)) * rgb('#b8ad99'), np.clip(t, 0, 1)) * rel(a.l, .3, 40)[..., None]
    dr = glatt(.45, .9, fbm(N, 4, 6, 301)); c = misch(c, c * [.66, .58, .45], dr * .7); return sichern('schach', c, a.n * [1.3, 1.3, 1], np.clip(.16 + .4 * dr + .5 * (a.r - a.r.mean()), .07, .9), a.a)
def stein():
    N = 1024; a = Scan('stone_tiles', N); c = ton(grau(a.c, .8), '#5e5b54'); return sichern('stein', kontrast(c, 1.2), a.n * [1.3, 1.3, 1], np.clip(a.r * .7, .15, 1), a.a)
def erde():
    N = 512; a = Scan('brown_mud', N); return sichern('erde', ton(a.c, '#41362b'), a.n * [1.5, 1.5, 1], np.clip(a.r, .4, 1), a.a)

# ---------------------------------------------------------------- Metall, Stoffe
def eisen():
    N = 1024; a = Scan('rusty_metal_04', N); c = ton(grau(a.c, .62), '#4a3f38'); c = c * (np.array([1.12, .97, .84]) ** (1.4 * (1 - glatt(.25, .5, a.l)))[..., None]); return sichern('eisen', kontrast(c, 1.1), a.n * [1.2, 1.2, 1], np.clip(a.r * .85, .25, 1), a.a)
def lack():
    N = 1024; a, b = Scan('green_metal_rust', N), Scan('rusty_metal_sheet', N); t = glatt(.52, .7, fbm(N, 4, 6, 341)); g = ton(grau(a.c, .4), '#6d7564'); c = misch(g, kontrast(b.c, 1.2) * [.72, .66, .6], t * .85); return sichern('lack', c, misch(a.n, b.n, t) * [1.2, 1.2, 1], misch(np.clip(a.r, .3, 1), b.r, t))
def emaille():
    N = 1024; a = Scan('rusty_metal_02', N); s = np.clip((a.c[..., 0] - a.c[..., 2]) * 1.5, 0, 1); s = s * glatt(.42, .72, fbm(N, 4, 5, 351)); c = misch(np.ones((N, N, 3)) * rgb('#c0baa9') * rel(blur(a.l, 9), .25)[..., None], ton(a.c, '#5a3a22'), glatt(.25, .6, s)); return sichern('emaille', c, a.n * [.7, .7, 1], .16 + .6 * glatt(.2, .6, s))
def leinen():
    N = 1024; a = Scan('rough_linen', N); c = np.ones((N, N, 3)) * rgb('#a49b88') * rel(a.l, 2.2)[..., None]; f = glatt(.5, .85, fbm(N, 3, 6, 371)); r = np.exp(-((fbm(N, 3, 6, 371) - .52) / .012) ** 2); c = misch(c, c * [.68, .56, .4], f * .7); c = misch(c, c * [.6, .46, .3], r * .6); return sichern('leinen', c, a.n * [1.6, 1.6, 1], np.full((N, N), .92))
def samt():
    N = 512; a, b = Scan('velour_velvet', N), Scan('floral_jacquard', N); c = np.ones((N, N, 3)) * rgb('#8b8378') * (rel(a.l, 1.6) * rel(b.l, .7))[..., None]; f = glatt(.5, .9, fbm(N, 3, 6, 373)); return sichern('samt', misch(c, c * .6, f * .6), a.n * [1.2, 1.2, 1], .82 + .1 * f)
def leder():
    N = 512; a = Scan('brown_leather', N); k = risse(N, 90, 375, .01); c = ton(a.c, '#53301f'); c = misch(c, c * 1.9, k * .5); return sichern('leder', c, plus(a.n * [1.6, 1.6, 1], -k, 1.2), np.clip(.42 + .3 * k + .1 * fbm(N, 6, 5, 377), .2, 1))
def _teppich(name):
    alt = T.teppich_roh(name); N = 1024; m = np.asarray(alt.resize((N, N), Image.LANCZOS), dtype=np.float32) / 255.; a = Scan('dirty_carpet', N)
    ab = glatt(.45, .85, fbm(N, 4, 6, 401)); c = ton(grau(m, .25), '#55392f', .25) * (.45 + .55 * rel(a.l, .5))[..., None]; c = misch(c, grau(c, .6) * [1.0, .9, .72], ab * .55); fl = glatt(.7, .8, fbm(N, 3, 6, 403)); c = misch(c, c * [.35, .28, .22], fl * .7); return sichern(name, c * .85, a.n * [1.5, 1.5, 1], np.full((N, N), .95), q=80)

# ---------------------------------------------------------------- Anderswelt: Rost, Gitter, Fleisch, Asche
def a_wand():
    N = 1024; a, b = Scan('rusty_metal_05', N), Scan('rust_coarse_01', N); c = misch(kontrast(a.c, 1.15), b.c, glatt(.4, .7, fbm(N, 3, 5, 701)) * .6) * [.62, .50, .45]; bl = np.maximum(laeufe(N, 703), glatt(.62, .75, fbm(N, 4, 6, 705)) * .9); c = misch(c, np.ones((N, N, 3)) * rgb('#1c0705'), bl * .82); return sichern('a_wand', c, a.n * [1.7, 1.7, 1], np.clip(misch(a.r, np.full((N, N), .22), bl), .12, 1), a.a)
def a_boden():
    """Gitterrost: unten schwarz, darunter Glut"""
    N = 1024; a = Scan('rust_coarse_01', N); y, x = np.mgrid[0:N, 0:N] / N; sx = np.abs((x * 24 % 1) - .5) * 2; sy = np.abs((y * 6 % 1) - .5) * 2; st = np.maximum(glatt(.52, .60, sx), glatt(.84, .88, sy)); ra = np.maximum(glatt(.965, .975, np.abs(x * 2 - 1)), glatt(.965, .975, np.abs(y * 2 - 1))); st = np.maximum(st, ra)
    c = misch(np.ones((N, N, 3)) * rgb('#070302'), a.c * [.72, .55, .48] * (.8 + .5 * fbm(N, 30, 4, 711))[..., None], st); gl = glatt(.6, .9, fbm(N, 2, 4, 713)) * (1 - st); c = c + gl[..., None] * np.array([.22, .035, .01]); return sichern('a_boden', c, plus(a.n, blur(st, 1.4) * 5, 1.1), misch(np.full((N, N), .95), np.clip(a.r * .8, .2, 1), st), .4 + .6 * st)
def a_fleisch():
    N = 1024; a, b = Scan('red_plaster_weathered', N), Scan('rock_boulder_cracked', N); q = fbm(N, 5, 6, 722); w = fbm(N, 9, 5, 724); ad = np.maximum(np.exp(-((q - .5) / .012) ** 2), .8 * np.exp(-((w - .47) / .010) ** 2)); ad = np.maximum(ad, .5 * np.exp(-((fbm(N, 16, 4, 726) - .5) / .012) ** 2)); f = fbm(N, 5, 6, 723); h = blur(f * 5 + ad * .9 + .5 * fbm(N, 34, 3, 728), 1.6); c = ton(a.c, '#4a1a16') * (.55 + .8 * f)[..., None]; c = misch(c, np.ones((N, N, 3)) * rgb('#220a10'), blur(ad, 1.2) * .7); fe = glatt(.6, .85, fbm(N, 7, 5, 725)); c = misch(c, np.ones((N, N, 3)) * rgb('#7d5a45'), fe * .4); return sichern('a_fleisch', c, plus(b.n * [.7, .7, 1], h * 3.2, 1.5), .22 + .3 * fe + .1 * f)
def a_holz():
    N = 1024; a, b = Scan('burned_ground_01', N), Scan('wood_cabinet_worn_long', N); c = ton(grau(b.c, .75), '#2b2320') * rel(a.l, .3)[..., None]; r = glatt(.62, .8, fbm(N, 5, 6, 731)); c = misch(c, np.ones((N, N, 3)) * rgb('#4a1f12'), r * .5); return sichern('a_holz', kontrast(c, 1.3), plus(b.n * [2., 2., 1], fbm(N, 40, 4, 733) * 1.5, 1.2), np.clip(b.r, .45, 1), b.a)
def a_fliese():
    N = 1024; a, b = Scan('worn_tile_floor', N), Scan('rusty_metal_04', N); t = glatt(.42, .62, fbm(N, 4, 6, 741)); c = misch(ton(grau(a.c, .3), '#4a3b31'), b.c * [.62, .5, .45], t * .75); bl = np.maximum(laeufe(N, 743), glatt(.66, .74, fbm(N, 4, 6, 745))); c = misch(c, np.ones((N, N, 3)) * rgb('#260a07'), bl * .85); return sichern('a_fliese', c, misch(a.n, b.n, t * .6) * [1.4, 1.4, 1], np.clip(misch(a.r * .8, np.full((N, N), .14), bl), .08, 1), a.a)
def a_stoff():
    N = 512; a = Scan('hessian_230', N); f = fbm(N, 4, 6, 751); c = ton(grau(a.c, .5), '#4b382c'); c = misch(c, np.ones((N, N, 3)) * rgb('#2a0d0a'), glatt(.45, .7, f) * .85); return sichern('a_stoff', c, a.n * [1.6, 1.6, 1], misch(np.full((N, N), .95), np.full((N, N), .3), glatt(.45, .7, f)))

def schmutz():
    """Dreck in Weltkoordinaten, legt sich ueber jede gebackene Flaeche: R grosse Flecken, G Laufspuren, B feiner Staub"""
    N = 1024; r = .6 * fbm(N, 4, 7, 801) + .4 * fbm(N, 13, 5, 802); r = (r - r.min()) / (r.max() - r.min()); g = np.maximum(laeufe(N, 803), .8 * laeufe(N, 805)); g = blur(g, .8); b = Scan('worn_mossy_plasterwall', N); q = np.clip(1.5 - b.l / b.l.mean(), 0, 1)
    Image.fromarray((np.stack([r, g, q], -1) * 255 + .5).astype(np.uint8)).save(f'{T.AUS}/schmutz.jpg', quality=86, subsampling=0); print('schmutz'); return {}
# ---------------------------------------------------------------- Abdruecke: Blut, Schimmel, Rost, Kratzer. Durchsichtig, acht Felder
def spuren():
    """4 x 2 Felder zu 512: Lache, Spritzer, Schleifspur, Haende | Laufspur, Schimmel, Rostlauf, Striche"""
    M = 512; y, x = (np.mgrid[0:M, 0:M] + .5) / M; r = np.random.default_rng(77); rand = glatt(.0, .05, np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)))
    blutf = lambda d, s: np.ones((M, M, 3)) * rgb('#3c0906') * (1.25 - .85 * d + .25 * (fbm(M, 9, 5, s) - .5))[..., None]
    tropf = lambda n, s, a, b, um=None: np.max([np.clip(1.25 - np.hypot((x - cx) * (1 + st * abs(np.cos(w))), (y - cy) * (1 + st * abs(np.sin(w)))) / g, 0, 1) for cx, cy, g, w, st in ((lambda q: (um(q) if um else (q.random(), q.random())) + (a + (b - a) * q.random() ** 3, q.random() * 6.3, q.random() * .8))(np.random.default_rng([s, i])) for i in range(n))], 0)
    def kapsel(ax, ay, bx, by, r0, r1): dx, dy = bx - ax, by - ay; t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(x - ax - dx * t, y - ay - dy * t) - (r0 + (r1 - r0) * t)
    def lache():
        w = np.arctan2(y - .5, x - .5); d = np.hypot(x - .5, (y - .5) * 1.12) + .11 * (fbm(M, 4, 5, 901) - .5) * 2; k = glatt(.33, .315, d); ra = np.exp(-((d - .315) / .016) ** 2); k = np.maximum(k, glatt(.2, .5, tropf(46, 902, .004, .022, lambda q: (.5 + np.cos(a := q.random() * 6.3) * (l := .33 + .13 * q.random()), .5 + np.sin(a) * l)))); d2 = np.clip(1 - d / .33, 0, 1); return k, blutf(np.clip(.35 + d2 * 1.1 + ra * .5, 0, 1), 903), .16 + .30 * ra + .2 * glatt(.45, .7, fbm(M, 7, 5, 904)), d2 * 0 + k * .5
    def spritzer():
        T = np.zeros((M, M)); q = r
        for i in range(150):
            a = q.random() * 6.3; l = .04 + .43 * q.random() ** 1.3; g = (.004 + .020 * q.random() ** 4) * (1.3 - l); s = 1 + l * 9 * q.random(); cx, cy = .5 + np.cos(a) * l, .5 + np.sin(a) * l; u = (x - cx) * np.cos(a) + (y - cy) * np.sin(a); v = -(x - cx) * np.sin(a) + (y - cy) * np.cos(a); T = np.maximum(T, np.clip(1.4 - np.hypot(u / s, v) / g, 0, 1))
        kern = glatt(.13, .07, np.hypot(x - .5, y - .5) + .13 * (fbm(M, 9, 5, 911) - .5) * 2); k = np.maximum(glatt(.2, .55, T), kern); return k, blutf(np.clip(.4 + kern * .5, 0, 1), 913), .30 + .2 * fbm(M, 12, 4, 914), k * .5
    def schleif():
        q = fbm(M, 40, 4, 921, fy=2); m = x + .05 * np.sin(y * 5) + .05 * (fbm(M, 3, 3, 922) - .5); b = glatt(.24, .17, np.abs(m - .5)); st = glatt(.30, .62, q + .28 * (1 - y) - .10 + .3 * (fbm(M, 5, 4, 923, fy=2) - .5)); arm = glatt(.032, .020, np.abs(m - .80 + .05 * np.sin(y * 9))) * glatt(.42, .60, fbm(M, 30, 4, 924, fy=2)) * .9; k = np.maximum(b * st, arm) * glatt(.0, .10, y) * glatt(1., .86, y); return k * .94, blutf(k * .55, 925), .40 + .25 * q, k * .25
    def haende():
        T = np.zeros((M, M))
        for (cx, cy, s, w, sp, lang) in [(.30, .27, .95, -.25, 1, .52), (.70, .36, .90, .30, -1, .34)]:
            c, si = np.cos(w), np.sin(w); X = lambda a, b: (cx + (a * sp * c - b * si) * s * .19, cy + (a * sp * si + b * c) * s * .19); f = lambda a, b, c2, d, r0, r1: kapsel(*X(a, b), *X(c2, d), r0 * s * .19, r1 * s * .19)
            H = np.min([f(-.12, .28, .10, .02, .36, .38), f(-.36, -.38, -.52, -1.02, .125, .10), f(-.12, -.44, -.17, -1.22, .13, .10), f(.13, -.42, .20, -1.12, .125, .095), f(.36, -.30, .52, -.86, .11, .085), f(-.42, .18, -.92, -.20, .14, .10)], 0)
            druck = fbm(M, 26, 4, int(cx * 99)); p = glatt(.006, -.004, H) * glatt(.22, .48, druck + .18 * glatt(0, -.03, H)); wisch = np.zeros((M, M))
            for a in (-.45, -.16, .16, .44): px, py = X(a, -.7); m = np.abs(x - px - .03 * np.sin((y - py) * 7)); wisch = np.maximum(wisch, glatt(.017, .007, m) * glatt(py - .02, py + .03, y) * glatt(py + lang, py + lang * .3, y) * glatt(.30, .66, fbm(M, 60, 3, int(a * 100 + 900), fy=3)))
            T = np.maximum(T, np.maximum(p, wisch * .85))
        return T * .95, blutf(T * .4, 931), .45 + .2 * fbm(M, 20, 3, 932), T * .2
    def lauf():
        T = np.zeros((M, M)); q = np.random.default_rng(41)
        for i in range(26): px = .16 + .68 * q.random(); l = .18 + .72 * q.random() ** 1.4; b = .003 + .008 * q.random(); m = np.abs(x - px - .012 * np.sin(y * 14 + i) * y); e = .10 + l; T = np.maximum(T, np.maximum(glatt(b, b * .4, m) * glatt(e, e - .02, y), glatt(b * 1.9, b * 1.1, np.hypot(x - px - .012 * np.sin(e * 14 + i) * e, (y - e) * .7))) * (.65 + .35 * glatt(.3, .6, fbm(M, 8, 4, i))))
        kopf = glatt(.13, .07, np.abs(y - .09) + .10 * (fbm(M, 8, 5, 941) - .5) * 2) * glatt(.46, .34, np.abs(x - .5) + .10 * (fbm(M, 5, 4, 942) - .5)); k = np.maximum(T, kopf); return k, blutf(.3 + k * .5, 943), .30 + .2 * fbm(M, 20, 3, 944), k * .4
    def schimmel():
        n = fbm(M, 7, 7, 951); d = np.hypot(x - .5, y - .5); fl = np.max([glatt(g, g * .45, np.hypot(x - a, y - b) + .03 * (fbm(M, 20, 3, i) - .5)) for i, (a, b, g) in enumerate(zip(.5 + .26 * r.standard_normal(70), .5 + .24 * r.standard_normal(70), .012 + .05 * r.random(70) ** 2))], 0); k = np.clip(fl * .9 + glatt(.50, .72, n) * .55, 0, 1) * glatt(.50, .22, d + .16 * (n - .5)); c = np.ones((M, M, 3)) * rgb('#12140e') * (.7 + .8 * fbm(M, 40, 4, 953))[..., None] + glatt(.6, .8, fbm(M, 12, 4, 954))[..., None] * rgb('#3a4030') * .5; return k * .9, c, np.full((M, M), .95), k * .1
    def rost():
        q = np.maximum(laeufe(1024, 961)[:M, :M], .7 * glatt(.45, .8, fbm(M, 24, 4, 962, fy=1))); k = q * glatt(.0, .04, y) * glatt(1., .35, y + .3 * (fbm(M, 14, 3, 963, fy=1) - .5)) * glatt(.48, .30, np.abs(x - .5)); k = np.maximum(k, glatt(.035, .0, np.abs(y - .05)) * glatt(.44, .36, np.abs(x - .5)) * .8); c = misch(np.ones((M, M, 3)) * rgb('#4a2412'), np.ones((M, M, 3)) * rgb('#7a4018'), fbm(M, 20, 4, 964)); return k * .85, c, np.full((M, M), .85), k * .1
    def striche():
        T = np.zeros((M, M)); q = np.random.default_rng(8)
        for z in range(4):
            for g in range(5 if z < 3 else 3):
                gx, gy = .07 + g * .185, .06 + z * .235
                for i in range(4): a = gx + i * .030 + q.normal() * .003; T = np.maximum(T, glatt(.0055, .0015, kapsel(a, gy + q.normal() * .008, a + q.normal() * .006, gy + .15 + q.normal() * .012, 0, 0)))
                T = np.maximum(T, glatt(.0055, .0015, kapsel(gx - .018, gy + .12, gx + .11, gy + .03, 0, 0)))
        k = T * glatt(.18, .4, fbm(M, 50, 3, 971)); return k, misch(np.ones((M, M, 3)) * rgb('#b7ad98'), np.ones((M, M, 3)) * rgb('#5a4c3e'), fbm(M, 30, 3, 972)), np.full((M, M), .95), -k * .8
    A, B = np.zeros((2 * M, 4 * M, 4)), np.zeros((2 * M, 4 * M, 3))
    for i, f in enumerate([lache, spritzer, schleif, haende, lauf, schimmel, rost, striche]):
        k, c, ra, h = f(); k = np.clip(k * rand, 0, 1); n = T.normale(blur(h * rand, 1.2) * 4., 1.4); o = (slice(i // 4 * M, i // 4 * M + M), slice(i % 4 * M, i % 4 * M + M)); A[o] = np.concatenate([np.clip(c, 0, 1), k[..., None]], -1); B[o] = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(ra, .08, 1)], -1)
    Image.fromarray((A * 255 + .5).astype(np.uint8)).save(f'{T.AUS}/spuren.webp', quality=88, alpha_quality=92, exact=True); Image.fromarray((np.clip(B, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{T.AUS}/spuren_n.webp', quality=88); print('spuren'); return {}
ALLE = [tapete, tapete_streif, putz, beton, ziegel, fliese_wand, fliese_boden, mosaik, polster, fels, dielen, parkett, holz, holz_hell, taefelung, schach, stein, erde, eisen, lack, emaille, leinen, samt, leder, a_wand, a_boden, a_fleisch, a_holz, a_fliese, a_stoff, schmutz, spuren]
TEPP = ['teppich_rot', 'teppich_blau', 'teppich_gold', 'laeufer']
def eins(n): return _teppich(n) if n in TEPP else globals()[n]()
if __name__ == '__main__':
    P = os.path.join(T.HIER, '..', 'web', 'js', 'daten_farben.js'); F = json.loads(open(P).read().split('=', 1)[1].rstrip().rstrip(';')); L = sys.argv[1:] or [f.__name__ for f in ALLE] + TEPP
    with ProcessPoolExecutor(4) as e:
        for r in e.map(eins, L): F.update(r)
    open(P, 'w').write('// Erzeugt von web-tools/texturen.py und scans.py - nicht von Hand aendern\nexport const FARBEN = ' + json.dumps(F) + ';\n')
