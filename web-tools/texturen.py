#!/usr/bin/env python3
"""Erzeugt alle Texturen des Spiels nach web/tex/.

Je Material zwei Bilder:  <name>.jpg   Farbe (sRGB)
                          <name>_n.jpg R,G = Normale, B = Rauheit
Alle Muster sind kachelbar. Mittlere Farbe je Material landet in
web/js/daten_farben.js - der Lichtbacker braucht sie fuer das Streulicht.

Aufruf: python3 web-tools/texturen.py [name ...]
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

HIER = os.path.dirname(os.path.abspath(__file__))
AUS = os.path.join(HIER, '..', 'web', 'tex')
os.makedirs(AUS, exist_ok=True)

# ---------------------------------------------------------------- Rauschen
def rng(s): return np.random.default_rng(s)

def gitter(N, fx, fy, seed):
    g = rng(seed).random((fy, fx))
    y = (np.arange(N) + .5) / N * fy - .5
    x = (np.arange(N) + .5) / N * fx - .5
    yy, xx = np.meshgrid(y, x, indexing='ij')
    return ndi.map_coordinates(g, [yy, xx], order=3 if min(fx, fy) > 3 else 1, mode='grid-wrap')

def fbm(N, f=4, okt=5, seed=0, fy=None, gain=.5):
    fy = fy or f
    a, s, out = 1., 0., np.zeros((N, N))
    for o in range(okt):
        if f * 2**o > N: break
        out += a * gitter(N, min(f * 2**o, N), min(fy * 2**o, N), seed + 31 * o)
        s += a; a *= gain
    out /= s
    return (out - out.min()) / (out.max() - out.min() + 1e-9)

def worley(N, n, seed, sy=1.):
    p = rng(seed).random((n, 2))
    t = np.concatenate([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    y, x = np.mgrid[0:N, 0:N] / N
    d, i = cKDTree(t * [1, sy]).query(np.stack([y.ravel(), x.ravel() * sy], 1), k=2)
    return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), (i[:, 0] % n).reshape(N, N)

def blur(a, s): return ndi.gaussian_filter(a, s, mode='wrap')
def glatt(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t):
    t = np.asarray(t)
    if t.ndim == 2: t = t[..., None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t
def rgb(h): h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)]) / 255.
def flaeche(N, h): return np.ones((N, N, 3)) * rgb(h)

def normale(h, staerke):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * staerke
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * staerke
    n = np.stack([-dx, dy, np.ones_like(h)], -1)       # G nach oben
    return n / np.linalg.norm(n, axis=-1, keepdims=True)

FARBEN = {}
def speichern(name, alb, h=None, rau=.7, staerke=2., q=88):
    alb = np.clip(alb, 0, 1)
    Image.fromarray((alb * 255 + .5).astype(np.uint8)).save(f'{AUS}/{name}.jpg', quality=q, subsampling=0)
    if h is None: h = np.zeros(alb.shape[:2])
    n = normale(h * alb.shape[0] / 512., staerke)
    rau = np.broadcast_to(rau, h.shape)
    out = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(rau, .04, 1)], -1)
    Image.fromarray((out * 255 + .5).astype(np.uint8)).save(f'{AUS}/{name}_n.jpg', quality=90, subsampling=0)
    lin = np.where(alb <= .04045, alb / 12.92, ((alb + .055) / 1.055) ** 2.4)
    FARBEN[name] = [round(float(v), 4) for v in lin.reshape(-1, 3).mean(0)]
    print(f'{name:14s} {alb.shape[0]}  Mittel sRGB {alb.mean():.2f}')

# ---------------------------------------------------------------- Holz
def holzbild(N, seed, hell, dunkel, laengs=2, quer=22, ringe=5.):
    """Maserung laengs der x-Achse, kachelbar."""
    w = fbm(N, laengs, 4, seed, fy=5)
    ast = np.zeros((N, N))
    y, x = np.mgrid[0:N, 0:N] / N
    r = rng(seed)
    for _ in range(2):
        cy, cx = r.random(2)
        dy = (y - cy + .5) % 1 - .5; dx = (x - cx + .5) % 1 - .5
        ast += np.exp(-((dx / .11)**2 + (dy / .035)**2)) * r.uniform(.5, 1)
    v = y * quer / ringe + w * 1.9 + ast * 1.1
    ring = .5 + .5 * np.sin(v * 2 * np.pi)
    ring = ring ** 1.6
    faser = fbm(N, 6, 3, seed + 5, fy=180)
    poren = glatt(.72, .86, fbm(N, 16, 2, seed + 9, fy=256))
    ton = np.clip(.52 * ring + .38 * faser + .25 * fbm(N, 2, 3, seed + 3) - .1, 0, 1)
    c = mix(rgb(dunkel), rgb(hell), ton)
    c = c * (1 - .38 * poren[..., None])
    return c, .5 * faser + .35 * ring - .7 * poren, ton

def dielen(N=1024, seed=1, n=8, hell='#8a6240', dunkel='#4a2f1c', name='dielen'):
    c = np.zeros((N, N, 3)); h = np.zeros((N, N)); rau = np.zeros((N, N))
    b = N // n; r = rng(seed)
    quellen = [holzbild(N, seed + 10 * k, hell, dunkel) for k in range(4)]
    for i in range(n):
        q, qh, _ = quellen[r.integers(4)]
        sx, sy = r.integers(0, N, 2)
        streif = np.roll(q, (sy, sx), (0, 1))[:b] * r.uniform(.72, 1.18) * np.array([1, r.uniform(.95, 1.04), r.uniform(.9, 1.06)])
        sh = np.roll(qh, (sy, sx), (0, 1))[:b].copy()
        stoss = r.integers(0, N)
        y, x = np.mgrid[0:b, 0:N]
        dx = np.abs((x - stoss + N // 2) % N - N // 2)
        streif = np.where((((x - stoss) % N) > N * r.uniform(.4, .6))[..., None], streif * r.uniform(.8, 1.15), streif)
        kante = np.minimum(np.minimum(y, b - 1 - y) / 3.2, np.maximum(dx - .5, 0) / 2.5)
        k = np.clip(kante, 0, 1)
        streif = streif * (.18 + .82 * k[..., None])
        nagel = sum(np.exp(-(((x - stoss - s) % N - 0) ** 2 + (y - yy) ** 2) / 9.) for s in (14, N - 14) for yy in (b * .22, b * .78))
        streif = streif * (1 - .7 * np.clip(nagel, 0, 1)[..., None])
        c[i*b:(i+1)*b] = streif; h[i*b:(i+1)*b] = sh * .35 + 1.8 * np.sqrt(k)
    lauf = fbm(N, 3, 5, seed + 77)
    c *= (.78 + .4 * lauf)[..., None]
    schmutz = glatt(.55, .85, fbm(N, 5, 5, seed + 88))
    c = mix(c, c * .5, schmutz * .5)
    rau = .42 + .35 * schmutz + .15 * lauf
    speichern(name, c, h, rau, 1.6)

def parkett(N=1024):
    """Fischgraet: Zelle (cx,cy), k=(cx-cy) mod 8. k<4 liegt quer, sonst laengs."""
    seed = 5
    q = [holzbild(N, seed + 13 * k, '#a87846', '#63401f') for k in range(4)]
    B = N // 8; L = B * 4
    Y, X = np.mgrid[0:N, 0:N]; cx, cy = X // B, Y // B; k = (cx - cy) % 8
    quer = k < 4
    u = np.where(quer, k * B + X % B, (7 - k) * B + Y % B); v = np.where(quer, Y % B, X % B)
    ax = np.where(quer, (cx - k) % 8, cx); ay = np.where(quer, cy, (cy - (7 - k)) % 8); nr = (ax * 8 + ay) * 2 + quer
    r = rng(3); wahl = r.integers(0, 4, 128); vx, vy = r.integers(0, N, 128), r.integers(0, N, 128); ton = r.uniform(.82, 1.12, (128, 1)) * np.stack([np.ones(128), r.uniform(.94, 1.03, 128), r.uniform(.86, 1.05, 128)], 1)
    C = np.stack([a[0] for a in q]); H = np.stack([a[1] for a in q])
    ii, jj = (v + vy[nr]) % N, (u + vx[nr]) % N
    e = np.clip(np.minimum(np.minimum(u, L - 1 - u), np.minimum(v, B - 1 - v)) / 2.6, 0, 1)
    c = C[wahl[nr], ii, jj] * ton[nr] * (.25 + .75 * e[..., None]); h = H[wahl[nr], ii, jj] * .25 + 1.5 * np.sqrt(e)
    lauf = fbm(N, 3, 5, 71); stumpf = glatt(.5, .8, fbm(N, 6, 5, 72))
    c *= (.8 + .36 * lauf)[..., None]; c = mix(c, c * .62, stumpf * .45)
    speichern('parkett', c, h, .24 + .42 * stumpf + .1 * lauf, 1.3)

def holz():
    N = 512
    c, h, t = holzbild(N, 41, '#7a4c2a', '#35200f', quer=16)
    k = glatt(.6, .9, fbm(N, 7, 5, 43))
    speichern('holz', mix(c, c * .55, k * .5), h * .8, .36 + .3 * k + .1 * (1 - t), 1.2)
    c, h, t = holzbild(N, 61, '#b9a684', '#7d6a4c', quer=14)
    speichern('holz_hell', mix(c, c * .6, k * .5), h, .55 + .3 * k, 1.6)

def taefelung(N=1024):
    """Kassette, eine Kachel = ein Feld"""
    c, hh, t = holzbild(N, 81, '#74492a', '#3a2312', quer=18)
    c = np.rot90(c).copy(); hh = np.rot90(hh).copy()
    y, x = np.mgrid[0:N, 0:N] / N
    d = np.minimum(np.minimum(x, 1 - x) - .13, np.minimum(y - .10, .90 - y))   # >0 im Feld
    prof = np.where(d < 0, 1., 0.)
    prof = np.where((d >= 0) & (d < .022), 1 - d / .022 * .9, prof)
    prof = np.where((d >= .022) & (d < .05), .1 + .1 * np.sin((d - .022) / .028 * np.pi), prof)
    prof = np.where((d >= .05) & (d < .13), .1 + (d - .05) / .08 * .75, prof)
    prof = np.where(d >= .13, .85, prof)
    prof = blur(prof, 1.1)
    fuge = np.minimum(np.abs(x - .0), np.abs(1 - x)) < .003
    ao = np.clip(1 - 2.2 * (blur(prof, 9) - prof), .25, 1.1)
    c = c * ao[..., None]; c[fuge] *= .35
    s = fbm(N, 5, 5, 83); c = mix(c, c * .55, glatt(.6, .95, s + .35 * (y - .5)) * .7)
    speichern('taefelung', c, prof * 26 + hh * .8, .34 + .3 * s, .8)

# ---------------------------------------------------------------- Tapeten
def ogee(t):  # 0..1 -> halbe Breite 0..1 mit Spitzen
    return np.sin(np.pi * t) ** 1.35

def damast(N=1024):
    S = 2; M = N * S
    def motiv(d, cx, cy, H, W):
        pts = []
        def poly(p): d.polygon([(cx + a * W, cy - b * H) for a, b in p], fill=255)
        def blatt(x0, y0, wink, L, B, kr=0.):
            ca, sa = math.cos(wink), math.sin(wink); l, r = [], []
            for i in range(25):
                t = i / 24; w = B * math.sin(math.pi * t ** .8) * (1 - .25 * t)
                bx = kr * t * t * L; px = t * L
                for s, li in ((1, l), (-1, r)):
                    a = bx + s * w; li.append((x0 + a * ca + px * sa, y0 - a * sa + px * ca))
            poly(l + r[::-1])
        for s in (-1, 1):
            for w, L, B, k in ((0.0, .30, .032, 0), (.42, .27, .030, .25), (.82, .23, .028, .35), (1.22, .19, .026, .5), (1.75, .15, .022, .7)):
                blatt(0, .06, s * w, L, B, s * k)
            blatt(0, -.02, s * 2.35, .2, .03, s * .9); blatt(0, -.06, s * 2.85, .24, .026, s * .55)
            # Volute
            q = []
            for i in range(60):
                a = i / 59 * 3.6 * math.pi; rr = .10 * math.exp(-a * .17)
                q.append((s * (.155 - rr * math.cos(a)), -.15 + rr * math.sin(a)))
            d.line([(cx + a * W, cy - b * H) for a, b in q], fill=255, width=int(7 * S))
            blatt(s * .03, -.22, s * .55, .15, .02, s * .6)
        blatt(0, -.18, math.pi, .16, .03)
        d.ellipse([cx - .028 * W, cy - .06 * H - .028 * W, cx + .028 * W, cy - .06 * H + .028 * W], fill=0)
        for i in range(7):
            a = i / 7 * 2 * math.pi; rr = .062
            d.ellipse([cx + rr * W * math.cos(a) - 7*S, cy - .06 * H + rr * W * math.sin(a) - 7*S, cx + rr * W * math.cos(a) + 7*S, cy - .06 * H + rr * W * math.sin(a) + 7*S], fill=255)
    im = Image.new('L', (M, M), 0); d = ImageDraw.Draw(im)
    W, H = M / 2, M / 1      # Rapport: 2 breit, halb versetzt
    for i in range(-1, 4):
        for j in range(-1, 3):
            motiv(d, i * W / 1 + W / 2, j * H + (H / 2 if i % 2 else 0) + H * .25, H * .92, W * 1.3)
    # Ogee-Baender mit Perlen
    for i in range(-1, 4):
        for s in (-1, 1):
            for vs in (0, .5):
                p = []
                for k in range(200):
                    t = k / 199; x = i * W + W / 2 + s * ogee(t) * W * .5; y = (t + vs + (.5 if i % 2 else 0) - .25) * H
                    p.append((x, y))
                for yy in (-H, 0, H):
                    pp = [(a, b + yy) for a, b in p]
                    if vs == 0:
                        d.line(pp, fill=255, width=int(5 * S)); d.line([(a + s * 11 * S, b) for a, b in pp], fill=170, width=int(2 * S))
    m = np.asarray(im.resize((N, N), Image.LANCZOS)) / 255.
    m = np.maximum(m, 0)
    return m

def tapeten():
    N = 1024
    m = damast(N)
    alt = fbm(N, 3, 6, 101); fl = glatt(.62, .9, fbm(N, 4, 6, 102)); web = fbm(N, 256, 1, 103, fy=512)
    streif = .5 + .5 * np.sin(np.arange(N) / N * 2 * np.pi * 128)[None, :]
    grund = mix(rgb('#a59a86'), rgb('#8d826e'), alt)
    c = mix(grund, mix(rgb('#d9cba8'), rgb('#bfb08c'), alt), m * .82)
    c = c * (.93 + .09 * web)[..., None] * (1 - .05 * streif * (1 - m))[..., None]
    c = mix(c, c * np.array([.68, .60, .47]), fl * .6)
    ab = glatt(.80, .84, fbm(N, 6, 6, 104, gain=.62)); c = mix(c, rgb('#b8ae9c'), ab * .55)
    speichern('tapete', c, blur(m, .8) * 1.6 + web * .12 - ab * 1.5, .62 - .22 * m + .2 * fl, 1.1)
    N = 512
    x = np.arange(N) / N; y = np.arange(N) / N
    s = (glatt(.02, .04, x % .25) * (1 - glatt(.12, .14, x % .25)))[None, :] * np.ones((N, 1))
    l = (np.exp(-((x % .25 - .19) / .004) ** 2) + np.exp(-((x % .25 - .205) / .003) ** 2))[None, :] * np.ones((N, 1))
    alt = fbm(N, 3, 6, 111); fl = glatt(.6, .92, fbm(N, 4, 6, 112))
    c = mix(mix(rgb('#b5ab96'), rgb('#9c927d'), alt), rgb('#d4c8ab'), s * .6 + l * .5)
    c = mix(c, c * np.array([.66, .58, .46]), fl * .6)
    speichern('tapete_streif', c, (s + l) * .5 + .15 * fbm(N, 200, 1, 113), .66 + .15 * fl, 1.1)

def risse(N, n, seed, breite=.006):
    d1, d2, _ = worley(N, n, seed)
    ver = fbm(N, 6, 5, seed + 1)
    k = 1 - glatt(0, breite, (d2 - d1) + .02 * (ver - .5))
    return k * glatt(.45, .62, fbm(N, 3, 4, seed + 2))

def putz():
    N = 512
    a, b = fbm(N, 4, 6, 121), fbm(N, 40, 3, 122)
    k = risse(N, 34, 123, .0035) * .22; fl = glatt(.55, .95, fbm(N, 3, 6, 125))
    ab = glatt(.74, .77, fbm(N, 5, 6, 127, gain=.6))
    c = mix(rgb('#c3bcae'), rgb('#a49c8c'), a); c = mix(c, c * np.array([.72, .64, .50]), fl * .55)
    c = mix(c, rgb('#857a6a') * (.8 + .4 * b[..., None]), ab * .85); c *= (1 - .55 * k)[..., None]
    speichern('putz', c, a * .8 + b * .5 - ab * 2.6 - k * .7, .82 + .1 * b, 1.3)

def beton():
    N = 512
    a, b = fbm(N, 4, 6, 131), fbm(N, 64, 2, 132); k = risse(N, 14, 133, .006)
    y, x = np.mgrid[0:N, 0:N] / N
    schal = 1 - glatt(0, .008, np.abs((y * 4) % 1 - .5) / 4 * 1.)
    nass = glatt(.5, .85, fbm(N, 6, 5, 135, fy=2))
    d1, _, _ = worley(N, 260, 137); loch = 1 - glatt(.004, .011, d1 * (1 + b))
    c = mix(rgb('#8c8980'), rgb('#6a665d'), a) * (.88 + .2 * b)[..., None]
    c = mix(c, c * np.array([.55, .56, .52]), nass * .7); c *= (1 - .45 * k - .5 * loch - .3 * schal)[..., None]
    speichern('beton', c, a + .5 * b - 2 * k - 1.8 * loch - 1.2 * schal, .9 - .5 * nass, 1.5)

def ziegel():
    N = 512; r = rng(141); H, W = 8, 4
    y, x = np.mgrid[0:N, 0:N] / N; ver = fbm(N, 20, 3, 142) - .5; ver2 = fbm(N, 20, 3, 143) - .5
    yy = y * H + ver * .10; rei = np.floor(yy).astype(int) % H
    xx = x * W + (rei % 2) * .5 + ver2 * .06; sp = np.floor(xx).astype(int) % W
    fy, fx = yy % 1, xx % 1
    d = np.minimum(np.minimum(fy, 1 - fy) / H, np.minimum(fx, 1 - fx) / W)
    st = glatt(.008, .017, d + .004 * ver)
    ton = r.random((H, W, 3)); t = ton[rei, sp]
    a, b = fbm(N, 8, 5, 144), fbm(N, 60, 2, 145)
    c = mix(rgb('#7e4331'), rgb('#4d2a21'), t[..., 0]) * (.75 + .5 * a)[..., None] * (.85 + .3 * b)[..., None]
    russ = glatt(.5, .9, fbm(N, 3, 5, 146)); c = mix(c, c * .4, russ * .7)
    c = mix(rgb('#7b7468') * (.6 + .5 * b[..., None]), c, st)
    speichern('ziegel', c, st * 3 + a * .9 + b * .6 + t[..., 1] * .5, .88, 1.4)

# ---------------------------------------------------------------- Fliesen und Stein
def fliesen(name, n, hell, dunkel, fuge, seed, rauf=.12, versatz=False, bruch=.06, N=512, br=1):
    r = rng(seed); y, x = np.mgrid[0:N, 0:N] / N
    yy = y * n; ri = np.floor(yy).astype(int) % n
    xx = x * n / br + (.5 * (ri % 2) if versatz else 0); ci = np.floor(xx).astype(int) % (n // br)
    fy, fx = yy % 1, xx % 1
    d = np.minimum(np.minimum(fy, 1 - fy), np.minimum(fx, 1 - fx) * br)
    st = glatt(.025, .07, d); kissen = glatt(.02, .22, d)
    z = r.random((n, n // br, 4))[ri, ci]
    a = fbm(N, 6, 5, seed + 1); krak = risse(N, 420, seed + 2, .004)
    c = mix(rgb(hell), rgb(dunkel), np.clip(z[..., 0] * .55 + .45 * a, 0, 1))
    weg = (z[..., 1] < bruch).astype(float); dreck = glatt(.45, .9, fbm(N, 4, 6, seed + 3))
    c = mix(c, c * np.array([.62, .55, .42]), dreck * .55); c *= (1 - .28 * krak * (1 - weg))[..., None]
    f = rgb(fuge) * (.55 + .6 * a[..., None]); c = mix(f, c, st); c = mix(c, f * 1.1, weg * .9)
    kipp = (z[..., 2] - .5) * fx * 1.4 + (z[..., 3] - .5) * fy * 1.4
    h = st * 1.4 + kissen * .9 + kipp * st - weg * st * 2.2 + .12 * a
    speichern(name, c, h, rauf + .5 * (1 - st) + .32 * dreck + .5 * weg, 1.5)

def schach(N=1024):
    y, x = np.mgrid[0:N, 0:N] / N
    def marm(seed, hell, dunkel, ader):
        w1, w2 = fbm(N, 4, 6, seed), fbm(N, 4, 6, seed + 1)
        v = np.abs(np.sin((x * 3 + y * 2 + w1 * 2.6) * 2 * np.pi * .5)); v2 = np.abs(np.sin((y * 4 - x * 2 + w2 * 3) * np.pi))
        c = mix(rgb(hell), rgb(dunkel), fbm(N, 3, 6, seed + 2))
        return mix(c, rgb(ader), (1 - glatt(0, .10, v)) * .6 + (1 - glatt(0, .05, v2)) * .35)
    A = marm(151, '#cfc8ba', '#a89f8e', '#6f675b'); B = marm(155, '#34302c', '#1b1917', '#7d7467')
    g = ((np.floor(x * 4) + np.floor(y * 4)) % 2)
    fx, fy = (x * 4) % 1, (y * 4) % 1; d = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy))
    st = glatt(.006, .014, d); r = rng(5).random((4, 4)); z = r[(y * 4).astype(int) % 4, (x * 4).astype(int) % 4]
    c = mix(A, B, g) * (.86 + .24 * z)[..., None]
    kr = glatt(.5, .85, fbm(N, 5, 6, 158)); c = mix(c, c * .72 + .03, kr * .5); c = mix(rgb('#2a2620'), c, st)
    speichern('schach', c, st * 1.2 + (z - .5) * (fx + fy) * .5, .10 + .38 * kr + .4 * (1 - st), 1.0)
    N2 = 512
    c = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).resize((N2, N2), Image.LANCZOS)) / 255.
    speichern('marmor', c, None, .16 + .2 * fbm(N2, 5, 4, 159))

def steinplatten():
    N = 512; n = 4
    y, x = np.mgrid[0:N, 0:N] / N; v = fbm(N, 14, 3, 161) - .5
    fy, fx = (y * n + v * .025) % 1, (x * n + v * .025) % 1
    z = rng(7).random((n, n, 3))[(np.floor(y * n + v * .025).astype(int)) % n, (np.floor(x * n + v * .025).astype(int)) % n]
    d = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)); st = glatt(.006, .024, d)
    a, b = fbm(N, 8, 6, 162), fbm(N, 50, 2, 163)
    c = mix(rgb('#7d776c'), rgb('#545048'), a * .6 + z[..., 0] * .4) * (.85 + .25 * b)[..., None]
    nass = glatt(.5, .85, fbm(N, 4, 5, 164)); c = mix(c, c * .6, nass * .6); c = mix(rgb('#26231f'), c, st)
    speichern('stein', c, st * 1.6 + a * 1.2 + b * .3 + (z[..., 1] - .5) * fx, .85 - .35 * nass, 1.2)

def fels():
    N = 512
    a, b = fbm(N, 3, 7, 171, gain=.58), fbm(N, 24, 4, 172); d1, d2, i = worley(N, 34, 173)
    k = glatt(0, .05, d2 - d1 + .05 * (b - .5)); z = rng(8).random(34)[i]
    h = a * 5 + k * 2 + z * 2 + b
    c = mix(rgb('#5d5a54'), rgb('#2f2e2c'), np.clip(1 - h / 8 + .1, 0, 1)); f = glatt(.6, .9, fbm(N, 5, 5, 174)); c = mix(c, rgb('#3d4a3a'), f * .5)
    speichern('fels', c, h, .55 + .35 * b, 1.6)
    r1, r2, _ = worley(N, 900, 175); s = glatt(0, .016, r1)
    c = mix(rgb('#4d3b2a'), rgb('#2a2018'), fbm(N, 10, 5, 176)) * (1.25 - .5 * s)[..., None]
    speichern('erde', c, (1 - s) * 2.4 + 2 * fbm(N, 20, 4, 177), .96, 1.4)
    kc = glatt(.0, .05, d2 - d1); K = mix(rgb('#1c1b18'), rgb('#3a3835'), z * .7 + .3 * b)
    speichern('kohle', K, kc * 3 + z * 4 * a + b, .35 + .4 * b, 1.6)

# ---------------------------------------------------------------- Metall
def metall():
    N = 512
    a, b = fbm(N, 5, 6, 181), fbm(N, 80, 2, 182); rf = fbm(N, 9, 6, 183, gain=.68); ro = glatt(.62, .74, rf); kr = fbm(N, 3, 3, 184, fy=220)
    rost = mix(rgb('#63391f'), rgb('#2f1d13'), .6 * b + .4 * a)
    c = mix(mix(rgb('#4b4c4a'), rgb('#2e2f2e'), a), rost, ro)
    speichern('eisen', c, -ro * .6 + b * ro * 1.6 + a * .5, .42 + .45 * ro + .12 * b, 1.4)
    c = mix(mix(rgb('#8f9a8e'), rgb('#6d786c'), a), rost, ro * .9); kante = glatt(.58, .62, rf) - ro
    c = mix(c, c * .75, np.clip(kante, 0, 1) * .6)
    speichern('lack', c, -ro * 1.6 + b * ro * 1.4, .32 + .55 * ro, 1.4)
    c = mix(rgb('#b8904a'), rgb('#7e5c28'), a) * (.86 + .22 * kr)[..., None]; an = glatt(.55, .9, fbm(N, 6, 6, 185)); c = mix(c, rgb('#4d3d20'), an * .7)
    speichern('messing', c, kr * .4, .26 + .36 * an + .1 * kr, .8)
    ab = glatt(.80, .82, fbm(N, 9, 6, 187, gain=.6)); c = mix(mix(rgb('#d6d3c8'), rgb('#bdb8a8'), a), rgb('#33261c'), ab)
    gl = glatt(.5, .95, fbm(N, 6, 5, 188, fy=2)); c = mix(c, c * np.array([.75, .66, .5]), gl * .55)
    speichern('emaille', c, -ab * 1.8, .14 + .6 * ab + .2 * gl, 1.3)

# ---------------------------------------------------------------- Stoff, Leder, Papier
def stoffe():
    N = 512; y, x = np.mgrid[0:N, 0:N] / N
    w = .5 + .25 * np.sin(x * 2 * np.pi * 128) * np.sign(np.sin(y * 2 * np.pi * 64)) + .25 * np.sin(y * 2 * np.pi * 128)
    a, f = fbm(N, 4, 6, 191), glatt(.5, .95, fbm(N, 3, 6, 192))
    falte = fbm(N, 4, 4, 193, fy=9)
    c = mix(rgb('#c9c1b0'), rgb('#aaa08d'), a) * (.86 + .16 * w)[..., None]; c = mix(c, c * np.array([.68, .57, .42]), f * .6)
    speichern('leinen', c, falte * 5 + w * .5, .92, 1.2)
    fl = fbm(N, 128, 2, 195, fy=40); st = fbm(N, 5, 5, 196)
    c = np.ones((N, N, 3)) * .62 * (.62 + .4 * fl + .32 * st)[..., None]; speichern('samt', c, fl * 1.2 + st * 1.5, .86, 1.2)
    d1, d2, _ = worley(N, 1500, 197); na = glatt(0, .012, d2 - d1); k = risse(N, 60, 198, .01); ab = glatt(.6, .9, st)
    c = np.ones((N, N, 3)) * rgb('#a5988a') * (.55 + .35 * na + .25 * st)[..., None]; c = mix(c, rgb('#c9b496'), ab * .35); c *= (1 - .4 * k)[..., None]
    speichern('leder', c, na * 1.1 - k * 1.4 + st, .42 + .25 * ab, 1.2)
    # Polsterwand der Zelle: Rauten mit Knoepfen
    u, v = (x * 4 + y * 4) % 1, (x * 4 - y * 4) % 1
    p = np.sin(u * np.pi) * np.sin(v * np.pi); knopf = np.exp(-((np.minimum(u, 1 - u)) ** 2 + (np.minimum(v, 1 - v)) ** 2) / .0018)
    c = mix(rgb('#b9b09a'), rgb('#8f866f'), a) * (.6 + .45 * np.sqrt(np.clip(p, 0, 1)) + .05 * w)[..., None]
    c = mix(c, c * np.array([.55, .45, .33]), f * .7); c = mix(c, rgb('#4a4032'), knopf)
    speichern('polster', c, np.sqrt(np.clip(p, 0, 1)) * 26 - knopf * 5, .85, .8)

def buecher():
    N = 512; r = rng(201); im = np.zeros((N, N, 3)); h = np.zeros((N, N)); ra = np.ones((N, N)) * .7
    far = ['#5a2a22', '#2e3b2c', '#3a2d1c', '#25304a', '#6a5230', '#40222c', '#4b4437', '#7a6a4c', '#2c2622']
    for reihe in range(2):
        y0 = reihe * N // 2; x = 0
        while x < N:
            b = int(r.integers(14, 38)); b = min(b, N - x) if N - x - b > 12 else N - x
            H = int(r.integers(N * .36, N * .47)); f = rgb(far[r.integers(len(far))]) * r.uniform(.75, 1.35)
            X = np.arange(b); rund = np.sin((X + .5) / b * np.pi) ** .45
            t = y0 + N // 2 - H
            col = f[None, None] * (.35 + .75 * rund)[None, :, None] * (.85 + .3 * r.random((H, 1, 1)) * .4)
            im[t:t+H, x:x+b] = col; h[t:t+H, x:x+b] = rund * 6; ra[t:t+H, x:x+b] = .55
            gold = rgb('#b8954e')
            for q in (.10, .14, .84, .88):
                if r.random() < .75: yy = t + int(q * H); im[yy:yy+2, x+1:x+b-1] = gold * (.4 + .6 * rund[1:-1, None])
            if r.random() < .7:
                ya, yb = t + int(.24 * H), t + int(.42 * H); im[ya:yb, x+2:x+b-2] = im[ya:yb, x+2:x+b-2] * .55
                for l in range(ya + 5, yb - 4, 6): im[l:l+2, x+5:x+b-5] = gold * .8
            for q in np.arange(.2, .95, .19):
                if f.sum() < 1.0: h[t+int(q*H):t+int(q*H)+4, x:x+b] += 2
            x += b
    st = fbm(N, 6, 5, 203); im *= (.75 + .4 * st)[..., None]
    speichern('buecher', im, h, ra, 1.0)

def teppiche():
    q = os.path.join(HIER, '..', 'Resources')
    for alt, neu in (('rug_red', 'teppich_rot'), ('rug_blue', 'teppich_blau'), ('rug_gold', 'teppich_gold'), ('runner', 'laeufer')):
        a = np.asarray(Image.open(f'{q}/{alt}.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)) / 255.
        N = 1024; ab = glatt(.5, .9, fbm(N, 3, 6, 211)); w = fbm(N, 256, 1, 212)
        g = a.mean(-1, keepdims=True); c = mix(a, g * .7 + a * .3, ab * .55) * (.8 + .3 * w)[..., None]; c = mix(c, c * .5, glatt(.6, .9, fbm(N, 5, 5, 213)) * .5)
        c = np.asarray(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)) / 255.
        speichern(neu, c, fbm(512, 170, 1, 214) * 1.6 + c.mean(-1) * .8, .97, 1.2)

# ---------------------------------------------------------------- Gemaelde: Pinselstriche ueber einer Vorlage
def malen(vorlage, seed, stufen=((16, 5, 900), (8, 3, 2600), (4, 1.6, 6000))):
    W, H = vorlage.size; r = rng(seed)
    a = np.asarray(vorlage.filter(ImageFilter.GaussianBlur(2)).convert('L')) / 255.
    gx, gy = ndi.sobel(ndi.gaussian_filter(a, 4), 1), ndi.sobel(ndi.gaussian_filter(a, 4), 0)
    ziel = np.asarray(vorlage).astype(float)
    bild = vorlage.filter(ImageFilter.GaussianBlur(12)).copy(); d = ImageDraw.Draw(bild)
    for L, B, n in stufen:
        src = np.asarray(vorlage.filter(ImageFilter.GaussianBlur(B)))
        for _ in range(n):
            x, y = int(r.integers(0, W)), int(r.integers(0, H)); w = math.atan2(gx[y, x], -gy[y, x]) + r.normal(0, .35)
            if abs(gx[y, x]) + abs(gy[y, x]) < .02: w = r.uniform(-.5, .5) + .6
            c = src[y, x] * r.uniform(.86, 1.14) + r.normal(0, 4, 3)
            dx, dy = math.cos(w) * L, math.sin(w) * L
            d.line([(x - dx, y - dy), (x, y), (x + dx * .9, y + dy * 1.1)], fill=tuple(int(np.clip(v, 0, 255)) for v in c), width=max(1, int(B * 2 * r.uniform(.6, 1.2))), joint='curve')
    return bild

def verlauf(W, H, oben, unten, mitte=None):
    y = np.linspace(0, 1, H)[:, None, None]; c = rgb(oben) * (1 - y) + rgb(unten) * y; c = np.broadcast_to(c, (H, W, 3)).copy()
    return c

def sm(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def kopf_sdf(P, art):
    """Kopf und Schultern als Abstandsfunktion (Meter, Gesicht zeigt nach +z). Rueckgabe Abstand und Stoff: 0 Haut 1 Haar 2 Rock 3 Kragen 4 Auge 5 Lippe"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); frau = art == 'frau'
    def el(X, cx, cy, cz, a, b, c): q = np.sqrt(((X - cx) / a) ** 2 + ((y - cy) / b) ** 2 + ((z - cz) / c) ** 2); return (q - 1) * min(a, b, c)
    def ka(X, a, b, ra, rb):
        a, b = np.array(a), np.array(b); d = b - a; t = np.clip(((X - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d @ d), 0, 1); return np.sqrt((X - a[0] - t * d[0]) ** 2 + (y - a[1] - t * d[1]) ** 2 + (z - a[2] - t * d[2]) ** 2) - (ra + (rb - ra) * t)
    h = el(x, 0, .035, -.012, .076, .098, .094); h = sm(h, el(x, 0, -.05, .026, .050 if frau else .056, .062, .056), .045); h = sm(h, el(ax, .043, -.012, .052, .024, .022, .022), .03)
    h = sm(h, ka(ax, (.010, .031, .080), (.048, .034, .062), .009, .008), .018); h = sm(h, ka(x, (0, -.099, .058), (0, -.094, .066), .015, .013), .03)
    h = -sm(-h, el(ax, .031, .012, .100, .017, .013, .020), .014)
    h = sm(h, ka(x, (0, .022, .079), (0, -.020, .104), .0075, .0105), .012); h = sm(h, el(ax, .0115, -.025, .091, .0075, .0065, .009), .008)
    h = sm(h, el(ax, .081, .000, -.006, .010, .027, .017), .008); lid = np.maximum(el(ax, .031, .012, .0665, .0172, .0172, .0172), .0155 + .0 * y - (y - .0) * 1.0); h = sm(h, lid, .004)
    lip = np.minimum(ka(ax, (0, -.0535, .0905), (.021, -.0565, .077), .0048, .002), ka(ax, (0, -.0615, .089), (.018, -.0585, .078), .0058, .002)); h = sm(h, lip + .002, .008)
    n = ka(x, (0, -.07, -.022), (0, -.19, -.03), .043 if frau else .053, .05); h = sm(h, n, .025)
    D = [h]; auge = el(ax, .031, .012, .0665, .0157, .0157, .0157)
    if frau: hr = np.maximum(sm(el(x, 0, .052, -.030, .088, .098, .096), el(x, 0, .02, -.105, .045, .045, .042), .03), z - .058 + 1.5 * np.maximum(.095 - y, 0) - 9 * np.maximum(ax - .058, 0)); hr = np.minimum(hr, np.maximum(el(ax, .078, .015, -.01, .017, .062, .048), -.03 - y))
    else: hr = np.maximum(el(x, 0, .046, -.018, .083, .100, .099), z - .040 - 2.2 * np.maximum(y - .098, 0) + 1.8 * np.maximum(.085 - y, 0)); hr = np.minimum(hr, np.maximum(el(ax, .078, .01, -.012, .010, .05, .03), .0))
    if art == 'bart': hr = np.minimum(hr, ka(ax, (.002, -.043, .094), (.036, -.058, .070), .0075, .0035)); hr = np.minimum(hr, el(x, 0, -.108, .060, .017, .026, .016))
    if not frau: hr = np.minimum(hr, ka(ax, (.017, .0335, .0935), (.045, .036, .076), .0032, .002))
    else: hr = np.minimum(hr, ka(ax, (.017, .0335, .0925), (.045, .036, .076), .0018, .001))
    ro = sm(el(x, 0, -.36, -.05, .215 if not frau else .18, .165, .105), ka(ax, (.05, -.185, -.04), (.17, -.25, -.05), .035, .05), .05)
    ro = sm(ro, np.maximum(np.sqrt((x / (.20 if not frau else .165)) ** 2 + ((z + .05) / .10) ** 2) * .10 - .10, y + .32), .06); ro = ro + .0011 * np.sin(x * 60 + np.sin(y * 17) * 2.2) * glatt(-.2, -.3, y)
    kr = np.maximum(np.abs(ka(x, (0, -.150, -.022), (0, -.205, -.012), .058, .070)) - .005, np.maximum(y + .145 + .35 * np.maximum(z, 0), -.215 - y))
    if not frau: kr = np.minimum(kr, np.maximum(el(x, 0, -.24, .045, .032 * 1.0, .06, .018), -.32 - y))
    A = np.stack([h, hr, ro, kr, auge, np.where(lip < h + .0035, h - 1e-4, 9.)], -1); k = A.argmin(-1); return A.min(-1), k
def portrait(seed, haut, rock, grund, kragen, art, haar='#3b332b', gier=.45):
    W, H = 256, 340; r = rng(seed); y, x = np.mgrid[0:H, 0:W]; u, v = (x / W - .5) * .50, .185 - y / H * .50 * H / W; ca, sa = math.cos(gier), math.sin(gier)
    o = np.stack([u, v, np.full_like(u, .5)], -1); d = np.stack([u * .18, v * .18, np.full_like(u, -1.)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True)
    def sdf(P): Q = P.copy(); ob = glatt(-.20, -.12, P[..., 1])[..., None]; dr = np.stack([P[..., 0] * ca - P[..., 2] * sa, P[..., 1], P[..., 0] * sa + P[..., 2] * ca], -1); g2 = gier * .4; du = np.stack([P[..., 0] * math.cos(g2) - P[..., 2] * math.sin(g2), P[..., 1], P[..., 0] * math.sin(g2) + P[..., 2] * math.cos(g2)], -1); return kopf_sdf(dr * ob + du * (1 - ob), art)
    t = np.zeros((H, W)); 
    for _ in range(60): D, k = sdf(o + d * t[..., None]); t = np.minimum(t + D * .7, 1.2)
    P = o + d * t[..., None]; D, k = sdf(P); da = (D < .004) & (t < 1.1); e = .0012
    N = np.stack([sdf(P + np.eye(3)[i] * e)[0] - sdf(P - np.eye(3)[i] * e)[0] for i in range(3)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    L = np.array([-.62, .52, .60]); L /= np.linalg.norm(L); s = np.ones((H, W)); q = np.full((H, W), .012)
    for _ in range(22): h = sdf(P + N * .003 + L * q[..., None])[0]; s = np.minimum(s, np.clip(h * 14 / q, 0, 1)); q += np.clip(h, .004, .03)
    diff = np.clip(N @ L, 0, 1) * (.15 + .85 * s); auf = np.clip(N[..., 1] * .5 + .5, 0, 1); gegen = np.clip(N @ np.array([.8, .1, .2]), 0, 1); glanz = np.clip(N @ ((L + [0, 0, 1]) / np.linalg.norm(L + [0, 0, 1])), 0, 1)
    F = np.stack([rgb(haut), rgb(haar), rgb(rock), rgb(kragen), rgb('#d8d0c0'), rgb(haut) * np.array([.86, .52, .48])]) ** 2.2; c = F[k]
    # Iris dort, wo der Blick den Betrachter trifft
    iris = (k == 4) * glatt(.86, .90, N @ np.array([0, .02, 1.])); c = mix(c, rgb('#2a2018') ** 2.2, iris * .95); c = mix(c, c * np.array([1.25, .78, .68]), (k == 0) * np.clip(1 - np.abs(P[..., 1] + .012) / .03, 0, 1) * .45)
    f = c * (diff[..., None] * np.array([1.5, 1.25, .92]) + (auf * .10 + .03)[..., None] * np.array([.8, .9, 1.]) + (gegen * .12)[..., None] * np.array([1., .7, .5])) + ((glanz ** 26 * s * np.where(k == 4, .9, np.where(k == 1, .12, .07))))[..., None]
    g = rgb(grund) ** 2.2 * (.12 + .75 * np.exp(-(((u + .06) / .15) ** 2 + ((v - .02) / .19) ** 2)))[..., None] * (.8 + .5 * fbm(1024, 6, 5, seed)[:H, :W, None]); f = np.where(da[..., None], f, g); f = (f / (f + .55) * 1.55); c = np.clip(f, 0, 1) ** (1 / 2.2)
    im = Image.fromarray((c * 255).astype(np.uint8)).resize((W * 2, H * 2), Image.LANCZOS)
    if art == 'verwischt':         # das Gesicht ist quer verwischt
        a = np.asarray(im).astype(float); s = np.zeros_like(a); y, x = np.mgrid[0:H * 2, 0:W * 2]
        for k in range(-34, 35): s += np.roll(np.roll(a, k, 1), int(abs(k) * .35), 0)
        s /= 69; m = np.exp(-(((x / 512 - .5) / .16) ** 2 + ((y / 680 - .36) / .12) ** 2) ** 2)[..., None]; im = Image.fromarray((a * (1 - m) + s * m).astype(np.uint8))
    fein = np.asarray(im.resize((256, 340), Image.LANCZOS)).astype(float); grob = np.asarray(malen(im, seed).resize((256, 340), Image.LANCZOS)).astype(float); m = .55 * np.exp(-((np.mgrid[0:340, 0:256][1] / 256 - .5) / .2) ** 2 - ((np.mgrid[0:340, 0:256][0] / 340 - .37) / .16) ** 2)[..., None]
    return Image.fromarray(np.clip(grob * (1 - m) + fein * m, 0, 255).astype(np.uint8))

def landschaft(seed, art):
    W, H = 341 * 2, 256 * 2; y, x = np.mgrid[0:H, 0:W]; u, v = x / W, y / H; N = 1024
    n = fbm(N, 4, 6, seed)[:H, :W]; n2 = fbm(N, 3, 5, seed + 1, fy=8)[:H, :W]
    if art == 'haus':
        c = verlauf(W, H, '#1c2430', '#6d6a58'); c = mix(c, rgb('#a59a78'), n2 * np.exp(-((v - .45) / .2) ** 2) * .8)
        berg = v > .52 + .08 * np.sin(u * 5 + 1) + .05 * n; c = mix(c, rgb('#20271f'), berg * 1.)
        ha = (np.abs(u - .55) < .13) & (v > .36) & (v < .60); da = (v > .28) & (v < .36) & (np.abs(u - .55) < .15 * (v - .24) / .12); c = mix(c, rgb('#15140f'), (ha | da) * 1.)
        for i in range(5):
            for j in range(2): f = (np.abs(u - .45 - i * .05) < .008) & (np.abs(v - .42 - j * .09) < .022); c = mix(c, rgb('#d79a3c') if (i + j) % 3 else rgb('#3a2c18'), f * 1.)
        for uu, hh in ((.08, .30), (.15, .22), (.21, .27), (.80, .24), (.87, .33), (.94, .26)): c = mix(c, rgb('#141a14'), glatt(0, .012, (v - (.60 - hh)) * .20 * (1 + .35 * np.sin(v * 130)) - np.abs(u - uu)) * (v < .66) * 1.)
        c = mix(c, rgb('#efe6c4'), glatt(0, .008, .042 - np.sqrt(((u - .27) * W / H) ** 2 + (v - .17) ** 2))); c = mix(c, rgb('#8a7c5c'), (np.abs(u - .55 - .10 * np.sin((v - .6) * 9)) < .012 + .10 * (v - .6)) * (v > .60) * .8)
    elif art == 'see':
        c = verlauf(W, H, '#3a3d3a', '#17201f'); c = mix(c, rgb('#8a8466'), np.exp(-((v - .42) / .1) ** 2 - ((u - .4) / .3) ** 2) * .9)
        c = mix(c, rgb('#10140f'), ((v > .40 - .10 * n) & (v < .48)) * 1.); c = mix(c, rgb('#5d5e4d'), (v > .48) * n2 * .5)
        for k, uu in enumerate((.25, .33, .41, .52, .6)): c = mix(c, rgb('#0b0c0a'), np.exp(-((u - uu) / .008) ** 2 - ((v - .62 - .02 * (k % 2)) / .06) ** 2) * .95)
    else:
        c = verlauf(W, H, '#0f0e0d', '#231811'); c = mix(c, rgb('#5d452a'), (v > .68) * (.5 + .5 * n[..., None])[..., 0])
        for (a, b, rr, f) in ((.38, .58, .1, '#7c2a1c'), (.52, .6, .085, '#8a6a26'), (.62, .56, .09, '#41502a'), (.47, .47, .075, '#6b1f1a')):
            d = np.sqrt(((u - a) * W / H) ** 2 + (v - b) ** 2) / rr; c = mix(c, rgb(f) * np.clip(1.2 - .9 * np.sqrt(((u - a + .02) * W / H) ** 2 + (v - b + .03) ** 2) / rr, .1, 1.3)[..., None], d < 1)
        c = mix(c, rgb('#b5ab8f'), np.exp(-((u - .8) / .045) ** 2) * (v > .3) * (v < .7) * .7)
    l = np.clip(c, 0, 1) ** 2.2
    for _ in range(6): l = l * (.16 / np.clip(l / (1 + .5 * l), 0, 1).mean()) ** .8
    c = np.clip(l / (1 + .5 * l), 0, 1) ** (1 / 2.2)
    return malen(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)), seed).resize((341, 256), Image.LANCZOS)

def plakat(titel, zeilen, seed, W=256, H=424):
    S = 2; im = Image.new('RGB', (W * S, H * S), '#b9ab86'); d = ImageDraw.Draw(im); F = '/usr/share/fonts/truetype/liberation/LiberationSerif-%s.ttf'
    d.rectangle([14*S, 14*S, (W-14)*S, (H-14)*S], outline='#3a2f22', width=3); d.rectangle([19*S, 19*S, (W-19)*S, (H-19)*S], outline='#3a2f22', width=1)
    g = 27; 
    while True:
        f = ImageFont.truetype(F % 'Bold', g * S)
        if d.textlength(titel, font=f) < (W - 56) * S or g < 12: break
        g -= 1
    d.text((W * S / 2, 52 * S), titel, fill='#2a2018', font=f, anchor='mm'); d.line([(50*S, 74*S), ((W-50)*S, 74*S)], fill='#2a2018', width=2)
    y = 104
    for z in zeilen:
        f = ImageFont.truetype(F % ('Bold' if z.startswith('*') else 'Regular'), 15 * S); d.text((W * S / 2, y * S), z.lstrip('*'), fill='#33281d', font=f, anchor='mm'); y += 25
    d.ellipse([(W/2-30)*S, (H-104)*S, (W/2+30)*S, (H-44)*S], outline='#5b2a22', width=4); d.text((W*S/2, (H-74)*S), 'S N', fill='#5b2a22', font=ImageFont.truetype(F % 'Bold', 20*S), anchor='mm')
    a = np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.; n = fbm(512, 3, 6, seed)[:H, :W]; m = glatt(.55, .85, fbm(512, 5, 6, seed + 1)[:H, :W])
    y, x = np.mgrid[0:H, 0:W]; r = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)) / 40.
    a = a * (.72 + .35 * n)[..., None]; a = mix(a, a * np.array([.55, .43, .28]), m * .7); a *= (.55 + .45 * np.clip(r, 0, 1))[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))

