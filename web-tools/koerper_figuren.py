"""Wer im Haus herumlaeuft: Koerperbau, Kleidung und Bemalung der Figuren. Wird von koerper.py benutzt.

  held       Elias Brandt, Mitte vierzig, Feldjacke und Jeans
  schlaefer  Kurgast im Bademantel, ein Sack ueber dem Kopf, barfuss
  schwester  Agnes, ertrunken: nasses Kleid, Haube, Haar vor dem Gesicht
  waerter    Hausmeister ohne Kopf; die Laterne auf dem Hals setzt das Spiel an (dinge.js: laternenkopf)
  direktor   zu lang, Zweireiher, ein Gesicht ohne Zuege
  marlene    neunzehn geblieben, Nachthemd, schlafend
"""
import numpy as np, sys
K = sys.modules.get('koerper') or sys.modules['__main__']
fbm, glatt, rgb, blur = K.fbm, K.glatt, K.rgb, K.blur
hell = lambda c: c @ [.3, .55, .15]
def ton(c, h, zeichnung=1., wo=None):
    """Umfaerben: Helligkeitszeichnung behalten, Farbton h (Hex) setzen"""
    l = hell(c); m = np.median(l if wo is None or not (wo > .5).any() else l[wo > .5]); return rgb(h) * (1 + (l / max(m, .02) - 1) * zeichnung)[..., None].clip(0, 2.2)
m_ = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]
def dreck(c, P, saum=.35, seed=1, farbe='#2a2119', k=.8, flecken=.35):
    """Schmutz am Saum (Ort y) und Flecken"""
    N = len(c); n = fbm(N, 5, 6, seed); f = fbm(N, 14, 5, seed + 9); u = np.exp(-np.maximum(P[..., 1] - saum * .15, 0) / (saum * .45)); w = glatt(.45, .95, n * .7 + u * .75) * k; w = np.maximum(w, glatt(.60, .74, n) * flecken); return c * (1 - w)[..., None] + rgb(farbe) * (.7 + .6 * f)[..., None] * w[..., None]
def blut(c, P, mitte, r, seed, k=1., lauf=.35, farbe='#3a0906'):
    """Eingetrockneter Fleck um einen Ort am Koerper, laeuft nach unten aus"""
    N = len(c); d = P - np.array(mitte); d = d * [1, np.where(d[..., 1] < 0, r / (r + lauf), 1.4).mean() if False else 1, 1]; dy = d[..., 1]; q = np.sqrt(d[..., 0] ** 2 + np.where(dy < 0, dy * r / (r + lauf), dy * 1.3) ** 2 + (d[..., 2] * .6) ** 2) / r; n = fbm(N, 9, 6, seed); s = fbm(N, 40, 3, seed + 3, fy=5); w = glatt(1.05, .72, q + (n - .5) * 1.1 + (s - .5) * .5) * k; rand = glatt(.05, .4, w) * glatt(.95, .5, w); return c * (1 - w)[..., None] + (rgb(farbe) * (.75 + .5 * n)[..., None] * (1 - .35 * rand)[..., None]) * w[..., None], w
def augen(k, farbe, matt=0.):
    import os
    a, _ = K.kleid(k, 'low-poly', rau=.12, dichte=3.); a.farbe = K.bild(f'{K.L}/p_makehuman_system_assets/eyes/materials/{farbe}_eye.png'); a.norm = None
    if matt: a.farbe[..., :3] = a.farbe[..., :3] * (1 - matt) + matt * np.array([.62, .60, .55])
    a.farbe[..., :3] = a.farbe[..., :3] * [.86, .84, .82]; return a
def haar(k, name, farbe=None, rau=.55, dichte=1., z=1., **q): t, _ = K.kleid(k, name, haar=True, rau=rau, dichte=dichte, farbe=(lambda c: ton(c, farbe, z)) if farbe else None, **q); return t
def gitternetz(P, u=1., v=1., zu=True):
    """Punktgitter (Reihen, Spalten, 3) -> Dreiecke mit UV; zu: Spalten schliessen sich"""
    h, w = P.shape[:2]; y, x = np.mgrid[0:h, 0:w]; uv = np.stack([x / (w - 1) * u, 1 - y / (h - 1) * v], -1).reshape(-1, 2); i = y[:-1, :-1].ravel() * w + x[:-1, :-1].ravel(); F = np.concatenate([np.stack([i, i + w, i + w + 1], 1), np.stack([i, i + w + 1, i + 1], 1)]); return P.reshape(-1, 3), uv, F
