#!/usr/bin/env python3
"""Baut die Figuren aus dem MakeHuman-Koerper (CC0) und Kleidern der Gemeinschaft (CC0) nach web/fig/.

  <name>.bin   Netz mit Knochengewichten,  <name>.webp Farbe (Alpha fuer Haar),  <name>_n.webp Normale + Rauheit

Der Koerper entsteht aus Formzielen (Alter, Gewicht, Gesicht), die Kleider folgen ihm ueber ihre
Bezugspunkte. Alle Teile teilen sich ein Bild je Figur; sichtbare Flaechen werden neu gepackt.
Vorlagen liegen in ~/.cache/koerper (siehe README). Aufruf: python3 web-tools/koerper.py [name ...]
"""
import json, os, re, sys, glob
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import texturen as T
from texturen import fbm, glatt, rgb, blur

L = os.path.expanduser('~/.cache/koerper'); D = f'{L}/makehuman-master/makehuman/data'
AUS = os.path.join(T.HIER, '..', 'web', 'fig')

# ---------------------------------------------------------------- Einlesen
def obj(p):
    v, vt, F, U, G = [], [], [], [], []; g = ''
    for z in open(p, errors='replace'):
        t = z.split()
        if not t: continue
        if t[0] == 'v': v.append([float(q) for q in t[1:4]])
        elif t[0] == 'vt': vt.append([float(q) for q in t[1:3]])
        elif t[0] in 'go' and len(t) > 1: g = t[1]
        elif t[0] == 'f':
            q = [w.split('/') for w in t[1:]]; i = [int(w[0]) - 1 for w in q]; u = [int(w[1]) - 1 if len(w) > 1 and w[1] else 0 for w in q]
            for k in range(1, len(i) - 1): F.append((i[0], i[k], i[k + 1])); U.append((u[0], u[k], u[k + 1])); G.append(g)
    return np.array(v), np.array(vt) if vt else np.zeros((1, 2)), np.array(F), np.array(U), np.array(G)
_Z = {}
def ziel(name):
    if name not in _Z:
        q = f'{D}/targets/{name}.target'; m = [z.split() for z in open(q) if z.strip() and z[0] != '#']; _Z[name] = (np.array([int(z[0]) for z in m], int), np.array([[float(w) for w in z[1:4]] for z in m]).reshape(-1, 3))
    return _Z[name]
class Koerper:
    """g: male/female, alter 0 = 25 Jahre .. 1 = 90, muskel/gewicht/groesse -1..1, dazu einzelne Formziele"""
    def __init__(s, g, alter=0, muskel=0, gewicht=0, groesse=0, ideal=0, ziele={}):
        s.v, s.vt, s.F, s.U, s.G = obj(f'{D}/3dobjs/base.obj'); s.v = s.v.copy()
        def plus(n, w):
            if abs(w) > 1e-3: i, d = ziel(n); s.v[i] += d * w
        def teil(x, a, b, c): return [(b, 1 - abs(x))] + ([(c, x)] if x > 0 else [(a, -x)] if x < 0 else [])
        for al, wa in (('young', 1 - alter), ('old', alter)):
            plus(f'macrodetails/caucasian-{g}-{al}', wa)
            for m, wm in teil(muskel, 'minmuscle', 'averagemuscle', 'maxmuscle'):
                for k, wk in teil(gewicht, 'minweight', 'averageweight', 'maxweight'):
                    plus(f'macrodetails/universal-{g}-{al}-{m}-{k}', wa * wm * wk)
                    if groesse: plus(f'macrodetails/height/{g}-{al}-{m}-{k}-{"max" if groesse > 0 else "min"}height', wa * wm * wk * abs(groesse))
                    if ideal: plus(f'macrodetails/proportions/{g}-{al}-{m}-{k}-{"ideal" if ideal > 0 else "uncommon"}proportions', wa * wm * wk * abs(ideal))
        for n, w in ziele.items(): plus(n, w)
        s.v *= .1; k = np.char.startswith(s.G.astype(str), 'joint') | np.char.startswith(s.G.astype(str), 'helper'); s.koerper = ~k; b = s.F[s.koerper]; s.unten = s.v[np.unique(b)][:, 1].min(); s.v[:, 1] -= s.unten
        sk = json.load(open(f'{D}/rigs/default.mhskel')); s.gel = {n: s.v[i].mean(0) for n, i in sk['joints'].items()}; s.sk = sk['bones']
        W = json.load(open(f'{D}/rigs/default_weights.mhw'))['weights']; s.w = np.zeros((len(s.v), len(KNOCHEN)))
        for n, l in W.items():
            b = zuordnung(n)
            if b is None: continue
            for q, wt in ([(b, 1)] if isinstance(b, int) else b): a = np.array(l); s.w[a[:, 0].astype(int), q] += a[:, 1] * wt
        s.w /= np.maximum(s.w.sum(1, keepdims=True), 1e-6)
    def kopf(s, n): return s.gel[s.sk[n]['head']]
    def ende(s, n): return s.gel[s.sk[n]['tail']]