def bilder():
    N = 1024; at = Image.new('RGB', (N, N), '#111')
    for i, (h, r, g, k, art, ha, gi) in enumerate((('#d0a27c', '#3a3430', '#8a6a42', '#ded6c4', 'bart', '#8a8278', .42), ('#d8b090', '#5e2229', '#6d6048', '#d8cba8', 'frau', '#4a2c1a', -.40), ('#c89c74', '#2c3646', '#7a5c38', '#ded6c4', 'verwischt', '#4a3a2c', .30), ('#d6ae8c', '#23443a', '#626450', '#d8cdb0', 'frau', '#2c2019', .48))):
        at.paste(portrait(300 + i, h, r, g, k, art, ha, gi), (i * 256, 0))
    for i, a in enumerate(('haus', 'see', 'stillleben')): at.paste(landschaft(320 + i * 7, a), (i * 341, 342))
    P = (('KURORDNUNG', ['*Nachtruhe', '20 Uhr 15', '', 'Das Sprechen', 'im Dauerschlafsaal', 'ist untersagt.', '', 'Die Direktion']),
         ('BADEHAUS', ['*Schwimmhalle', 'täglich 7 – 19 Uhr', '', 'Beckentiefe 1,30 m', 'Quellwasser 34 °C', '', 'Nur mit Badeaufsicht', '']),
         ('DAUERSCHLAF', ['*Die Kur der Zukunft', '', '14 Tage Ruhe', 'heilen, was Jahre', 'zerrüttet haben.', '', 'Dr. Aurel Nacht', '']),
         ('RUHE', ['', 'Wer schläft,', 'wird nicht geweckt.', '', 'Wer wach ist,', 'verhält sich still.', '', '']))
    for i, (t, z) in enumerate(P): at.paste(plakat(t, z, 400 + i * 3), (i * 256, 600))
    a = np.asarray(at) / 255.; l = fbm(N, 200, 2, 420); 
    speichern('bilder', a, a.mean(-1) * 2 + l * .5, .45 + .2 * l, 1.0, q=90)

