#!/usr/bin/env python3
"""Uebertraegt Bewegungsaufnahmen auf das Skelett des Spiels -> web/fig/bewegung.bin

Quellen (liegen in ~/.cache/bewegung, siehe README):
  100STYLE (Mason, Starke, Komura; CC BY 4.0): Gangarten, Stehen
  CMU Graphics Lab Motion Capture Database (frei): einzelne Handlungen
Gangzyklen werden auf gleich viele Bilder je Doppelschritt gebracht (Phase 0 = linker Fuss setzt auf),
damit das Spiel Gehen und Laufen in derselben Phase mischen kann. Bodenkontakt je Fuss kommt mit.

Aufruf: python3 web-tools/bewegung.py            alles bauen
        python3 web-tools/bewegung.py bild DATEI  Strichmaennchen mit Zeiten nach /tmp/bewegung.png
"""
import json, os, sys
import numpy as np
from scipy import ndimage as ndi
from scipy.signal import find_peaks
from scipy.spatial.transform import Rotation as R, Slerp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
L = os.path.expanduser('~/.cache/bewegung'); HIER = os.path.dirname(os.path.abspath(__file__)); FIG = os.path.join(HIER, '..', 'web', 'fig')
KN = ['becken', 'lende', 'brust', 'brust2', 'hals', 'kopf'] + [n + s for s in 'LR' for n in ('schulter', 'oberarm', 'unterarm', 'hand', 'schenkel', 'wade', 'fuss', 'zeh')]
S100 = dict(becken='Hips', lende='Chest', brust='Chest3', brust2='Chest4', hals='Neck', kopf='Head', **{a + s: w + b for s, w in (('L', 'Left'), ('R', 'Right')) for a, b in dict(schulter='Collar', oberarm='Shoulder', unterarm='Elbow', hand='Wrist', schenkel='Hip', wade='Knee', fuss='Ankle', zeh='Toe').items()})
CMU = dict(becken='Hips', lende='LowerBack', brust='Spine', brust2='Spine1', hals='Neck1', kopf='Head', **{a + s: w + b for s, w in (('L', 'Left'), ('R', 'Right')) for a, b in dict(schulter='Shoulder', oberarm='Arm', unterarm='ForeArm', hand='Hand', schenkel='UpLeg', wade='Leg', fuss='Foot', zeh='ToeBase').items()})
ELT = {'becken': None, 'lende': 'becken', 'brust': 'lende', 'brust2': 'brust', 'hals': 'brust2', 'kopf': 'hals', **{k + s: (v + s if v not in ('brust2', 'becken') else v) for s in 'LR' for k, v in dict(schulter='brust2', oberarm='schulter', unterarm='oberarm', hand='unterarm', schenkel='becken', wade='schenkel', fuss='wade', zeh='fuss').items()}}

def bvh(p):
    J, E, O, K, st = [], [], [], [], []; z = open(p).read().split('\n'); i = 0; ende = False
    while not z[i].strip().startswith('MOTION'):
        t = z[i].split(); i += 1
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): J.append(t[1]); E.append(st[-1] if st else -1); O.append(None); K.append([]); a = len(J) - 1
        elif t[0] == 'End': ende = True
        elif t[0] == '{': st.append(st[-1] if ende else len(J) - 1)
        elif t[0] == '}': st.pop(); ende = False
        elif t[0] == 'OFFSET' and not ende: O[a] = [float(q) for q in t[1:4]]
        elif t[0] == 'CHANNELS': K[a] = t[2:]
    n = int(z[i + 1].split()[1]); dt = float(z[i + 2].split()[2]); D = np.fromstring(' '.join(z[i + 3:i + 3 + n]), sep=' ').reshape(n, -1)
    G, P = [None] * len(J), [None] * len(J); c = 0
    for j in range(len(J)):
        pos = np.tile(np.array(O[j]), (n, 1)); rot = R.identity(n); ax = [k for k in K[j]]
        w = D[:, c:c + len(ax)]; c += len(ax); ra = [k for k, a in enumerate(ax) if a.endswith('rotation')]
        if len(ax) == 6 or any(a.endswith('position') for a in ax):
            for k, a in enumerate(ax):
                if a.endswith('position'): pos[:, 'XYZ'.index(a[0])] = w[:, k] + (0 if E[j] < 0 else 0)
        if ra: rot = R.from_euler(''.join(ax[k][0] for k in ra).upper(), w[:, ra], degrees=True)
        if E[j] < 0: G[j], P[j] = rot, pos
        else: G[j] = G[E[j]] * rot; P[j] = P[E[j]] + G[E[j]].apply(pos)
    return J, G, P, dt