def teil(k, P, knochen, farbe, rau=.9, dichte=1., name='', zwei=False):
    """Selbst gebautes Teil; knochen: Funktion Ort -> {Knochen: Gewicht}"""
    v, uv, F = gitternetz(P); w = np.zeros((len(v), len(K.KNOCHEN)))
    for n, g in knochen(v).items(): w[:, K.KI[n]] = g
    w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
    if zwei: n = K.normalen(v, F); F = np.concatenate([F, F[:, ::-1] + len(v)]); v = np.concatenate([v, v - n * .0015]); w = np.concatenate([w, w]); uv = np.concatenate([uv, uv])
    c = np.ones((8, 8, 4), np.float32); c[..., :3] = rgb(farbe); return K.Teil(v, w, F, uv, F, c, None, rau, dichte, False, name)
def sackkopf(k, luft=1.05):
    """Ein Sack, ueber den Kopf gezogen und am Hals verschnuert: Huelle des Kopfs, Falten zur Schnur hin, Zipfel oben"""
    m = np.zeros(len(k.v), bool); m[np.unique(k.F[k.koerper])] = True; v = k.v[m & (k.w[:, K.KI['kopf']] > .6)]; mi = (v.min(0) + v.max(0)) / 2; hals = np.array(k.kopf('neck02')); n, sp = 34, 73; th = np.linspace(0, 2 * np.pi, sp); R = []; z = np.random.default_rng(4); ph = z.random(6) * 6.28
    falte = lambda f: 1 + f * (.55 * np.sin(th * 9 + ph[0]) + .35 * np.sin(th * 14 + ph[1]) + .3 * np.sin(th * 5 + ph[2]))
    for i in range(n):
        f = np.pi / 2 - i / (n - 1) * 2.42; d = np.stack([np.cos(f) * np.sin(th), np.full(sp, np.sin(f)), np.cos(f) * np.cos(th)], 1); h = (d @ (v - mi).T).max(1) * luft; zipf = np.exp(-((f - .95) / .20) ** 2) * (np.exp(-((np.abs(np.sin(th)) - 1) / .10) ** 2)) * .034; R.append(mi + d * (h + zipf)[:, None] * falte(.008 + .05 * max(0, -np.sin(f) + .1))[:, None])
    e = R[-1]; ring = lambda r, y, f: hals + np.stack([np.sin(th) * r * falte(f), np.full(sp, y), np.cos(th) * r * 1.08 * falte(f)], 1); y0 = hals[1]
    for q, y, f, t in ((.084, .034, .06, .45), (.074, .016, .10, 1), (.071, .006, .10, 1), (.074, -.004, .10, 1), (.092, -.020, .14, 1), (.112, -.045, .15, 1), (.124, -.075, .13, 1)): R.append(e * (1 - t) + ring(q, y, f) * t)
    P = np.array(R); P[:, -1] = P[:, 0]
    return teil(k, P, lambda q: (lambda t: {'kopf': t, 'hals': (1 - t) * .75, 'brust2': (1 - t) * .25})(glatt(y0 - .02, y0 + .07, q[:, 1])), '#8a7a5c', .93, 1.9, 'sack'), y0
def haube(k):
    """Gestaerkte Schwesternhaube: Band um den Scheitel, das nach oben weiter wird"""
    m = k.w[:, K.KI['kopf']] > .6; m2 = np.zeros(len(k.v), bool); m2[np.unique(k.F[k.koerper])] = True; v = k.v[m & m2]; kopf = np.array(k.kopf('head')); oben = v[:, 1].max(); th = np.linspace(-1.95, 1.95, 41); R = []
    for y, a, dy in ((-.052, 1.10, 0), (-.03, 1.16, 0), (.010, 1.24, .4), (.035, 1.30, 1), (.036, 1.27, 1), (.0, 1.17, .3)):
        q = v[np.abs(v[:, 1] - (oben - .052)) < .012]; rx, rz = np.abs(q[:, 0]).max(), (q[:, 2].max() - q[:, 2].min()) / 2; mz = (q[:, 2].max() + q[:, 2].min()) / 2; R.append(np.stack([np.sin(th) * rx * a, oben + y + .030 * np.cos(th * .8) * dy - .02 * (1 - np.cos(th * .8)), mz - .006 + np.cos(th) * rz * a], 1))
    return teil(k, np.array(R), lambda q: {'kopf': np.ones(len(q))}, '#b4b1a2', .8, 1.5, 'haube', True), oben
