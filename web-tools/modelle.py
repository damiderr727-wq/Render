#!/usr/bin/env python3
"""Moebel und Requisiten aus Scans (Poly Haven, CC0): laden, ausduennen, in Hausformat schreiben.

Ergebnis:  web/js/daten_modelle.js  (Punkte, Normalen, UV, Dreiecke als base64)
           web/tex/m_<name>.jpg  und  m_<name>_n.jpg  (RG Normale, B Rauheit)
Ursprung wie bei allen Teilen: Bodenmitte, Vorderseite +z, Meter.

Braucht Blender als Python-Modul (pip install bpy).
Aufruf:  python web-tools/modelle.py [name ...]      ohne Namen alle;  --liste zeigt die Einzelteile
"""
import base64, json, os, sys, urllib.request
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import numpy as np
from PIL import Image
HIER = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HIER, '..', 'web'); LAGER = os.path.expanduser('~/.cache/modelle'); JS = f'{WEB}/js/daten_modelle.js'
# name: (Vorlage, Dreiecke, {nur / ohne: Teile des Objektnamens, dreh: Grad um y, tex: Bildgroesse je Stoff, haengt: Ursprung oben, kante: ab diesem Winkel (rad) bleibt eine Kante hart, raus: Innenleben loeschen (halbe Breite, von, bis Hoehe, halbe Laenge), bezug: Farbe fuer helle Polster, ton: Faktor aufs ganze Bild})
M = {
    'rollstuhl': ('wheelchair_01', 3000, {'ton': '#a8a69c', 'kante': 1.4}), 'standuhr': ('vintage_grandfather_clock_01', 2000, {'ohne': 'Hand'}), 'koffer': ('vintage_suitcase', 900, {'nur': '_01_'}), 'sessel': ('ArmChair_01', 1900, {'bezug': '#611f1a'}), 'sofa': ('Sofa_01', 2000, {'bezug': '#4f5f4c'}),
    'bettgestell': ('old_bed_frame', 2600, {'kante': 1.6, 'raus': (.415, .2, .55, .95)}), 'kommode': ('GothicCommode_01', 1500, {}), 'nachttisch': ('painted_wooden_nightstand', 470, {}), 'schrank': ('GothicCabinet_01', 2800, {}), 'fass': ('wine_barrel_01', 1100, {}),
    'kiste': ('wooden_crate_02', 1200, {'dreh': 90}), 'hocker': ('wooden_stool_01', 1200, {}), 'stuhl': ('painted_wooden_chair_01', 724, {'ton': '#b59a7c'}), 'vase': ('antique_ceramic_vase_01', 700, {}), 'kronleuchter': ('Chandelier_03', 7000, {'haengt': 1, 'kante': 1.4}),
    'schaukelstuhl': ('Rockingchair_01', 2200, {}), 'fernseher': ('Television_01', 1300, {}), 'bueste': ('marble_bust_01', 2200, {}), 'statue': ('gothic_statue', 3400, {}),
    'tafel': ('standing_chalkboard_01', 500, {}), 'eimer': ('wooden_bucket_01', 1000, {}), 'besen': ('wooden_broom', 1100, {}), 'tonne': ('barrel_stove', 900, {}), 'muelltonne': ('metal_trash_can', 1300, {'nur': 'rust'}), 'karton': ('cardboard_box_01', 900, {}),
    'wagen': ('tool_cart', 2800, {}), 'metallregal': ('worn_metal_rack', 1100, {}), 'mikroskop': ('vintage_microscope', 2200, {'tex': 256}), 'anrichte': ('painted_wooden_cabinet', 1300, {}), 'vitrine': ('vintage_cabinet_01', 3400, {}), 'kaminuhr': ('mantel_clock_01', 1300, {'tex': 256}),
}
def hol(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read()
def laden(a):
    D = f'{LAGER}/{a}'; ziel = f'{D}/{a}.gltf'
    if not os.path.exists(ziel):
        g = json.loads(hol(f'https://api.polyhaven.com/files/{a}'))['gltf']['1k']['gltf']; os.makedirs(D, exist_ok=True)
        for k, v in g['include'].items():
            q = os.path.normpath(f'{D}/{k}'); assert q.startswith(D + '/'), k; os.makedirs(os.path.dirname(q), exist_ok=True); open(q, 'wb').write(hol(v['url']))
        open(ziel, 'wb').write(hol(g['url']))
    return ziel
def szene(a):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=laden(a)); return bpy
def liste(n):
    a, t, o = M[n]; bpy = szene(a); Z = []
    for q in bpy.data.objects:
        if q.type != 'MESH': continue
        P = np.array([list(q.matrix_world @ v.co) for v in q.data.vertices]); lo, hi = P.min(0), P.max(0); Z.append(f"   {q.name:44s} {sum(len(p.vertices) - 2 for p in q.data.polygons):6d}  x {lo[0]:.2f}..{hi[0]:.2f}  y(oben) {lo[2]:.2f}..{hi[2]:.2f}  z {-hi[1]:.2f}..{-lo[1]:.2f}  {[m.name for m in q.data.materials]}")
    return n + '\n' + '\n'.join(Z)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