class Aufnahme:
    """Drehungen je Spielknochen (Welt), Punkte in Metern, auf 60 Bilder/s"""
    def __init__(s, name, sk):
        q = f'{L}/{name}.bvh'; J, G, P, dt = bvh(q); cmu = 'LowerBack' in J; M = CMU if cmu else S100; ix = {k: J.index(v) for k, v in M.items()}; f = .056444 if cmu else .01; a, b = 1, len(P[0])
        if not cmu:
            z = [l.strip().split(',') for l in open(f'{L}/Frame_Cuts.csv')]; st, art = name.rsplit('_', 1); r = next(l for l in z if l[0] == st); a, b = int(r[z[0].index(art + '_START')]), int(r[z[0].index(art + '_STOP')])
        R0 = {k: (G[ix[k]][0] if cmu else R.identity()) for k in KN}; P0 = {k: P[ix[k]][0] for k in KN} if cmu else None
        if not cmu:
            O = {}  # Ruhelage: T-Haltung aus den Versaetzen
            zz = open(q).read(8000).split('\n'); JJ, EE, OO, _ = [], [], [], 0; st = []; ende = False
            for l in zz:
                t = l.split()
                if not t: continue
                if t[0] == 'MOTION': break
                if t[0] in ('ROOT', 'JOINT'): JJ.append(t[1]); EE.append(st[-1] if st else -1); OO.append(None)
                elif t[0] == 'End': ende = True
                elif t[0] == '{': st.append(len(JJ) - 1)
                elif t[0] == '}': st.pop(); ende = False
                elif t[0] == 'OFFSET' and not ende: OO[-1] = np.array([float(w) for w in t[1:4]])
            pp = []
            for j in range(len(JJ)): pp.append(OO[j] if EE[j] < 0 else pp[EE[j]] + OO[j])
            P0 = {k: pp[ix[k]] for k in KN}
        A = {}
        for k in KN:       # Ruhelage unseres Knochens auf die der Aufnahme drehen
            c = {'oberarm': 'unterarm', 'unterarm': 'hand', 'schenkel': 'wade', 'wade': 'fuss'}.get(k[:-1])
            if not c: A[k] = R.identity(); continue
            c += k[-1]; v0 = sk[c] - sk[k]; v1 = P0[c] - P0[k]; v0, v1 = v0 / np.linalg.norm(v0), v1 / np.linalg.norm(v1); x = np.cross(v0, v1); w = np.arctan2(np.linalg.norm(x), v0 @ v1); A[k] = R.from_rotvec(x / max(np.linalg.norm(x), 1e-9) * w)
        for s_ in 'LR': A['hand' + s_] = A['unterarm' + s_]
        if not cmu:        # 100STYLE haelt den Kopf gesenkt, weil die Ruhelage des Nackens schraeg ist
            for k, w in (('hals', -.20), ('kopf', -.14)): A[k] = R.from_euler('x', w) * A[k]
        n = b - a; t0 = np.arange(n) * dt; t1 = np.arange(0, t0[-1], 1 / 60); s.n = len(t1); s.q = {}
        for k in KN: s.q[k] = Slerp(t0, G[ix[k]][a:b])(t1) * R0[k].inv() * A[k]
        s.p = {k: np.stack([np.interp(t1, t0, P[ix[k]][a:b, i]) for i in range(3)], 1) * f for k in KN}
        bein = lambda p: np.linalg.norm(p['schenkelL'] - p['wadeL'], axis=-1).mean() + np.linalg.norm(p['wadeL'] - p['fussL'], axis=-1).mean(); s.mass = bein({k: np.atleast_2d(v) for k, v in sk.items()}) / bein(s.p)
        for k in KN: s.p[k] = s.p[k] * s.mass
        bo = np.percentile(np.minimum(s.p['zehL'][:, 1], s.p['zehR'][:, 1]), 3); s.sk = sk
        for k in KN: s.p[k][:, 1] -= bo - sk['zehL'][1]
        # Koerper mit unseren Laengen neu aufbauen: nur das Becken kommt aus der Aufnahme
        s.f = {'becken': s.p['becken'] + [0, sk['becken'][1] - (sk['schenkelL'][1] + sk['schenkelR'][1]) / 2, 0]}
        d = s.p['becken'] - (s.p['schenkelL'] + s.p['schenkelR']) / 2; s.f['becken'] = (s.p['schenkelL'] + s.p['schenkelR']) / 2 + s.q['becken'].apply(sk['becken'] - (sk['schenkelL'] + sk['schenkelR']) / 2)
        for k in KN[1:]: e = ELT[k]; s.f[k] = s.f[e] + s.q[e].apply(sk[k] - sk[e])
        ab = np.percentile(np.minimum(s.f['fussL'][:, 1] - sk['fussL'][1], s.f['fussR'][:, 1] - sk['fussR'][1]), 5)      # Sohle auf den Boden
        for k in KN: s.f[k][:, 1] -= ab
        v = s.q['becken'].apply([0, 0, 1]); w = np.unwrap(np.arctan2(v[:, 0], v[:, 2])); s.blick = w; s.ort = s.f['becken'][:, [0, 2]]
    def bahn(s, glatt=20, dreh=24): return ndi.gaussian_filter1d(s.ort, glatt, axis=0, mode='nearest'), ndi.gaussian_filter1d(s.blick, dreh, mode='nearest')
    def kontakt(s):
        r = []
        for q in 'LR':
            a, z = s.f['fuss' + q], s.f['zeh' + q]; v = np.minimum(np.linalg.norm(np.gradient(a, axis=0)[:, [0, 2]], axis=1), np.linalg.norm(np.gradient(z, axis=0)[:, [0, 2]], axis=1)) * 60; h = z[:, 1] - s.sk['zeh' + q][1]; r.append(ndi.median_filter(((v < .42) & (h < .06)).astype(np.uint8), 7))
        return np.stack(r, 1)