def drehe(mitte, w, sk=1.): return lambda v: (lambda d: np.stack([mitte[0] + (d[:, 0] * np.cos(w) + d[:, 2] * np.sin(w)) * sk, v[:, 1], mitte[2] + (-d[:, 0] * np.sin(w) + d[:, 2] * np.cos(w)) * sk], 1))(v - mitte)

def held():
    U = 'expression/units/caucasian/'; k = K.Koerper('male', alter=.36, muskel=.12, gewicht=.05, groesse=.12, ziele={**{f'eyes/{s}-eye-bag-incr': .7 for s in 'lr'}, **{f'cheek/{s}-cheek-volume-decr': .5 for s in 'lr'}, U + 'eyebrows-left-down': .25, U + 'eyebrows-right-down': .25, U + 'eye-left-slit': .22, U + 'eye-right-slit': .22, 'chin/chin-width-incr': .25})
    a, w1 = K.kleid(k, 'male_casualsuit05'); s, w2 = K.kleid(k, 'shoes01', farbe=lambda c: ton(c, '#3a2a1e', .9), rau=.55); kopf = np.array(k.kopf('head'))
    def jacke(c, P):
        N = len(c); innen = glatt(.075, .06, np.abs(P[..., 0])) * (P[..., 2] > .02) * glatt(.90, .93, P[..., 1]); hose = glatt(.98, .94, P[..., 1]) * glatt(.02, .09, c[..., 2] - c[..., 0]); rot = glatt(.03, .12, c[..., 0] - c[..., 1]); void = innen; hemd = np.clip(rot + blur(rot, 5) * 3, 0, 1) * (1 - hose); c1 = ton(c, '#4d4a45', .12); c2 = ton(c, '#34373b', .8, hose); c3 = c * [1.02, .96, .80]; c = m_(m_(c3, c2, hose), c1, hemd); return dreck(c, P, .42, 5, '#241d15', .8, .25), .62 + .25 * fbm(N, 6, 5, 8)
    K.bemale(a, jacke, 2048 if a.farbe.shape[0] > 1024 else 1024); K.bemale(s, lambda c, P: dreck(c, P, .10, 6, '#33291e', .7, .4), 512); hb = K.hautbild('middleage_caucasian_male'); H = K.haut(k, hb, set(w1) | set(w2))
    def haut(c, P):
        N = len(c); d = P - kopf; kinn = glatt(.075, .02, d[..., 1]) * glatt(-.115, -.05, d[..., 1] - .02) * glatt(-.03, .03, d[..., 2]); st = np.random.default_rng(3).random((N, N)); st = blur(st, .7); st = (st - st.mean()) / st.std() * .18 + .5; mund = np.exp(-((d[..., 1] - .012) / .012) ** 2 - (d[..., 0] / .028) ** 2) * (d[..., 2] > .06); b = kinn * (1 - mund) * (.18 + .30 * glatt(.35, .75, st)); c = m_(c, np.array([.20, .17, .15]), b); auge = np.exp(-((d[..., 1] - .072) / .013) ** 2 - ((np.abs(d[..., 0]) - .032) / .019) ** 2) * (d[..., 2] > .05); c = m_(c, c * [.72, .60, .60], auge * .8); r = np.exp(-((d[..., 1] - .045) / .02) ** 2 - (d[..., 0] / .06) ** 2) * (d[..., 2] > .06); c = m_(c, c * [1.02, .90, .88], r * .5); return c * (.90 + .14 * fbm(N, 8, 5, 4))[..., None], .50 + .16 * fbm(N, 60, 3, 5) + .1 * b
    for t in H: K.bemale(t, haut, 2048)
    H[0].dichte *= 1.; hh = haar(k, 'short02', '#2e251d', .55)
    K.bemale(hh, lambda c, P: m_(c, ton(c, '#7a736a', 1.), glatt(.045, .075, np.abs(P[..., 0])) * glatt(.09, .03, P[..., 1] - kopf[1] - .03) * .65), hh.farbe.shape[0])
    K.schreibe('held', k, [*H, a, s, hh, augen(k, 'grey'), haar(k, 'eyebrow012', '#2a211a', .7, 2.), haar(k, 'eyelashes01', '#120e0c', .7, 1.6)], N=2048)