# ---------------------------------------------------------------- Aussen, Regen, Wasser
def wald():
    W, H = 2048, 512; r = rng(501); y, x = np.mgrid[0:H, 0:W]; im = np.zeros((H, W)); 
    lay = Image.new('L', (W, H), 0)
    out = np.zeros((H, W, 3))                     # R = nah, G = mittel, B = fern
    for ch, (n, h0, h1, b) in enumerate(((16, 300, 500, 90), (34, 200, 330, 60), (70, 110, 190, 36))):
        S = 2; im = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(im)
        for _ in range(n):
            cx = r.integers(0, W); h = r.integers(h0, h1); bb = b * h / h1; kahl = r.random() < .3 and ch < 2
            for off in (-W, 0, W):
                X = cx + off
                if kahl:
                    def ast(px, py, w, L, t):
                        if L < 7: return
                        ex, ey = px + math.sin(w) * L, py - math.cos(w) * L; d.line([(px*S, py*S), (ex*S, ey*S)], fill=255, width=max(1, int(t * S)))
                        rr = np.random.default_rng(int(abs(cx * 7 + L * 131 + w * 977)) % 2**31)
                        for k in range(rr.integers(2, 4)): ast(ex, ey, w + rr.uniform(-.75, .75), L * rr.uniform(.6, .82), t * .66)
                    ast(X, H, 0, h * .27, 9 - 2.5 * ch)
                else:
                    d.line([(X*S, H*S), (X*S, (H-h)*S)], fill=255, width=3)
                    rr = np.random.default_rng(int(cx)); k = 0; yy = H - h
                    while yy < H:
                        t = (yy - (H - h)) / h; w = bb * t ** .85 * rr.uniform(.75, 1.15) + 2
                        d.polygon([(X*S, (yy-9)*S), ((X-w)*S, (yy+w*.38+4)*S), ((X-w*.45)*S, (yy+3)*S), (X*S, (yy+7)*S), ((X+w*.5)*S, (yy+3)*S), ((X+w*rr.uniform(.8,1.1))*S, (yy+w*.38+4)*S)], fill=255); yy += 7 + 9 * t
        out[..., ch] = np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.
    Image.fromarray((out * 255).astype(np.uint8)).resize((1024, 256), Image.LANCZOS).save(f'{AUS}/wald.jpg', quality=88, subsampling=0); print('wald')