def lokal(q): return {k: (q[ELT[k]].inv() * q[k] if ELT[k] else q[k]) for k in KN}
def quats(l): return np.stack([l[k].as_quat() for k in KN], 1)
def gleich(Q):
    Q = Q.copy()
    for i in range(1, len(Q)): m = (Q[i] * Q[i - 1]).sum(-1) < 0; Q[i][m] *= -1
    return Q
def ausschnitt(a, von, bis, zeiten, raum, anker=None):
    """Bilder an den (gebrochenen) Zeitpunkten zeiten; raum: 'bahn' = relativ zur geglaetteten Bahn, 'start' = relativ zum ersten Bild"""
    an = von if anker is None else min(anker, a.n - 1); P, W = a.bahn(); W0 = W if raum == 'bahn' else np.full_like(W, W[an]); P0 = P if raum == 'bahn' else np.tile(a.ort[an], (a.n, 1)); g = R.from_euler('y', -W0[:, None]); q = dict(a.q); q = {k: g * v for k, v in q.items()}; h = np.concatenate([a.f['becken'][:, :1] - P0[:, :1], a.f['becken'][:, 1:2], a.f['becken'][:, 2:] - P0[:, 1:]], 1); h = g.apply(h)
    Q = gleich(quats(lokal(q))); K = a.kontakt(); i = np.clip(np.floor(zeiten).astype(int), 0, a.n - 2); t = (zeiten - i)[:, None]; Qe = Q[i] * (1 - t[..., None]) + Q[i + 1] * t[..., None]; Qe /= np.linalg.norm(Qe, axis=-1, keepdims=True); H = h[i] * (1 - t) + h[i + 1] * t; return Qe, H, K[np.round(zeiten).astype(int).clip(0, a.n - 1)]
def schliessen(Q, H, m):
    """Ende weich in den Anfang fuehren (Versatz ueber die letzten m Bilder verteilen)"""
    n = len(Q) - 1; Q, H = gleich(Q), H.copy(); dQ = Q[0] * np.sign((Q[0] * Q[n]).sum(-1, keepdims=True)) - Q[n]; dH = H[0] - H[n]
    for i in range(max(0, n - m), n + 1): t = (i - (n - m)) / m; t = t * t * (3 - 2 * t); Q[i] = Q[i] + dQ * t; H[i] = H[i] + dH * t
    Q /= np.linalg.norm(Q, axis=-1, keepdims=True); return Q[:n], H[:n]