def schlaefer():
    k = K.Koerper('male', alter=.8, muskel=-.45, gewicht=-.5, groesse=-.05, ziele={'neck/neck-scale-depth-decr': .5} if False else {}); a, w1 = K.kleid(k, 'mindfront_kimono'); (b, y0), w2 = sackkopf(k), np.where(k.w[:, K.KI['kopf']] > .5)[0]; kopf = np.array(k.kopf('head'))
    def mantel(c, P):
        N = len(c); frottee = fbm(N, 220, 2, 3) * .5 + fbm(N, 90, 3, 4) * .5; c = ton(c, '#8d8672', .8) * (.80 + .36 * frottee)[..., None]; streif = glatt(.40, .44, np.abs((P[..., 1] * 1.0) % .5 - .25) / .25 * .5) * 0; c = m_(c, rgb('#4a5148'), streif); c = dreck(c, P, .75, 11, '#2b2418', .92, .55); n = fbm(N, 4, 6, 19); c = m_(c, c * [.80, .70, .50], glatt(.52, .66, n) * .8); c, w = blut(c, P, [.02, 1.24, .16], .10, 23, .80, .50, '#1f0905'); return c, np.clip(.93 - .4 * w, 0, 1)
    K.bemale(a, mantel, 1024)
    def sack(c, P):
        N = len(c); y, x = np.mgrid[0:N, 0:N] / N; gew = (.5 + .5 * np.sin(x * 2 * np.pi * 150)) * (.5 + .5 * np.sin(y * 2 * np.pi * 150)); n = fbm(N, 7, 6, 31); c = np.ones((N, N, 3)) * rgb('#7d6e54') * (.66 + .38 * gew + .5 * (n - .5))[..., None]; d = P - kopf; schnur = np.exp(-((P[..., 1] - y0 - .004) / .007) ** 2); c = m_(c, rgb('#2a2016') * (.7 + .5 * np.sin(x * 420))[..., None], schnur * .95); c = c * (1 - .5 * glatt(.06, -.10, d[..., 1]))[..., None]
        mund = np.exp(-((d[..., 1] - .02) / .045) ** 2 - (d[..., 0] / .045) ** 2) * (d[..., 2] > .02); aug = np.exp(-((d[..., 1] - .085) / .026) ** 2 - ((np.abs(d[..., 0]) - .036) / .022) ** 2) * (d[..., 2] > .02); lauf = glatt(.5, .62, fbm(N, 36, 3, 41, fy=4)) * np.exp(-((np.abs(d[..., 0]) - .036) / .03) ** 2) * glatt(.09, .06, d[..., 1]) * glatt(-.12, .0, d[..., 1]) * (d[..., 2] > 0); w = np.clip(glatt(.25, .75, mund * 1.1 + (n - .5) * .6) + .9 * glatt(.3, .8, aug + (n - .5) * .4) + lauf * .7, 0, 1); c = m_(c, rgb('#1c0b07') * (.7 + .8 * n)[..., None], w * .93); return c, .93 - .5 * w
    K.bemale(b, sack, 1024); hb = K.hautbild('old_caucasian_male')
    def haut(c, P): N = len(c); n = fbm(N, 7, 6, 51); c = m_(c, ton(c, '#8f8b7c', 1.05), .85); c = m_(c, c * [.62, .55, .62], glatt(.52, .72, n) * .7); f = glatt(.22, .0, P[..., 1]); return dreck(c * (1 - .35 * f)[..., None], P, .16, 52, '#2a2018', .8, .15), .5 + .2 * n
    H = K.haut(k, hb, set(w1) | set(w2)); H = [K.bemale(t, haut, 1024) for t in H if len(t.F) > 40]; H = [t for t in H if t is not None]; b.dichte = 1.7; K.schreibe('schlaefer', k, [*H, a, b], N=1024)