def regen():
    """RG = Normale der Tropfen, B = Maske (fuer das Fensterglas)"""
    N = 512; r = rng(511); h = np.zeros((N, N)); y, x = np.mgrid[0:N, 0:N]
    for _ in range(620):
        cx, cy, R = r.integers(0, N), r.integers(0, N), r.uniform(1.6, 7.5) * r.random() ** .4 + 1.2
        k = int(R * 2 + 3); ys, xs = np.arange(cy - k, cy + k + 1), np.arange(cx - k, cx + k + 1); Y, X = np.meshgrid(ys, xs, indexing='ij')
        d = np.sqrt(((X - cx) / R) ** 2 + ((Y - cy) / (R * r.uniform(1, 1.5))) ** 2); b = np.sqrt(np.clip(1 - d * d, 0, 1)) * R
        h[Y % N, X % N] = np.maximum(h[Y % N, X % N], b)
    n = normale(h, .55); m = np.clip(h / 2, 0, 1)
    Image.fromarray((np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, m], -1) * 255 + .5).astype(np.uint8)).save(f'{AUS}/regen.png'); print('regen')
    N = 256; h = fbm(N, 6, 4, 521) + .5 * fbm(N, 14, 3, 522); n = normale(blur(h, 1.2), 9)
    Image.fromarray((np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, fbm(N, 4, 5, 523)], -1) * 255 + .5).astype(np.uint8)).save(f'{AUS}/wellen.png'); print('wellen')