# ---------------------------------------------------------------- Skelett des Spiels
KNOCHEN = ['becken', 'lende', 'brust', 'brust2', 'hals', 'kopf'] + [n + s for s in 'LR' for n in ('schulter', 'oberarm', 'unterarm', 'dreh', 'hand', 'finger', 'finger2', 'daumen', 'schenkel', 'wade', 'fuss', 'zeh')]
ELTERN = {'becken': None, 'lende': 'becken', 'brust': 'lende', 'brust2': 'brust', 'hals': 'brust2', 'kopf': 'hals', 'schulter': 'brust2', 'oberarm': 'schulter', 'unterarm': 'oberarm', 'dreh': 'unterarm', 'hand': 'unterarm', 'finger': 'hand', 'finger2': 'finger', 'daumen': 'hand', 'schenkel': 'becken', 'wade': 'schenkel', 'fuss': 'wade', 'zeh': 'fuss'}
KI = {n: i for i, n in enumerate(KNOCHEN)}
def eltern(n):
    if n == 'becken': return -1
    if n in ELTERN: return KI[ELTERN[n]]
    e = ELTERN[n[:-1]]; return KI[e] if e in KI else KI[e + n[-1]]
def zuordnung(n):
    s = n[-1] if n.endswith(('.L', '.R')) else ''; b = n[:-2] if s else n
    r = {'root': 'becken', 'spine05': 'becken', 'spine04': 'lende', 'spine03': 'lende', 'spine02': 'brust', 'spine01': 'brust2', 'breast': 'brust', 'neck01': 'hals', 'neck02': 'hals', 'neck03': 'hals', 'pelvis': 'becken'}.get(b)
    if r: return KI[r]
    if s:
        r = {'clavicle': 'schulter', 'shoulder01': 'schulter', 'upperarm01': 'oberarm', 'upperarm02': 'oberarm', 'lowerarm01': 'unterarm', 'lowerarm02': 'dreh', 'wrist': 'hand', 'upperleg01': 'schenkel', 'upperleg02': 'schenkel', 'lowerleg01': 'wade', 'lowerleg02': 'wade', 'foot': 'fuss'}.get(b)
        if r: return KI[r + s]
        if b.startswith('toe'): return KI['zeh' + s]
        if b.startswith('metacarpal'): return KI['hand' + s]
        m = re.match(r'finger(\d)-(\d)', b)
        if m: return KI[('daumen' if m[1] == '1' else 'finger' if m[2] == '1' else 'finger2') + s] if not (m[1] == '1' and m[2] == '1') else [(KI['daumen' + s], .7), (KI['hand' + s], .3)]
    return KI['kopf']                                                            # Gesicht, Augen, Zunge ...
def skelett(k):
    P = {'becken': (k.kopf('upperleg01.L') + k.kopf('upperleg01.R')) / 2 + [0, .03, 0], 'lende': k.kopf('spine04'), 'brust': k.kopf('spine02'), 'brust2': k.kopf('spine01'), 'hals': k.kopf('neck01'), 'kopf': k.kopf('head')}
    for s in 'LR':
        e = '.' + s; P.update({'schulter' + s: k.kopf('clavicle' + e), 'oberarm' + s: k.kopf('upperarm01' + e), 'unterarm' + s: k.kopf('lowerarm01' + e), 'hand' + s: k.kopf('wrist' + e), 'finger' + s: (k.kopf('finger2-1' + e) + k.kopf('finger4-1' + e)) / 2, 'finger2' + s: (k.kopf('finger2-2' + e) + k.kopf('finger4-2' + e)) / 2, 'daumen' + s: k.kopf('finger1-1' + e), 'schenkel' + s: k.kopf('upperleg01' + e), 'wade' + s: k.kopf('lowerleg01' + e), 'fuss' + s: k.kopf('foot' + e), 'zeh' + s: k.kopf('toe2-1' + e)}); P['dreh' + s] = (P['unterarm' + s] + P['hand' + s]) / 2
    return np.array([P[n] for n in KNOCHEN])