def ohnegesicht(k, n=70, stark=.85, unten=-.055):
    """Augen, Nase und Mund glattziehen"""
    kopf = np.array(k.kopf('head')); d = k.v - kopf; w = k.w[:, K.KI['kopf']] > .6; ma = w * glatt(.0, .05, d[:, 2]) * glatt(unten - .02, unten + .02, d[:, 1]) * glatt(.155, .115, d[:, 1]) * glatt(.095, .06, np.abs(d[:, 0])); K.glaette(k, ma * stark, n)
def schwester():
    U = 'expression/units/caucasian/'; k = K.Koerper('female', alter=.18, muskel=-.4, gewicht=-.55, groesse=.25, ziele={U + 'eye-left-closure': 1, U + 'eye-right-closure': 1, U + 'mouth-open': .75, **{f'cheek/{s}-cheek-volume-decr': 1 for s in 'lr'}, **{f'armslegs/{s}-hand-fingers-length-incr': 1 for s in 'lr'}}); kopf = np.array(k.kopf('head'))
    a, w1 = K.kleid(k, 'female_elegantsuit01'); s, w2 = K.kleid(k, 'toigo_mj_cloth_shoes', farbe=lambda c: ton(c, '#8c897c', .8), rau=.5); h, oben = haube(k)
    def kleid(c, P):
        N = len(c); l = hell(c); n = fbm(N, 5, 6, 61); c = np.ones((N, N, 3)) * rgb('#a9a797') * (.80 + .30 * fbm(N, 60, 4, 62) + .16 * (fbm(N, 26, 4, 63, fy=5) - .5) * 2)[..., None]; y = P[..., 1]; nass = glatt(1.25, .55, y + (n - .5) * .5); c = m_(c, c * [.56, .60, .52], nass * .85); gruen = glatt(.55, .72, fbm(N, 8, 6, 65)) * nass; c = m_(c, rgb('#2f3a26') * (.8 + .5 * n)[..., None], gruen * .55); c = dreck(c, P, .85, 66, '#1f2018', .9, .35); knopf = (np.abs(P[..., 0]) < .012) & (P[..., 2] > 0); c = m_(c, c * .72, knopf * .6); c, w = blut(c, P, [-.03, 1.26, .12], .08, 67, .8, .5, '#210a06'); return c, np.clip(.75 - .42 * nass - .2 * w, .2, 1)
    K.bemale(a, kleid, 1024)
    def haubenfarbe(c, P): N = len(c); n = fbm(N, 7, 6, 71); x, y = P[..., 0], P[..., 1] - oben; c = np.ones((N, N, 3)) * rgb('#a8a596') * (.70 + .5 * n)[..., None]; kr = ((np.abs(x) < .007) & (np.abs(y - .012) < .024) | (np.abs(x) < .024) & (np.abs(y - .012) < .007)) & (P[..., 2] > kopf[2] + .03); c = m_(c, rgb('#4a100d'), kr * .92); return dreck(c, P * 0 + 1, .3, 72, '#2a2a1e', .5, .7), .8 - .2 * n
    K.bemale(h, haubenfarbe, 512); hb = K.hautbild('young_caucasian_female')
    def haut(c, P):
        N = len(c); n = fbm(N, 6, 6, 81); ad = fbm(N, 11, 6, 83); ader = glatt(.030, .0, np.abs(ad - .5)) * glatt(.42, .6, n); c = m_(c, ton(c, '#8d968c', .85), .88); c = m_(c, rgb('#37424a'), ader * .45); c = m_(c, c * [.55, .55, .66], glatt(.52, .75, n) * .6); d = P - kopf; tief = np.exp(-((d[..., 1] - .085) / .022) ** 2 - ((np.abs(d[..., 0]) - .031) / .021) ** 2) * (d[..., 2] > .03); mund = np.exp(-((d[..., 1] - .012) / .024) ** 2 - (d[..., 0] / .026) ** 2) * (d[..., 2] > .03); c = m_(c, rgb('#0e0b0c'), np.clip(tief * 1.25, 0, 1) * .95); c = m_(c, rgb('#14090a'), mund * .9); return c, .30 + .2 * n
    H = [K.bemale(t, haut, 1024) for t in K.haut(k, hb, set(w1) | set(w2))]; um = drehe(kopf + [0, 0, .035], np.pi, .92)
    def vorn(v): v = um(v).copy(); t = np.clip((kopf[1] + .02 - v[:, 1]) / .30, 0, 1); v[:, 1] = np.where(v[:, 1] < kopf[1] + .02, kopf[1] + .02 - (kopf[1] + .02 - v[:, 1]) * (.26 + .10 * np.sin(v[:, 0] * 90) + .06 * np.sin(v[:, 0] * 210 + 1)), v[:, 1]); v[:, 0] = kopf[0] + (v[:, 0] - kopf[0]) * (1 - .12 * t); return v  # vor dem Gesicht: kuerzer und nach unten schmal
    nass = lambda c: c * 0 + (np.clip(hell(c) - .10, 0, 1) * .95 + .010)[..., None] * [.85, .88, .80]; hh = [K.kleid(k, 'long01', haar=True, rau=.22, farbe=nass, form=f)[0] for f in (None, vorn)]; K.schreibe('schwester', k, [*H, a, s, h, *hh], N=1024)