ALLE = dict(dielen=dielen, parkett=parkett, holz=holz, taefelung=taefelung, tapeten=tapeten, putz=putz, beton=beton, ziegel=ziegel,
    fliesen=lambda: (fliesen('fliese_wand', 8, '#d3d0c4', '#b4b09f', '#5d5648', 221, versatz=True, br=2),
                     fliesen('fliese_boden', 6, '#a9a596', '#7f7b6d', '#3a362d', 231, rauf=.2, bruch=.03),
                     fliesen('mosaik', 16, '#8fb7b4', '#4d7f82', '#33423f', 241, rauf=.1, bruch=.02)),
    schach=schach, stein=steinplatten, fels=fels, metall=metall, stoffe=stoffe, buecher=buecher, teppiche=teppiche, bilder=bilder, wald=wald, regen=regen)

if __name__ == '__main__':
    P = os.path.join(HIER, '..', 'web', 'js', 'daten_farben.js')
    if os.path.exists(P): FARBEN.update(json.loads(open(P).read().split('=', 1)[1].rstrip().rstrip(';')))
    for k in (sys.argv[1:] or ALLE): ALLE[k]()
    open(P, 'w').write('// Erzeugt von web-tools/texturen.py - nicht von Hand aendern\nexport const FARBEN = ' + json.dumps(FARBEN) + ';\n')