# ---------------------------------------------------------------- Teile: Netz mit Gewichten, Bildern, Texeldichte
class Teil:
    def __init__(s, v, w, F, uv, U, farbe, norm=None, rau=.75, dichte=1., haar=False, name=''): s.v, s.w, s.F, s.uv, s.U, s.farbe, s.norm, s.rau, s.dichte, s.haar, s.name = v, w, F, uv, U, farbe, norm, rau, dichte, haar, name; s.raubild = None
def mhmat(p):
    d = {}
    for z in open(p, errors='replace'):
        t = z.split(None, 1)
        if len(t) == 2: d[t[0]] = t[1].strip()
    return d
def bild(p, art='RGBA'):
    try: return np.asarray(Image.open(p).convert(art), dtype=np.float32) / 255.
    except Exception: return None
def hautbild(name):
    m = glob.glob(f'{L}/p_*/skins/{name}/*.mhmat')[0]; return bild(os.path.join(os.path.dirname(m), mhmat(m)['diffuseTexture']))
def frei(m):
    """Nur Vorlagen, die sich selbst als CC0 ausweisen - in den Paketen stecken auch andere"""
    z = [q.lower() for q in open(m, errors='ignore').read(1500).split('\n') if 'licen' in q.lower() or 'cc0' in q.lower()]
    assert any('cc0' in q or 'cc-0' in q for q in z) and not any('gpl' in q or 'cc by' in q or 'cc_by' in q for q in z), f'{m}: keine CC0-Vorlage: {z}'
def kleid(k, name, farbe=None, rau=.85, dichte=1., haar=False, weite=1., form=None):
    """Kleidungsstueck an den Koerper k anpassen. Liefert das Teil und die Punkte des Koerpers, die es verdeckt"""
    m = (glob.glob(f'{L}/p_*/*/{name}/*.mhclo') + glob.glob(f'{D}/*/{name}/*.mhclo'))[0]; frei(m); d = os.path.dirname(m); sk = np.ones(3); R, W, O, weg = [], [], [], []; art = ''; h = {}
    for z in open(m, errors='replace'):
        t = z.split()
        if not t or t[0][0] == '#': continue
        if t[0] in ('x_scale', 'y_scale', 'z_scale'): i = 'xyz'.index(t[0][0]); sk[i] = abs(k.v[int(t[1])][i] - k.v[int(t[2])][i]) / float(t[3]); continue
        if t[0] == 'verts': art = 'v'; continue
        if t[0] == 'delete_verts': art = 'd'; continue
        if t[0] == 'weights': art = 'w'; continue
        if art == 'v' and re.match(r'^-?\d', t[0]):
            if len(t) >= 6: R.append([int(q) for q in t[:3]]); W.append([float(q) for q in t[3:6]]); O.append([float(q) for q in t[6:9]] if len(t) >= 9 else [0, 0, 0])
            else: R.append([int(t[0])] * 3); W.append([1, 0, 0]); O.append([0, 0, 0])
        elif art == 'd':
            q = [w for w in t]; i = 0
            while i < len(q):
                if i + 2 < len(q) and q[i + 1] == '-': weg += range(int(q[i]), int(q[i + 2]) + 1); i += 3
                else: weg.append(int(q[i])) if q[i].isdigit() else 0; i += 1
        elif not re.match(r'^-?\d', t[0]): h[t[0]] = ' '.join(t[1:])
    R, W, O = np.array(R), np.array(W), np.array(O) * weite; v = (k.v[R] * W[..., None]).sum(1) + O * sk; w = (k.w[R] * np.abs(W)[..., None]).sum(1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); o = obj(os.path.join(d, h['obj_file'])); c = n = None
    if len(o[0]) != len(v): raise SystemExit(f'{name}: {len(o[0])} Punkte im Netz, {len(v)} in der Zuordnung')
    if h.get('material') and os.path.exists(os.path.join(d, h['material'])):
        M = mhmat(os.path.join(d, h['material'])); c = bild(os.path.join(d, M['diffuseTexture'])) if 'diffuseTexture' in M else None; n = bild(os.path.join(d, M['normalmapTexture']), 'RGB') if 'normalmapTexture' in M else None; a = bild(os.path.join(d, M['aomapTexture']), 'L') if 'aomapTexture' in M else None
        if c is not None and a is not None: c = c.copy(); c[..., :3] *= np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((c.shape[1], c.shape[0])), dtype=np.float32)[..., None] / 255.
    if c is None: c = np.ones((64, 64, 4), np.float32) * .6; c[..., 3] = 1
    if farbe: c = c.copy(); c[..., :3] = farbe(c[..., :3])
    if form is not None: v = form(v)
    return Teil(v, w, o[2], o[1], o[3], c, n, rau, dichte, haar, name), weg