N = 36
def gang(a, zyklen=2, tempo=None):
    P, W = a.bahn(); vor = np.stack([np.sin(W), np.cos(W)], 1); s = ((a.f['fussL'] - a.f['fussR'])[:, [0, 2]] * vor).sum(1); s = ndi.gaussian_filter1d(s, 2); pk, _ = find_peaks(s, height=np.percentile(s, 70), distance=22); v = np.linalg.norm(np.gradient(P, axis=0), axis=1) * 60; dw = np.abs(np.gradient(W)) * 60; b = None; Q = quats(lokal(a.q)); Q = gleich(Q)
    for i in range(len(pk) - zyklen):
        x, y = pk[i], pk[i + zyklen]; l = np.diff(pk[i:i + zyklen + 1])
        if y - x < zyklen * 24 or l.max() > l.mean() * 1.15 or y > a.n - 15 or x < 15: continue
        kr = dw[x:y].mean(); un = v[x:y].std() / max(v[x:y].mean(), .1); po = 1 - np.abs((Q[x] * Q[y]).sum(-1)); po = po[1:].sum() + 0; f = kr * 1.2 + un * 1.0 + po * 6 + (abs(v[x:y].mean() - tempo) * 1.5 if tempo else 0)
        if b is None or f < b[0]: b = (f, x, y, i)
    f, x, y, i = b; z = np.concatenate([np.linspace(pk[i + k], pk[i + k + 1], N, endpoint=False) for k in range(zyklen)] + [[y]]); Q, H, K = ausschnitt(a, x, y, z, 'bahn'); weg = np.linalg.norm(np.diff(P[x:y + 1], axis=0), axis=1).sum(); Q, H = schliessen(Q, H, 10); H[:, 2] -= H[:, 2].mean(); H[:, 0] -= H[:, 0].mean(); return dict(Q=Q, H=H, K=K[:-1], weg=weg / zyklen, dauer=(y - x) / 60 / zyklen, zyklen=zyklen, art='gang', guete=f)
def stehen(a, dauer=8., fps=20):
    n = int(dauer * 60); Q = gleich(quats(lokal(a.q))); v = np.linalg.norm(np.gradient(a.ort, axis=0), axis=1) * 60; b = None
    for x in range(20, max(21, a.n - n - 20), 12): po = (1 - np.abs((Q[x] * Q[x + n]).sum(-1))).sum() * 6 + v[x:x + n].max() + np.linalg.norm(a.ort[x] - a.ort[x + n]) * 4; b = (po, x) if b is None or po < b[0] else b
    x = b[1]; m = int(dauer * fps); Q, H, K = ausschnitt(a, x, x + n, np.linspace(x, x + n, m + 1), 'bahn'); mi = a.f['fussL'][x:x + n, :].mean(0) + a.f['fussR'][x:x + n, :].mean(0); Q, H = schliessen(Q, H, int(fps * 1.2)); H[:, [0, 2]] -= H[:, [0, 2]].mean(0); return dict(Q=Q, H=H, K=np.ones((m, 2), np.uint8), weg=0, dauer=dauer, zyklen=1, art='stand', guete=b[0])
def tat(a, von, bis, anker=0., fps=30):
    """anker: Anteil der Aktion, an dem die Figur genau auf ihrem Platz steht und nach vorn schaut"""
    x, y = int(von * 60), int(bis * 60); m = int((bis - von) * fps); Q, H, K = ausschnitt(a, x, y, np.linspace(x, y, m + 1), 'start', int(x + (y - x) * anker)); return dict(Q=Q, H=H, K=K, weg=0, dauer=bis - von, zyklen=1, art='tat', guete=0)
def skelett(name='held'):
    import struct; b = open(f'{FIG}/{name}.bin', 'rb').read(); k = json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]]); return {q['n']: np.array(q['p']) for q in k['sk']}
def malen(a, zeiten, B, d, y0, W=130, H=150, text=''):
    from PIL import ImageDraw
    for i, t in enumerate(zeiten):
        f = min(a.n - 1, int(t * 60)); c = a.f['becken'][f]; g = R.from_euler('y', -a.blick[0] + .7); pt = lambda k: (lambda q: (i * W + W / 2 + q[0] * 62, y0 + H - 14 - q[1] * 62))(g.apply(a.f[k][f] - [c[0], 0, c[2]]))
        for k in KN[1:]: d.line([pt(ELT[k]), pt(k)], fill=(120, 200, 255) if k[-1] == 'L' else (255, 170, 110) if k[-1] == 'R' else (240, 240, 240), width=3)
        d.text((i * W + 4, y0 + H - 12), f'{t:.2f}', fill=(255, 255, 0))
    d.text((4, y0 + 2), text, fill=(255, 255, 255))