def waerter():
    k = K.Koerper('male', alter=.45, muskel=.85, gewicht=.75, groesse=.62, ziele={**{f'armslegs/{s}-hand-scale-incr': .8 for s in 'lr'}}); a, w1 = K.kleid(k, 'male_worksuit01', weite=1.2); s, w2 = K.kleid(k, 'culturalibre_male_boots', farbe=lambda c: ton(c, '#241c15', 1.), rau=.5); kopf = np.array(k.kopf('head')); hals = np.array(k.kopf('neck01'))
    def hose(c, P):
        N = len(c); blau = glatt(.05, .16, c[..., 2] - c[..., 0]); n = fbm(N, 6, 6, 91); fett = glatt(.45, .75, fbm(N, 4, 6, 93)); c1 = ton(c, '#2b2a24', .9) * (.75 + .5 * n)[..., None]; c0 = ton(c, '#6f6a58', .9) * (.75 + .4 * n)[..., None]; c = m_(c0, c1, blau); c = dreck(c, P, .6, 94, '#17120c', .9, .75); c, w = blut(c, P, [.05, 1.20, .25], .15, 95, .9, .5, '#1a0604'); return c, np.clip(.80 - .35 * blau * (1 - .6 * fett) - .3 * w, .22, 1)
    K.bemale(a, hose, 1024); hb = K.hautbild('middleage_caucasian_male')
    def haut(c, P): N = len(c); n = fbm(N, 7, 6, 101); c = m_(c, ton(c, '#7d6a5c', 1.1), .8); c = m_(c, c * [.62, .42, .40], glatt(.50, .72, n) * .8); brand = glatt(hals[1] - .16, hals[1] + .02, P[..., 1] + (n - .5) * .10); c = m_(c, rgb('#0f0a08') * (.6 + 1. * n)[..., None], brand * .96); return dreck(c, P * 0 + 1, .3, 102, '#17110c', .5, .6), .48 + .2 * n
    kopfweg = np.where(k.v[:, 1] > hals[1] + .055)[0] if False else np.where(k.w[:, K.KI['kopf']] > .30)[0]; H = [K.bemale(t, haut, 1024) for t in K.haut(k, hb, set(w1) | set(w2) | set(kopfweg)) if len(t.F) > 40]; h, w3 = K.kleid(k, 'toigo_gloves_medium', farbe=lambda c: ton(c, '#1d1712', .8), rau=.42); H = [t for t in H]; K.schreibe('waerter', k, [*H, a, s, h], N=1024)