glatt = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def karten(m):
    """Bilder eines Blender-Stoffs: Farbe, Normale, arm (G Rauheit, B Metall)"""
    A = {}
    for q in m.node_tree.nodes:
        if q.type == 'TEX_IMAGE':
            f = os.path.basename(q.image.filepath); A['nor' if '_nor' in f else 'arm' if '_arm' in f or '_rough' in f or '_metal' in f else 'diff'] = os.path.join(os.path.dirname(q.image.filepath_from_user()), f)
    return A
def machen(n):
    a, ziel, o = M[n]; bpy = szene(a); import bmesh; from mathutils import Matrix
    T = o.get('tex', 512); O = [q for q in bpy.data.objects if q.type == 'MESH' and o.get('nur', '') in q.name and not (o.get('ohne') and o['ohne'] in q.name)]
    S = sorted({m.name for q in O for m in q.data.materials if 'glass' not in m.name}); gesamt = sum(len(p.vertices) - 2 for q in O for p in q.data.polygons); P, N, U = [], [], []
    for q in O:
        me = q.data; me.transform(q.matrix_world); b = bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b, geom=[f for f in b.faces if 'glass' in me.materials[f.material_index].name], context='FACES'); r = o.get('raus'); r and bmesh.ops.delete(b, geom=[f for f in b.faces if all(abs(v.co.x) < r[0] and r[1] < v.co.z < r[2] and abs(v.co.y) < r[3] for v in f.verts)], context='FACES'); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(me); b.free(); q.matrix_world = Matrix(); me.attributes.remove(me.attributes['custom_normal']) if 'custom_normal' in me.attributes else None
        z = min(1., ziel / (sum(len(p.vertices) - 2 for p in me.polygons) if 'raus' in o else gesamt))
        if z < .98: d = q.modifiers.new('d', 'DECIMATE'); d.ratio = z; d.use_collapse_triangulate = True
        d = q.modifiers.new('t', 'TRIANGULATE'); e = q.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.shade_smooth() if hasattr(e, 'shade_smooth') else None; e.set_sharp_from_angle(angle=o.get('kante', .75)); uv = e.uv_layers[0].data; cn = e.corner_normals
        for f in e.polygons:
            m = e.materials[f.material_index].name; k = S.index(m)
            for l in f.loop_indices: v = e.vertices[e.loops[l].vertex_index].co; w = cn[l].vector; t = uv[l].uv; P.append((v.x, v.z, -v.y)); N.append((w.x, w.z, -w.y)); U.append((t[0], t[1], k))
    P, N, U = np.array(P), np.array(N), np.array(U); w = np.radians(o.get('dreh', 0)); R = np.array([[np.cos(w), 0, np.sin(w)], [0, 1, 0], [-np.sin(w), 0, np.cos(w)]]); P, N = P @ R.T, N @ R.T
    lo, hi = P.min(0), P.max(0); P -= [(lo[0] + hi[0]) / 2, hi[1] if o.get('haengt') else lo[1], (lo[2] + hi[2]) / 2]; lo, hi = P.min(0), P.max(0); aus = (U[:, :2] < -.01).any() or (U[:, :2] > 1.01).any()
    U2 = np.stack([(np.clip(U[:, 0], 0, 1) + U[:, 2]) / len(S), np.clip(U[:, 1], 0, 1)], -1)
    V = np.concatenate([np.round((P - lo) / np.maximum(hi - lo, 1e-9) * 65535), np.round(N * 127), np.round(U2 * 65535)], -1).astype(np.int64); E, I = np.unique(V, axis=0, return_inverse=True); I = I.reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; assert len(E) < 65536
    D = E[:, 0:3].astype('<u2').tobytes() + E[:, 6:8].astype('<u2').tobytes() + I.astype('<u2').tobytes() + E[:, 3:6].astype('i1').tobytes()
    A, B = np.zeros((T, T * len(S), 3)), np.zeros((T, T * len(S), 4)); bild = lambda f: np.asarray(Image.open(f).convert('RGB').resize((T, T), Image.LANCZOS), dtype=np.float32) / 255.
    for k, m in enumerate(S):
        K = karten(bpy.data.materials[m]); c = bild(K['diff']) if 'diff' in K else np.full((T, T, 3), .5); nr = bild(K['nor']) if 'nor' in K else np.full((T, T, 3), [.5, .5, 1.]); arm = bild(K['arm']) if 'arm' in K else np.full((T, T, 3), [1., .7, 0.]); l = c.mean(-1)
        if 'bezug' in o: hell = glatt(.38, .58, l) * glatt(.30, .12, c.max(-1) - c.min(-1)); c = c * (1 - hell[..., None]) + hell[..., None] * rgb(o['bezug']) * (l / l[hell > .5].mean())[..., None]
        if 'ton' in o: c = c * rgb(o['ton'])
        c = c * (.80 + .20 * arm[..., :1]); s = slice(k * T, k * T + T); A[:, s] = c; B[:, s] = np.concatenate([nr[..., :2], np.clip(arm[..., 1:2], .06, 1), 1 - .5 * arm[..., 2:3]], -1)
    ab = lambda x: Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)); ab(A).save(f'{WEB}/tex/m_{n}.webp', quality=84); ab(B).save(f'{WEB}/tex/m_{n}_n.webp', quality=82, alpha_quality=80, exact=True)
    lin = np.where(A <= .04045, A / 12.92, ((A + .055) / 1.055) ** 2.4); print(f"{n:15s} {gesamt:6d} -> {len(I):5d} Dreiecke {len(E):5d} Punkte  {np.round(hi - lo, 2)}  Stoffe {len(S)}{'  UV ausserhalb!' if aus else ''}", flush=True)
    return n, {'n': len(E), 'i': len(I) * 3, 'lo': [round(float(x), 4) for x in lo], 'hi': [round(float(x), 4) for x in hi], 'f': [round(float(x), 4) for x in lin.reshape(-1, 3).mean(0)], 'd': base64.b64encode(D).decode()}
if __name__ == '__main__':
    N = [a for a in sys.argv[1:] if a[0] != '-'] or list(M)
    with ThreadPoolExecutor(8) as e: list(e.map(laden, {M[n][0] for n in N}))
    if '--liste' in sys.argv:
        with ProcessPoolExecutor(4, max_tasks_per_child=1) as e: print('\n'.join(e.map(liste, N)))
    else:
        kopf = '// Erzeugt von web-tools/modelle.py - nicht von Hand aendern. Vorlagen: Poly Haven, CC0\nexport const MODELLE = '; alt = json.loads(open(JS).read().split('MODELLE = ', 1)[1].rstrip().rstrip(';')) if os.path.exists(JS) else {}
        with ProcessPoolExecutor(4, max_tasks_per_child=1) as e: alt.update(e.map(machen, N))
        open(JS, 'w').write(kopf + '{\n' + ',\n'.join(f'"{k}": {json.dumps(alt[k])}' for k in M if k in alt) + '\n};\n')