def _ruf(w): return globals()['_eins'](w)
if __name__ == '__main__':
    sk = skelett()
    if len(sys.argv) > 1 and sys.argv[1] == 'bild':
        from PIL import Image, ImageDraw
        A = [w.split(':') for w in sys.argv[3:]]; sp = 14; B = Image.new('RGB', (130 * sp, 150 * len(A)), (30, 30, 34)); d = ImageDraw.Draw(B)
        for i, w in enumerate(A): a = Aufnahme(w[0], sk); von = float(w[1]) if len(w) > 1 else 0; bis = float(w[2]) if len(w) > 2 else a.n / 60; malen(a, np.linspace(von, bis - .02, sp), B, d, i * 150, text=f'{w[0]}  {a.n / 60:.1f} s')
        B.save(sys.argv[2]); sys.exit()
    # ---------------------------------------------------------------- Liste: was das Spiel braucht
    G = dict(geh=('35_01', 1), lauf=('35_22', 1), rueck='Neutral_BW', schleich='InTheDark_FW', wund='DragLeftLeg_FW',
        schlaf_geh='Drunk_FW', schlaf_jagd='Zombie_FW', bund_geh='HandsBetweenLegs_FW', bund_jagd='HandsBetweenLegs_FR', schwester_geh='Stiff_FW', schwester_jagd='DragLeftLeg_FR',
        waerter_geh='Heavyset_FW', waerter_jagd='Heavyset_FR', direktor_geh='BigSteps_FW', direktor_jagd='Crouched_FR', alt_geh='Old_FW')
    ST = dict(steh='Neutral_ID', dunkel='InTheDark_ID', schlaf_steh='Drunk_ID', bund_steh='HandsBetweenLegs_ID', schwester_steh='Stiff_ID', waerter_steh='Heavyset_ID', direktor_steh='Old_ID')
    TA = dict(ziel=('139_05', 2.85, 4.15), schlag=('02_05', 2.35, 3.95), schlag2=('02_05', 3.75, 5.0), schwung=('124_07', 2.45, 4.6), fall_rueck=('90_18', .5, 2.3), auf=('139_16', 1.25, 5.2, 1.), heben=('137_27', 5.05, 7.6), hoch=('139_18', 1.0, 6.9, 1.), liegen=('113_08', 6.2, 8.0), sitz_auf=('111_09', 0, 4.5, 1.))
    from concurrent.futures import ProcessPoolExecutor
    def eins(w):
        art, n, v = w
        if art == 'g': return n, gang(Aufnahme(v if isinstance(v, str) else v[0], sk), 2 if isinstance(v, str) else v[1])
        if art == 's': return n, stehen(Aufnahme(v, sk), 9. if n == 'steh' else 7.)
        return n, tat(Aufnahme(v[0], sk), *v[1:])
    import multiprocessing as mp
    globals()["_eins"] = eins
    with ProcessPoolExecutor(4, mp_context=mp.get_context("fork")) as e: C = dict(e.map(_ruf, [('g', *q) for q in G.items()] + [('s', *q) for q in ST.items()] + [('t', *q) for q in TA.items()]))
    D, k = [], {}; o = 0
    for n, c in C.items():
        m = len(c['Q']); a = np.concatenate([np.round(gleich(c['Q']).reshape(m, -1) * 32767), np.round(c['H'] * 8000), c['K'][:, :1] + 2 * c['K'][:, 1:]], 1); D.append(a.astype('<i2')); k[n] = dict(art=c['art'], n=m, o=o, weg=round(c['weg'], 4), dauer=round(c['dauer'], 4), zyklen=c['zyklen']); o += m
        print(f'{n:15s} {c["art"]:6s} {m:4d} Bilder  {c["dauer"]:.2f} s  Schritt {c["weg"]:.2f} m  {c["weg"] / c["dauer"]:.2f} m/s  Boden {c["K"].mean(0).round(2)}  Guete {c["guete"]:.2f}  Huefte {c["H"][:, 1].min():.2f}..{c["H"][:, 1].max():.2f}')
    j = json.dumps(dict(kn=KN, clips=k, huefte=float(sk['becken'][1]))).encode(); j += b' ' * (-len(j) % 4); open(f'{FIG}/bewegung.bin', 'wb').write(np.uint32(len(j)).tobytes() + j + np.concatenate(D).tobytes()); print(os.path.getsize(f'{FIG}/bewegung.bin') / 1e3, 'kB')