def haut(k, farbe, weg=(), dichte=1., kopfdichte=2.2, rau=.55, oben=None):
    f = k.koerper.copy(); m = np.zeros(len(k.v), bool); m[list(weg)] = True; f &= ~m[k.F].all(1); F, U = k.F[f], k.U[f]; ko = k.w[:, KI['kopf']][F].mean(1) > .5; r = []
    for q, d in ((~ko, dichte), (ko, dichte * kopfdichte)):
        if q.any(): r.append(Teil(k.v, k.w, F[q], k.vt, U[q], farbe, None, rau, d, False, 'haut'))
    return r

def lage(t, N=512):
    """Fuer jeden Bildpunkt des Teils seinen Ort am Koerper (N, N, 3), ausserhalb der naechste"""
    A = np.zeros((N, N, 3), np.float32); da = np.zeros((N, N), bool); q = t.uv[t.U] * [N, N]; q = q - np.floor(q.min(1, keepdims=True) / N) * N; q[..., 1] = N - q[..., 1]
    for (a, b, c), p in zip(q, t.v[t.F]):
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, N - 1), min(y1, N - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; m = (u >= -.3) & (w >= -.3) & (u + w <= 1.3); s = (slice(y0, y1 + 1), slice(x0, x1 + 1)); A[s][m] = (p[0] + u[m][:, None] * (p[1] - p[0]) + w[m][:, None] * (p[2] - p[0])); da[s] |= m
    i = ndi.distance_transform_edt(~da, return_distances=False, return_indices=True); return A[i[0], i[1]]
def gross(a, N):
    """Bild auf N x N bringen"""
    if a.shape[0] == N == a.shape[1]: return a.copy()
    return np.stack([np.asarray(Image.fromarray(a[..., i], 'F').resize((N, N), Image.BICUBIC)) for i in range(a.shape[2])], -1).clip(0, 1)
def bemale(t, fn, N=1024):
    """fn(Farbe N,N,3, Ort N,N,3) -> Farbe oder (Farbe, Rauheit)"""
    f = gross(t.farbe, N); P = lage(t, N // 2).repeat(2, 0).repeat(2, 1); r = fn(f[..., :3], P); r, ra = r if isinstance(r, tuple) else (r, None); f[..., :3] = np.clip(r, 0, 1); t.farbe = f.astype(np.float32)
    if ra is not None: t.raubild = np.clip(ra, .05, 1).astype(np.float32)
    return t
def glaette(k, maske, n):
    """Formen verschwinden lassen: Punkte n-mal zum Mittel ihrer Nachbarn ziehen, Staerke je Punkt"""
    F = k.F[k.koerper]; e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.unique(np.sort(np.concatenate([e, e[:, ::-1]]), 1), axis=0); e = np.concatenate([e, e[:, ::-1]]); g = np.bincount(e[:, 0], minlength=len(k.v))[:, None]
    for _ in range(n): m = np.stack([np.bincount(e[:, 0], k.v[e[:, 1], i], len(k.v)) for i in range(3)], 1) / np.maximum(g, 1); k.v += (m - k.v) * (maske * (g[:, 0] > 0))[:, None]

# ---------------------------------------------------------------- Bild packen: UV-Inseln ausschneiden und neu legen
def inseln(U, n):
    e = np.arange(n)
    def fi(i):
        while e[i] != i: e[i] = e[e[i]]; i = e[i]
        return i
    for a, b, c in U:
        a, b, c = fi(a), fi(b), fi(c); e[b] = a; e[fi(c)] = a
    return np.array([fi(i) for i in U[:, 0]])
def packe(teile, N, rand=3):
    K = []
    for ti, t in enumerate(teile):
        I = inseln(t.U, len(t.uv))
        for i in np.unique(I):
            f = np.where(I == i)[0]; q = t.uv[t.U[f]]; a, b = q.min((0, 1)), q.max((0, 1)); p = t.v[t.F[f]]; fl = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1).sum() / 2; e1, e2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; fu = abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2
            if fl < 1e-7: continue
            K.append([ti, f, a, b, np.sqrt(fl / max(fu, 1e-9)) * t.dichte])       # Meter je UV-Einheit
    def leg(sk):
        kl = [(max(2, int(np.ceil((b - a)[0] * m * sk))) + 2 * rand, max(2, int(np.ceil((b - a)[1] * m * sk))) + 2 * rand) for _, _, a, b, m in K]; R = sorted(range(len(K)), key=lambda i: -kl[i][1]); lin = [(0, 0, N)]; P = {}      # Himmelslinie
        for i in R:
            w, h = kl[i]
            if w > N or h > N: return None
            best = None
            for j in range(len(lin)):
                x = lin[j][0]
                if x + w > N: continue
                y = 0; r = w; jj = j
                while r > 0 and jj < len(lin): y = max(y, lin[jj][1]); r -= lin[jj][2] - (0 if jj > j else 0); jj += 1
                if y + h <= N and (best is None or (y + h, x) < best[:2]): best = (y + h, x, y)
            if best is None: return None
            _, x, y = best; P[i] = (x, y, w, h); neu = []
            for a, b, c in lin:
                if a + c <= x or a >= x + w: neu.append((a, b, c)); continue
                if a < x: neu.append((a, b, x - a))
                if a + c > x + w: neu.append((x + w, b, a + c - x - w))
            neu.append((x, y + h, w)); lin = sorted(neu)
        return P
    lo, hi = 10., 4000.; best = None
    for _ in range(18):
        m = (lo + hi) / 2; P = leg(m)
        if P: best, lo = (P, m), m
        else: hi = m
    P, sk = best; STUFE, RB = {}, {}; C = np.zeros((N, N, 4), np.float32); C[..., :3] = .3; Nn = np.zeros((N, N, 3), np.float32) + [.5, .5, .8]; da = np.zeros((N, N), bool); V = []
    for i, (ti, f, a, b, m) in enumerate(K):
        x, y, w, h = P[i]; t = teile[ti]; H, B = t.farbe.shape[:2]; ex = (b - a) / np.maximum([w - 2 * rand, h - 2 * rand], 1); px, py = np.meshgrid(np.arange(w) - rand + .5, np.arange(h) - rand + .5); u = a[0] + px * ex[0]; v = a[1] + py * ex[1]
        sm = max(ex[0] * B, ex[1] * H) / 2.2
        def lies(img, k):
            st = int(np.floor(np.log2(sm) + .35)) if sm > 1 else 0; sch = (ti, k, id(img), st)       # Verkleinerungsstufe einmal je Teil rechnen
            if sch not in STUFE:
                b = np.ascontiguousarray(img[..., :k], np.float32)
                for _ in range(max(st, 0)): b = (b[:-1:2, :-1:2] + b[1::2, :-1:2] + b[:-1:2, 1::2] + b[1::2, 1::2]) / 4 if min(b.shape[:2]) > 8 else b
                STUFE[sch] = (b, img)
            b = STUFE[sch][0]; hh, ww = b.shape[:2]; uu, vv = (u % 1) * ww - .5, (1 - v % 1) * hh - .5
            return np.stack([ndi.map_coordinates(b[..., c], [vv, uu], order=1, mode='grid-wrap') for c in range(k)], -1)
        c = lies(t.farbe, 4)
        if not t.haar: c[..., 3] = 1
        zy = slice(N - y - h, N - y); zx = slice(x, x + w); C[zy, zx] = c[::-1]; n = lies(t.norm, 3) if t.norm is not None else np.ones((h, w, 3)) * [.5, .5, 1.]; n = n.copy(); r = lies(RB.setdefault(ti, t.raubild[..., None]), 1)[..., 0] if t.raubild is not None else t.rau(c[..., :3]) if callable(t.rau) else np.full((h, w), t.rau); n[..., 2] = r; Nn[zy, zx] = n[::-1]; da[zy, zx] = True
        q = t.uv[t.U[f]]; q = np.stack([(x + rand + (q[..., 0] - a[0]) / ex[0]) / N, (y + rand + (q[..., 1] - a[1]) / ex[1]) / N], -1); V.append((ti, f, q))
    return C, Nn, V, sk, da.mean()

# ---------------------------------------------------------------- Zusammenbau und Datei
def normalen(v, F):
    _, i = np.unique(np.round(v, 5), axis=0, return_inverse=True); i = i.ravel(); n = np.zeros((i.max() + 1, 3)); p = v[F]; c = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    for k in range(3): np.add.at(n, i[F[:, k]], c)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); return n[i]