def direktor():
    k = K.Koerper('male', alter=.5, muskel=-.5, gewicht=-.75, groesse=.75, ziele={**{f'armslegs/{s}-{q}': w for s in 'lr' for q, w in (('hand-fingers-length-incr', 1.), ('lowerarm-scale-vert-incr', 1.), ('upperarm-scale-vert-incr', .8))}, 'armslegs/upperlegs-height-incr': .35, 'armslegs/lowerlegs-height-incr': .35}); ohnegesicht(k, 90, .9); a, w1 = K.kleid(k, 'toigo_male_double-breasted_suit'); s, w2 = K.kleid(k, 'shoes03', farbe=lambda c: ton(c, '#14110f', .9), rau=.25); kopf = np.array(k.kopf('head'))
    def anzug(c, P): N = len(c); l = hell(c); n = fbm(N, 6, 6, 111); weiss = glatt(.45, .7, l); faden = np.sin(P[..., 0] * 2 * np.pi / .018); streif = glatt(.95, 1., faden); d = ton(c, '#1b1a1c', .9); d = m_(d, d * 1.9 + .02, streif * .4 * (1 - weiss)); d = m_(d, ton(c, '#a39a84', .5), weiss * .9); return dreck(d, P, .22, 112, '#14100c', .8, .25), np.clip(.62 + .2 * n, 0, 1)
    K.bemale(a, anzug, 1024); hb = K.hautbild('old_caucasian_male')
    def haut(c, P):
        N = len(c); n = fbm(N, 6, 6, 121); d = P - kopf; ge = glatt(.0, .05, d[..., 2]) * glatt(-.085, -.05, d[..., 1]) * glatt(.16, .12, d[..., 1]) * glatt(.10, .065, np.abs(d[..., 0])); c = m_(c, ton(c, '#a59a88', 1.), .75); glattc = rgb('#a89c8a') * (.86 + .28 * fbm(N, 9, 6, 123))[..., None]; c = m_(c, glattc, ge * .97); falte = fbm(N, 14, 5, 125, fy=3); c = m_(c, c * [.74, .66, .62], ge * glatt(.035, .0, np.abs(falte - .5)) * .8)
        u = d[..., 0] / .042; my = d[..., 1] - .008 - .006 * (1 - u * u); naht = np.exp(-(my / .0030) ** 2) * (np.abs(u) < 1); stich = np.exp(-(my / .011) ** 2) * (np.abs(u) < .98) * (np.abs((d[..., 0] / .0085) % 1 - .5) < .14); m = np.clip(naht + stich, 0, 1) * (d[..., 2] > .03); c = m_(c, rgb('#1e0c0a'), m * .95); haarr = fbm(N, 90, 3, 126) * glatt(.10, .16, d[..., 1]); c = m_(c, rgb('#3a332a'), haarr * .35); aug = np.exp(-((d[..., 1] - .085) / .024) ** 2 - ((np.abs(d[..., 0]) - .033) / .024) ** 2) * (d[..., 2] > .03); c = m_(c, c * [.52, .44, .44], aug * .85); return c, .42 + .2 * n
    H = [K.bemale(t, haut, 1024) for t in K.haut(k, hb, set(w1) | set(w2))]; K.schreibe('direktor', k, [*H, a, s], N=1024)

def marlene():
    U = 'expression/units/caucasian/'; k = K.Koerper('female', alter=.0, muskel=-.3, gewicht=-.35, groesse=0, ideal=.3, ziele={U + 'eye-left-closure': 1, U + 'eye-right-closure': 1}); a, w1 = K.kleid(k, 'toigo_camisole_dress_with_full_skirt'); kopf = np.array(k.kopf('head'))
    K.bemale(a, lambda c, P: (dreck(np.ones_like(c) * rgb('#cfc9ba') * (.84 + .18 * fbm(len(c), 50, 4, 131) + .20 * (fbm(len(c), 22, 4, 132, fy=4) - .5))[..., None], P, .5, 133, '#6a6450', .35, .10), .85 + 0 * c[..., 0]), 1024); hb = K.hautbild('young_caucasian_female')
    def haut(c, P): N = len(c); c = m_(c, c * [.94, .97, 1.02], .8); d = P - kopf; lid = np.exp(-((d[..., 1] - .082) / .014) ** 2 - ((np.abs(d[..., 0]) - .031) / .02) ** 2) * (d[..., 2] > .03); return m_(c, c * [.80, .68, .72], lid * .6), .46 + .12 * fbm(N, 40, 4, 141)
    H = [K.bemale(t, haut, 1024) for t in K.haut(k, hb, set(w1))]; K.schreibe('marlene', k, [*H, a, K.kleid(k, 'long01', haar=True, rau=.5, farbe=lambda c: c * [1.55, 1.30, 1.05] + [.03, .02, .01])[0], haar(k, 'eyebrow007', '#4a3524', .7, 2.), haar(k, 'eyelashes02', '#1c140f', .7, 1.6)], N=1024)
FIGUREN = dict(held=held, schlaefer=schlaefer, schwester=schwester, waerter=waerter, direktor=direktor, marlene=marlene)