def schreibe(name, k, teile, N=1024, mal=None, q=82):
    C, Nn, V, dichte, voll = packe(teile, N); pos, nor, uv, w, idx = [], [], [], [], [[], []]; o = 0
    if mal: C, Nn = mal(C, Nn)
    NO = {}
    for ti, t in enumerate(teile):
        if id(t.v) not in NO or True: NO[ti] = normalen(t.v, t.F)
    for ti, f, q_ in V:
        t = teile[ti]; ecke = np.concatenate([t.F[f].reshape(-1, 1), np.round(q_.reshape(-1, 2) * 65535)], 1).astype(np.int64); e, inv = np.unique(ecke, axis=0, return_inverse=True); inv = inv.ravel(); pos.append(t.v[e[:, 0]]); nor.append(NO[ti][e[:, 0]]); uv.append(e[:, 1:]); w.append(t.w[e[:, 0]]); idx[1 if t.haar else 0].append(inv + o); o += len(e)
    pos, nor, uv, w = map(np.concatenate, (pos, nor, uv, w)); ii = [np.concatenate(i) if i else np.zeros(0, int) for i in idx]; W4 = np.argsort(-w, 1)[:, :4]; g = np.take_along_axis(w, W4, 1); g /= np.maximum(g.sum(1, keepdims=True), 1e-6); g8 = np.floor(g * 255).astype(int); g8[:, 0] += 255 - g8.sum(1)
    s = np.abs(pos).max() / 32767; P = skelett(k); kopf = dict(nv=len(pos), n0=len(ii[0]), n1=len(ii[1]), s=s, sk=[dict(n=n, e=eltern(n), p=[round(float(x), 5) for x in P[i]]) for i, n in enumerate(KNOCHEN)])
    j = json.dumps(kopf).encode(); j += b' ' * (-len(j) % 4)
    with open(f'{AUS}/{name}.bin', 'wb') as f:
        f.write(np.uint32(len(j)).tobytes()); f.write(j); z = np.zeros((len(pos), 1)); f.write(np.hstack([np.round(pos / s), z]).astype('<i2').tobytes()); f.write(np.hstack([np.round(nor * 127), z]).astype(np.int8).tobytes()); f.write(uv.astype('<u2').tobytes()); f.write(W4.astype(np.uint8).tobytes()); f.write(g8.astype(np.uint8).tobytes()); f.write(np.concatenate(ii).astype('<u4').tobytes())
    b = lambda a, m: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), m); b(C, 'RGBA').save(f'{AUS}/{name}.webp', quality=q, exact=True, method=4); b(Nn, 'RGB').save(f'{AUS}/{name}_n.webp', quality=q, method=4)
    print(f'{name:10s} {len(pos)} Punkte, {len(ii[0]) // 3} + {len(ii[1]) // 3} Dreiecke, {dichte:.0f} Texel/m, Bild {voll * 100:.0f} % voll, {sum(os.path.getsize(f"{AUS}/{name}{e}") for e in (".bin", ".webp", "_n.webp")) / 1e6:.2f} MB, Hoehe {pos[:, 1].max():.2f}')
from koerper_figuren import FIGUREN                                              # noqa: E402  (Beschreibung der einzelnen Figuren)
def eins(n): FIGUREN[n](); return n
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as e: list(e.map(eins, sys.argv[1:] or list(FIGUREN)))
