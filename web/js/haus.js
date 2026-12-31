// Das Haus als reine Daten. Alles, was hier steht, kann der Editor aendern.
// Raum: x0..x1, z0..z1 Innenmasse, y Bodenhoehe, h Hoehe. Norden ist -z.
// Teile: r in Grad. 0 = Vorderseite nach Sueden, 90 = nach Osten, 180 = nach Norden, -90 = nach Westen
// mond: Richtung des Mondlichts (wohin es faellt); strom: haengt am Sicherungskasten
export const EG = 0, OG = 4, DG = 8.6, KG = -3.4, TK = -7.4;

const T = (t, x, z, r = 0, o = {}) => ({ t, x, z, r, ...o });
const H = (t, x, y, z, r = 0, o = {}) => ({ t, x, y, z, r, ...o });     // mit Hoehe
const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();

const raeume = {
  // ============================================================ Erdgeschoss
  halle: {
    name: 'Empfangshalle', stufe: 0, x0: -6, x1: 6, z0: 0, z1: 12, y: EG, h: 7.1, dichte: 11,
    boden: 'schach', decke: 'putz', df: '#cfc6b4', mond: [.22, -.62, -.75],
    wand: { unten: 'taefelung', uh: 1.1, oben: 'tapete', of: '#a5665a', kranz: 'putz', kf: '#d8cfbc', fries: .7 }, balken: { n: 4, b: .24, h: .26 },
    teile: [
      T('treppe', 0, 5.4, 0, { b: 2.8, h: 2, l: 3.5, n: 12, voll: 1, laeufer: '#7a1f22' }),
      T('podest', 0, .95, 0, { b: 2.8, d: 1.9, h: 2, massiv: 1, dick: 2 }),
      H('treppe', -1.4, 2, .85, 90, { b: 1.7, h: 2, l: 3, n: 12, laeufer: '#7a1f22' }), H('treppe', 1.4, 2, .85, -90, { b: 1.7, h: 2, l: 3, n: 12, laeufer: '#7a1f22' }),
      T('podest', -5.2, 6, 0, { b: 1.6, d: 12, h: 4 }), T('podest', 5.2, 6, 0, { b: 1.6, d: 12, h: 4 }),
      H('gelaender', -4.42, 4, 6.87, 90, { l: 10.2 }), H('gelaender', 4.42, 4, 6.87, 90, { l: 10.2 }),
      H('gelaender', -2.95, 2, 1.72, 180, { l: 2.9, steig: 2 }), H('gelaender', 2.95, 2, 1.72, 0, { l: 2.9, steig: 2 }),
      T('gelaender', -1.36, 3.65, 90, { l: 3.5, steig: 2 }), T('gelaender', 1.36, 3.65, 90, { l: 3.5, steig: 2 }),
      ...[2.6, 6.2, 11.4].flatMap(z => [T('saeule', -4.55, z, 0, { h: 3.78, g: .13, stoff: 'marmor', ton: '#c9beaa' }), T('saeule', 4.55, z, 0, { h: 3.78, g: .13, stoff: 'marmor', ton: '#c9beaa' })]),
      T('kronleuchter', 0, 7.2, 0, { y: 7.1, l: 1.5, g: .95, n: 12, st: 2.2 }),
      T('teppich', 0, 8.6, 0, { b: 3.6, d: 5.2, stoff: 'teppich_rot' }),
      T('tresen', 3.05, 8.7, -90, { b: 3.2 }), H('klingel', 2.95, 1.13, 7.6), H('tischlampe', 3.1, 1.13, 10, 0, { ton: '#3f7a4e' }), H('papiere', 3.05, 1.128, 8.4, 0, { n: 4, g: .3 }), H('telefon', 3.2, 1.128, 9.2, -90), H('buchstapel', 3.2, 1.128, 7.35, 20, { n: 3 }),
      H('schluesselbrett', 5.97, 1.25, 8.7, -90), T('tresor', 5.62, 10.9, -90), T('hocker', 4.3, 8.9), T('aktenschrank', 5.68, 6.95, -90, { h: 1.35, ton: '#8a8f80' }),
      T('standuhr', 2.35, .22, 0, { std: 3, min: 40, y: 0, x: 2.6, z: 2.0, weg: 1 }), T('standuhr', -5.8, 10.2, 90, { std: 3, min: 40 }),
      T('sessel', -3.1, 10.6, 150), T('sessel', -1.7, 11.1, -170, { ton: '#4a4a34' }), T('rundtisch', -2.6, 9.6, 0, { g: .34, h: .58 }), H('vase', -2.6, .58, 9.6), T('palme', 1.9, 11.2, 0, { h: 1.9 }), T('palme', -5.5, 5.3, 0, { h: 1.7 }),
      H('gemaelde', -3.0, 5.7, .02, 0, { bild: 0, b: .9 }), H('gemaelde', 3.0, 5.7, .02, 0, { bild: 1, b: .9 }), H('gemaelde', 0, 4.5, .02, 0, { bild: 4, b: 2.1, rahmen: .12 }),
      H('wandlampe', -1.75, 4.1, .02, 0, { st: .8 }), H('wandlampe', 1.75, 4.1, .02, 0, { st: .8 }), H('wandlampe', -5.98, 2.0, 3.2, 90), H('wandlampe', 5.98, 2.0, 6.2, -90, { st: .8 }), H('wandlampe', -5.98, 5.9, 9, 90, { st: .7 }), H('wandlampe', 5.98, 5.9, 4, -90, { st: .7 }),
      H('gemaelde', -5.98, 5.9, 3.4, 90, { bild: 2, b: .7 }), H('gemaelde', 5.98, 5.9, 10, -90, { bild: 3, b: .7 }), H('plakat', -5.98, 1.75, 5.2, 90, { bild: 0 }),
      T('koffer', -4.9, 11.3, 60), T('koffer', -4.4, 11.6, 100, { ton: '#4a3a2a' }), T('garderobe', -5.3, 9.0, 0), H('kommode', 5.6, 4, 2.5, -90, { b: 1.0 }), H('vase', 5.6, 4.88, 2.5, 0, { ton: '#6a4a3a' }), H('stuhl', -5.6, 4, 9.8, 90),
      T('heizkoerper', -2.4, 11.85, 180, { n: 8, weg: 1 }), T('statue', 2.9, 2.7, 10), H('fleck', -4.75, 0, 1.8, 6, { bild: 2, g: .5, l: 3.4 }), H('spur', -4.1, 1.5, .006, 0, { bild: 3, b: .9 }), H('bueste', -5.55, 4.88, 2.6, 90, { weg: 1 }),
    ],
    kameras: [
      { p: [1.75, 3.4, 3.2], zone: [1.6, 5.6, 6, 12], y: [-1, 1.2], fov: 56, blick: [4, .8, 9.6], folge: .5 },
      { p: [4.9, 3.25, 10.9], zone: [-6, 5.6, 6, 12], y: [-1, 1.2], fov: 58, blick: [-1.2, .9, 6.6], folge: .55 },
      { p: [0.74, 2.69, 10.82], zone: [-1.5, 0, 6, 6], y: [-1, 1.2], fov: 51, blick: [2.3, 0.9, 2.5], folge: .7 },
      { p: [-.4, 2.6, 9.6], zone: [-6, 0, -1.5, 6], y: [-1, 1.2], fov: 52, blick: [-4.6, 1, 2.2], folge: .7 },
      { p: [0, 5.6, 11.4], zone: [-6, 0, 6, 5.6], y: [.5, 3.7], fov: 48, blick: [0, 2.8, 1.5], folge: .6 },
      { p: [4.4, 6.7, 11.3], zone: [-6, 0, -4, 12], y: [3.7, 9], fov: 50, blick: [-5.2, 4.9, 5], folge: .75 },
      { p: [-4.4, 6.7, 11.3], zone: [4, 0, 6, 12], y: [3.7, 9], fov: 50, blick: [5.2, 4.9, 5], folge: .75 }, { p: [-3.25, 2.84, 11.07], zone: [-1.05, 10.55, 1.25, 12.05], y: [-1, 1.2], fov: 50, blick: [0, 0.9, 11.4], folge: .5 },
    ],
  },
  speise: {
    name: 'Speisesaal', stufe: 0, x0: -17, x1: -6.3, z0: 3, z1: 12, y: EG, h: 3.6, boden: 'parkett', decke: 'putz', df: '#c8bda8', mond: [.12, -.55, -.83],
    wand: { unten: 'taefelung', uh: 1.1, oben: 'tapete', of: '#6f7d5c', kranz: 'putz', kf: '#d0c6b0' }, balken: { n: 5, b: .2, h: .2, quer: 1 },
    teile: [
      T('teppich', -11.6, 7.4, 0, { b: 6.4, d: 3.6, stoff: 'teppich_gold' }), T('tisch', -11.6, 7.4, 0, { b: 5.0, d: 1.25, tuch: '#c8c0ac' }),
      ...reihe(5, i => [T('stuhl', -13.6 + i, 6.45, i === 3 ? 25 : 0), T('stuhl', -13.6 + i, 8.35, i === 1 ? 140 : 180)]), T('stuhl', -14.6, 7.4, 90, { s: 1.08 }), T('stuhl', -8.5, 7.5, -70, { s: 1.08 }),
      ...reihe(5, i => [H('geschirr', -13.6 + i, .765, 6.98, 180), H('geschirr', -13.6 + i, .765, 7.82, 0)]), H('kerzen', -12.6, .765, 7.4, 0, { n: 5 }), H('kerzen', -10.6, .765, 7.4, 40, { n: 5 }), H('vase', -11.6, .765, 7.4, 0, { s: .7, ton: '#8a8a78' }),
      T('kamin', -11.6, 3.05, 0), H('gemaelde', -11.6, 2.35, 3.02, 0, { bild: 5, b: 1.35 }), H('kerzen', -12.35, 1.26, 3.2, 0, { n: 1 }), H('uhr', -10.95, 1.45, 3.14, 0, { weg: 1 }),
      T('kommode', -8.6, 3.3, 0, { b: 1.5, h: .95 }), H('geschirr', -8.9, .95, 3.3, 0, { stapel: 9 }), H('kerzen', -8.2, .95, 3.3, 0, { n: 3, weg: 1 }), H('gemaelde', -8.6, 2.1, 3.02, 0, { bild: 6, b: .9 }),
      T('vitrine', -16.7, 9.4, 90, { b: 1.7, h: 2.3 }), T('standuhr', -16.8, 5.0, 90, { std: 3, min: 40 }), H('gemaelde', -16.98, 2.0, 7.2, 90, { bild: 1, b: .6 }), H('gemaelde', -6.32, 2.0, 5.2, -90, { bild: 3, b: .6 }), T('palme', -6.9, 11.3, 0, { h: 1.8 }), T('palme', -16.4, 11.4, 0, { h: 1.6 }),
      T('sofa', -6.85, 10, -90, { b: 1.7, weg: 1 }), H('wandlampe', -14.4, 2.1, 3.02, 0, { st: .7 }), H('wandlampe', -6.32, 2.1, 6.4, -90, { st: .8 }), H('wandlampe', -16.98, 2.1, 6.2, 90, { st: .7 }), T('heizkoerper', -11.6, 11.85, 180, { n: 12 }), H('kaminuhr', -11.3, 1.26, 3.2), H('spur', -13.75, 1.4, 3.006, 0, { bild: 3, b: .9 }), T('fleck', -14.7, 4.3, 100, { bild: 1, g: .45 }),
    ],
    kameras: [{ p: [-6.75, 2.95, 3.5], zone: [-17, 3, -6.3, 12], fov: 60, blick: [-12, .8, 8], folge: .5 }, { p: [-16.5, 2.9, 11.5], zone: [-9.2, 3, -6.3, 12], fov: 52, blick: [-8, 1, 6.5], folge: .5 }],
  },
  kueche: {
    name: 'Küche', stufe: 0, x0: -17, x1: -9.3, z0: -4, z1: 2.7, y: EG, h: 3.2, boden: 'bodenfliese', decke: 'putz', df: '#b8b09c', mond: [.8, -.55, .1],
    wand: { unten: 'wandfliese', uh: 1.6, uf: '#c8d0c0', oben: 'putz', of: '#b5ab92', holz: 'holz_hell', sf: '#8a9080', sockel: 0 },
    teile: [
      T('herd', -13, -3.5, 0, { an: 1, rohr: 3.2 }), T('hackblock', -13.2, -.3, 0), T('tisch', -11.6, -.4, 90, { b: 1.7, d: .8, stoff: 'holz_hell', ton: '#b09a78' }), T('spuele', -16.65, -1.2, 90), H('toepfe', -13.1, 2.5, -.4, 0, { b: 1.9 }),
      T('regal', -15.5, -3.75, 0, { b: 1.5, h: 2.0, ware: 'dosen' }), T('spind', -10.2, 2.35, 180, { b: 1.3, h: 2.1, stoff: 'lack', ton: '#9aa890' }), H('regalbrett', -16.98, 1.7, 1.1, 90, { b: 1.3, ware: 'teller' }), H('regalbrett', -16.98, 2.1, 1.1, 90, { b: 1.3, ware: 'teller' }), H('regalbrett', -10.8, 1.75, -3.98, 0, { b: 1.5, ware: 'flaschen' }), T('anrichte', -10.8, -3.7, 0, { b: 1.5, h: .9, ton: '#9aa890' }),
      T('sack', -16.6, 2.2, 0), T('sack', -16.1, 2.35, 60, { ton: '#8a7a58' }), T('fass', -15.4, 2.3, 0), H('haengelampe', -13.1, 3.2, -1.3, 0, { l: .55, st: 1.2, ton: '#6f7f6a' }), H('haengelampe', -11.4, 3.2, 1.2, 0, { l: .55, st: .8, ton: '#6f7f6a' }),
      H('geschirr', -11.6, .765, -.9, 0, { stapel: 6 }), H('flasche', -11.45, .765, -.2), H('moerser', -11.7, .765, .1), T('fleck', -13.9, .8, 0, { g: .55 }), T('kiste', -9.75, .9, -80, { g: .5 }), T('eimer', -16.4, -2.7, 30), T('besen', -9.56, -2.3, -90, { lehn: -.14 }), T('muelltonne', -9.72, -3.5, 200), H('spur', -11.95, 1.6, -3.994, 0, { bild: 1, b: 1.1 }), H('fleck', -14.6, 0, 1.9, 15, { bild: 2, g: .45, l: 1.8 }),
    ],
    kameras: [{ p: [-16.4, 2.75, 2.1], fov: 62, blick: [-12.4, .9, -.9], folge: .55 }],
  },
  vorrat: {
    name: 'Vorratskammer', stufe: 0, x0: -9, x1: -6.3, z0: -4, z1: 2.7, y: EG, h: 2.8, boden: 'stein', decke: 'beton', dunkel: 1,
    wand: { oben: 'ziegel', of: '#a89a90', sockel: 0, holz: 'holz_hell', sf: '#8a6a48' },
    teile: [
      T('regal', -6.55, -.4, -90, { b: 2.2, h: 2.2, ware: 'gemischt' }), T('regal', -6.55, -2.7, -90, { b: 2.0, h: 2.2, ware: 'flaschen' }), T('regal', -8.72, -2.6, 90, { b: 1.8, h: 2.0, ware: 'dosen' }), T('kiste', -8.5, 2.2, 10), T('kiste', -7.9, 2.3, -12, { g: .45 }), H('kiste', -8.45, .44, 2.25, 30, { g: .4 }), T('fass', -6.7, 2.2), T('sack', -6.75, 1.4, 30), T('sack', -7.2, -3.6, 0), T('fleck', -7.6, -1.2, 0, { g: .7 }), H('stumpen', -8.6, 1.31, -3.0, 0, { weg: 1 }), H('kette', -7.6, 2.8, -.8, 0, { l: 1.1 }), H('kette', -7.4, 2.8, -1.4, 0, { l: .8 }),
      H('licht', -7.6, 2.2, 2.2, 0, { st: .12, farbe: '#8aa0c0' }), T('karton', -8.65, .9, 20), T('karton', -8.7, .35, -15, { g: .85 }), H('spur', -7.2, 1.5, -3.994, 0, { bild: 5, b: 1.4 }),
    ],
    kameras: [{ p: [-8.65, 2.45, 2.3], fov: 62, blick: [-7.4, .7, -1.6], folge: .4 }, { p: [-8.03, 2.15, -1.49], zone: [-9.05, 1.15, -6.95, 2.65], fov: 49, blick: [-8, 0.9, 2.1], folge: .5 }],
  },
  lese: {
    name: 'Lesesaal', stufe: 0, x0: 6.3, x1: 16.3, z0: 2, z1: 12, y: EG, h: 3.7, boden: 'parkett', decke: 'putz', df: '#bfb298', mond: [-.78, -.55, -.12],
    wand: { unten: 'taefelung', uh: 1.1, oben: 'tapete', of: '#5a6d78', kranz: 'holz' }, balken: { n: 4, b: .22, h: .24 },
    teile: [
      ...reihe(3, i => T('buecherregal', 7.3 + i * 1.32, 11.78, 180, { b: 1.28, h: 3.0 })), ...reihe(2, i => T('buecherregal', 6.52, 6.6 + i * 1.32, 90, { b: 1.28, h: 3.0 })), T('buecherregal', 9.0, 2.22, 0, { b: 1.4, h: 3.0 }),
      T('buecherregal', 11.2, 9.2, 90, { b: 1.8, h: 2.3 }), T('buecherregal', 11.58, 9.2, -90, { b: 1.8, h: 2.3 }),
      T('kamin', 14.9, 2.05, 0, { st: .9 }), H('gemaelde', 14.9, 2.35, 2.02, 0, { bild: 0, b: .75 }), T('teppich', 14.0, 5.0, 0, { b: 3.4, d: 2.8, stoff: 'teppich_blau' }), T('sessel', 13.2, 4.6, 130), T('sessel', 15.6, 4.8, -140, { ton: '#3d4a3a' }), T('rundtisch', 14.5, 5.5, 0, { g: .36, h: .6 }), H('buchstapel', 14.45, .6, 5.45), H('kerzen', 14.62, .6, 5.62, 0, { n: 1, st: 1.2 }),
      T('tisch', 9.3, 6.4, 0, { b: 2.2, d: 1.0 }), T('stuhl', 8.7, 5.65, 0), T('stuhl', 9.9, 7.2, 170), H('tischlampe', 9.0, .76, 6.4, 0, { st: 1.7 }), H('buchstapel', 9.7, .76, 6.3, 30, { n: 5 }), H('papiere', 9.4, .76, 6.6), T('globus', 6.95, 10.4), T('sofa', 13.7, 11.5, 180, { b: 2.0 }), T('stehlampe', 15.4, 11.4), H('grammophon', 12.0, .88, 2.35, 0, { weg: 1 }),
      H('gemaelde', 11.1, 2.1, 2.02, 0, { bild: 4, b: 1.0, weg: 1 }), H('wandlampe', 12.95, 2.1, 2.02, 0, { st: 1.1 }), H('wandlampe', 6.32, 2.1, 5.2, 90, { st: 1.1 }), H('wandlampe', 16.28, 2.1, 10.2, -90, { st: 1.1 }), H('buchstapel', 12.5, 0, 10.6, 0, { n: 6 }), H('buchstapel', 8.2, 0, 10.9, 0, { n: 4 }), T('heizkoerper', 16.15, 6.7, -90, { n: 10 }), H('kaminuhr', 15.25, 1.26, 2.2), H('bueste', 11.39, 2.32, 9.6, 90), H('spur', 8.0, 2.6, 2.006, 0, { bild: 5, b: 1.5 }),
    ],
    kameras: [{ p: [15.84, 3.22, 2.72], zone: [6.3, .3, 16.3, 12], fov: 52, blick: [12.8, 0.8, 5.7], folge: .55 }, { p: [6.75, 2.95, 2.4], zone: [6.3, 7.8, 11.2, 12], fov: 58, blick: [9, 1, 9.5], folge: .6 }, { p: [11.21, 1.59, 2.2], zone: [13.75, 2.35, 16.05, 3.65], fov: 58, blick: [14.9, 0.9, 2.8], folge: .5 }],
  },
  musik: {
    name: 'Musiksalon', stufe: 0, x0: 6.3, x1: 16.3, z0: -7, z1: 1.7, y: EG, h: 3.8, boden: 'parkett', decke: 'putz', df: '#d2c6b0', mond: [-.72, -.6, .3],
    wand: { unten: 'taefelung', uh: 1.1, oben: 'tapete', of: '#8c5a66', kranz: 'putz', kf: '#d8ccb2' },
    teile: [
      T('teppich', 11.6, -3.0, 0, { b: 4.6, d: 3.6, stoff: 'teppich_rot' }), T('fluegel', 11.9, -3.1, 20), T('hocker', 11.5, -1.75, 0, { h: .5 }),
      T('cello', 8.0, -6.45, 20), T('notenstaender', 8.9, -5.7, 40), T('stuhl', 8.3, -5.2, 60), T('notenstaender', 14.9, -5.6, -40), T('stuhl', 15.5, -5.2, -110),
      ...reihe(4, i => T('stuhl', 8.2 + i * .75, .9, 180 + (i === 2 ? 30 : 0))), T('sofa', 6.9, -2.2, 90, { b: 2.0, ton: '#5a2c36' }), T('palme', 6.9, -6.4, 0, { h: 1.9 }), T('palme', 15.7, 1.1, 0, { h: 1.8 }), T('stehlampe', 7.0, -.5), T('kronleuchter', 11.4, -2.6, 0, { y: 3.8, l: .75, g: .6, n: 8, st: 1.0 }), T('kommode', 15.95, -2.9, -90, { b: 1.3 }), H('grammophon', 15.95, .88, -2.9, -90), H('gemaelde', 10.2, 2.2, -6.98, 0, { bild: 1, b: .7 }), H('gemaelde', 13.4, 2.2, -6.98, 0, { bild: 3, b: .7 }), H('gemaelde', 11.8, 2.3, -6.98, 0, { bild: 5, b: 1.2 }), H('kerzen', 12.3, 1.0, -3.4, 0, { n: 3, weg: 1 }), T('tuchmoebel', 14.6, 1.1, 0, { b: 1.2, h: 1.0, d: .7 }), H('spur', 13.4, 2.9, 1.694, 180, { bild: 5, b: 1.7 }),
    ],
    kameras: [{ p: [15.8, 3.1, 1.2], fov: 60, blick: [10.8, .9, -3.2], folge: .5 }],
  },
  nordflur: {
    name: 'Nordflur', stufe: 0, x0: -6, x1: -3, z0: -14, z1: -.3, y: EG, h: 3.0, boden: 'dielen', bdreh: 1, decke: 'putz', df: '#b8ad98', mond: [.9, -.42, 0],
    wand: { unten: 'taefelung', uh: 1.1, oben: 'streif', of: '#8a9a78', kranz: 'holz' },
    teile: [
      T('teppich', -4.5, -7.2, 0, { b: 1.3, d: 12.4, stoff: 'laeufer' }), H('wandlampe', -3.02, 1.95, -3.9, -90), H('wandlampe', -5.98, 1.95, -10, 90, { st: .8 }), H('wandlampe', -3.02, 1.95, -11.8, -90, { st: .8 }), H('gemaelde', -3.02, 1.8, -5.9, -90, { bild: 2, b: .55 }), H('gemaelde', -5.98, 1.8, -12.2, 90, { bild: 0, b: .55 }), H('gemaelde', -3.02, 1.8, -9.6, -90, { bild: 6, b: .7 }), T('kommode', -5.72, -5.9, 90, { b: .9, d: .4 }), H('vase', -5.72, .88, -5.9), T('rollstuhl', -3.6, -13.2, -35), H('sicherungskasten', -5.98, 1.1, -11.2, 90, { leer: 1 }), H('plakat', -5.98, 1.75, -4.8, 90, { bild: 3 }), T('stuhl', -3.35, -10.8, -90), T('heizkoerper', -3.12, -4.9, -90, { n: 7 }), H('fleck', -4.85, .017, -2.5, 3, { bild: 2, g: .5, l: 3.4 }), H('fleck', -4.75, .017, -5.7, -5, { bild: 2, g: .5, l: 3.4 }), H('spur', -3.006, 1.35, -6.45, -90, { bild: 3, b: .9 }), H('spur', -5.994, 1.95, -3.5, 90, { bild: 4, b: 1.1, h: 1.5 }), H('spur', -3.006, 2.3, -8.7, -90, { bild: 5, b: 1.3 }),
    ],
    kameras: [{ p: [-3.34, 2.15, -1.04], zone: [-6, -14, -3, -6.8], fov: 52, blick: [-4.9, 0.8, -10.5], folge: .5 }, { p: [-3.57, 2.2, -13.26], zone: [-6, -6.8, -3, -.3], fov: 50, blick: [-4.3, 0.8, -3], folge: .5 }],
  },
  apotheke: {
    name: 'Apotheke', stufe: 0, x0: -2.7, x1: 3.3, z0: -6.3, z1: -.3, y: EG, h: 3.1, boden: 'bodenfliese', bf: '#c8d0b8', decke: 'putz',
    wand: { unten: 'taefelung', uh: 1.1, oben: 'putz', of: '#a8b090', kranz: 'holz' },
    teile: [
      T('apothekerschrank', .3, -5.98, 0, { b: 3.4 }), T('apothekerschrank', 2.98, -3.2, -90, { b: 2.2 }), T('tisch', .2, -3.0, 0, { b: 2.0, d: .9 }), H('waage', -.4, .76, -3.0, 20), H('moerser', .2, .76, -2.85), H('flasche', .55, .76, -3.2), H('flasche', .7, .76, -3.0, 0, { klein: 1, ton: '#26452f' }), H('tiegel', .85, .76, -3.25), H('papiere', .5, .76, -2.75, 0, { n: 4, g: .3 }), H('haengelampe', .2, 3.1, -3.0, 0, { l: .7, st: 1.3, ton: '#4f6a52' }), T('hocker', .3, -2.2), T('regal', 1.8, -.55, 180, { b: 1.6, h: 2.0, ware: 'flaschen' }), T('aktenschrank', -2.4, -5.6, 90, { h: 1.35 }), T('leiter', 0, 0, 0, { weg: 1 }), H('plakat', -.6, 1.8, -.32, 180, { bild: 2 }), T('waschbecken', -2.4, -1.2, 90), H('spiegel', -2.68, 1.35, -1.2, 90), T('truemmer', 1.9, -1.8, 0, { n: 8, stoff: 'emaille', g: .4 }), H('mikroskop', -.72, .76, -2.85, 200), T('karton', -2.4, -4.4, 80),
    ],
    kameras: [{ p: [-2.3, 2.7, -.7], fov: 62, blick: [.8, .9, -3.8], folge: .5 }],
  },
  baeder: {
    name: 'Bäderabteilung', stufe: 0, x0: -13.3, x1: -6.3, z0: -11.3, z1: -4.3, y: EG, h: 3.0, boden: 'bodenfliese', bf: '#b8c8bc', decke: 'putz', df: '#a8ac9c', spiegel: 1, mond: [.7, -.6, .35],
    wand: { unten: 'wandfliese', uh: 2.0, uf: '#a8c0b0', oben: 'putz', of: '#a8a890', sockel: 0, holz: 'holz_hell', sf: '#8a9a88' },
    teile: [
      T('wanne', -11.9, -10.3, 0), T('wanne', -11.9, -8.3, 0, { wasser: 'faul' }), T('wanne', -11.9, -6.3, 0, { wasser: 'klar' }), T('paravent', -10.3, -9.3, 90), T('paravent', -10.4, -7.2, 80), T('waschbecken', -8.6, -11.05, 0), T('waschbecken', -7.6, -11.05, 0), H('spiegel', -8.6, 1.35, -11.28, 0), H('spiegel', -7.6, 1.35, -11.28, 0), H('dusche', -6.32, 0, -9.6, -90), H('dusche', -6.32, 0, -10.6, -90), T('rollstuhl', -7.3, -5.2, 200), T('regal', -9.4, -4.55, 180, { b: 1.4, ware: 'waesche', stoff: 'lack' }), H('leuchtstab', -9.8, 3.0, -7.8, 90, { b: 1.4, st: .7, farbe: '#cfe6cf' }), T('hocker', -10.7, -6.0, 0, { polster: 0 }), T('fleck', -10.3, -8.3, 0, { g: .7 }), T('fleck', -9.0, -7.3, 40, { g: .35 }), H('rohr', 0, 0, 0, 0, { p: [[-13.15, .05, -4.6], [-13.15, 2.7, -4.6], [-13.15, 2.7, -11.1], [-6.5, 2.7, -11.1]], g: .045 }), H('plakat', -10.9, 1.7, -4.32, 180, { bild: 1, weg: 1 }), T('eimer', -12.7, -4.8, 0), H('spur', -13.294, 1.2, -5.7, 90, { bild: 6, b: 1.2, h: 1.7 }), H('spur', -6.306, 1.35, -8.8, -90, { bild: 3, b: 1 }), H('spur', -11.9, 2.35, -11.294, 0, { bild: 5, b: 1.8 }),
    ],
    kameras: [{ p: [-11.08, 2.7, -10.97], fov: 57, blick: [-10.5, 0.8, -8], folge: .5 }],
  },
  direktion: {
    name: 'Direktion', stufe: 0, x0: -6, x1: 3.3, z0: -21, z1: -14.3, y: EG, h: 3.4, boden: 'parkett', decke: 'holz', df: '#a88a70', mond: [.1, -.6, .8],
    wand: { unten: 'taefelung', uh: 1.1, oben: 'tapete', of: '#5a7058', kranz: 'holz' }, balken: { n: 3, b: .2, h: .2 },
    teile: [
      T('teppich', -1.4, -17.9, 0, { b: 4.4, d: 3.4, stoff: 'teppich_blau' }), T('schreibtisch', -1.4, -18.6, 180, { b: 2.0 }), T('sessel', -1.4, -19.9, 0, { ton: '#3a2218', s: 1.05 }), H('schreibmaschine', -1.8, .77, -18.6, 180), H('tischlampe', -.65, .77, -18.75, 0), H('papiere', -1.1, .77, -18.35, 0, { n: 7 }), H('telefon', -2.2, .77, -18.35, 150), T('stuhl', -2.0, -16.7, 170), T('stuhl', -.7, -16.8, 200), T('buecherregal', -5.78, -18.8, 90, { b: 1.8, h: 2.7 }), T('buecherregal', -5.78, -16.6, 90, { b: 1.8, h: 2.7 }), T('kamin', 3.25, -17.8, -90, { st: .8 }), H('gemaelde', 3.28, 2.4, -17.8, -90, { bild: 0, b: .95, rahmen: .1 }), T('aktenschrank', 2.95, -20.5, -90, { offen: 1 }), T('aktenschrank', 2.95, -20.0, -90), T('globus', 2.6, -14.9), T('sofa', 1.3, -14.8, 180, { b: 1.8, ton: '#3a2c22', stoff: 'leder' }), H('gemaelde', 1.3, 2.1, -14.32, 180, { bild: 4, b: 1.1 }), T('stehlampe', -5.4, -14.8), T('standuhr', -5.8, -20.6, 90, { std: 3, min: 40 }), H('kerzen', 3.1, 1.26, -17.2, 0, { n: 1 }), H('bueste', 3.06, 1.26, -18.35, -90, { g: .8 }), H('fleck', -2.3, .017, -19.5, 0, { bild: 0, g: .42 }), H('spur', -1.4, 1.7, -20.994, 0, { bild: 1, b: 1.5 }),
    ],
    kameras: [{ p: [2.85, 2.85, -14.8], fov: 60, blick: [-2.2, .8, -18.3], folge: .5 }],
  },
  treppenhaus: {
    name: 'Treppenhaus', kabs: 1, stufe: 0, x0: -2.7, x1: .9, z0: -14, z1: -6.6, y: KG, h: 15.6, dichte: 9, boden: 'bodenfliese', bf: '#d8d2c0', decke: 'putz', mond: [0, -.62, .78],
    wand: { oben: 'putz', of: '#9a9c84', unten: 'putz', uh: 1.3, uf: '#5a6a58', holz: 'holz' },
    teile: (() => {
      const o = [], x1 = .08, x2 = -1.88, b = 1.6, L = 4.1; let y = KG;
      for (const [h, i] of [[3.4, 0], [4.0, 1], [4.6, 2]]) {
        const m = h / 2, n = i === 2 ? 14 : i ? 12 : 10, s = { b, h: m, l: L, n, stoff: 'beton', ton: '#e0dccd', wange: 'eisen', unter: 'putz' };
        o.push(H('treppe', x1, y, -8.3, 0, s), H('podest', -.9, y + m, -13.2, 0, { b: 3.6, d: 1.6, stoff: 'bodenfliese', ton: '#d8d2c0', kante: 'putz' }), H('treppe', x2, y + m, -12.4, 180, s), H('podest', -.9, y + h, -7.45, 0, { b: 3.6, d: 1.7, stoff: 'bodenfliese', ton: '#d8d2c0', kante: 'putz' }));
        o.push(H('gelaender', -.76, y, -10.35, 90, { l: L, steig: m, stoff: 'eisen' }), H('gelaender', -1.04, y + m, -10.35, -90, { l: L, steig: m, stoff: 'eisen' })); y += h;
      }
      o.push(H('gelaender', -.1, DG, -8.28, 0, { l: 2.0, stoff: 'eisen' }));
      for (const yy of [KG, EG, OG, DG]) o.push(H('haengelampe', -.9, yy + (yy === DG ? 3.6 : 2.9), -7.4, 0, { l: .35, st: .8, ton: '#6a6f62' }));
      o.push(H('wandlampe', -.9, 3.9, -13.98, 0, { st: .7 }), H('wandlampe', -.9, 8.3, -13.98, 0, { st: .7 }), H('wandlampe', -.9, -.1, -13.98, 0, { st: .6, weg: 1 }), H('rohr', 0, 0, 0, 0, { p: [[.78, KG, -13.85], [.78, 12, -13.85]], g: .06 }), H('kiste', .4, KG, -13.4, 10), H('heizkoerper', .75, 0, -7.4, -90, { n: 6 }), H('plakat', .88, 5.75, -7.4, -90, { bild: 1 }), H('gemaelde', .88, 10.3, -7.4, -90, { bild: 5, b: .8, weg: 1 }));
      o.push(H('spur', -2.694, 2.6, -10.2, 90, { bild: 5, b: 2, h: 1.8 }), H('spur', .894, 6.5, -10.6, -90, { bild: 6, b: 1.6, h: 2.4 }), H('spur', -1.3, -.35, -13.994, 0, { bild: 4, b: 1.3, h: 1.7 }), H('spur', .894, -2.0, -9.6, -90, { bild: 3, b: 1 }), H('spur', -2.694, 8.4, -11.4, 90, { bild: 5, b: 1.8 }));
      return o.map(t => ({ ...t, y: (t.y || 0) - KG })); // oben in Welthoehen gerechnet, gespeichert ab Raumboden
    })(),
    kameras: [
      { p: [-2.3, -0.8, -9], zone: [-2.7, -8.4, .9, -6.6], y: [-3.8, -2.9], fov: 60, blick: [-1.2, -2.5, -7.4], folge: .6 },
      { p: [0.5, 0.3, -13.5], zone: [-.9, -12.5, .9, -8.2], y: [-3.35, -1.75], fov: 60, blick: [0.1, -2.4, -9], folge: .6 },
      { p: [-2.36, 1.37, -8.66], zone: [-2.7, -14, .9, -12.3], y: [-2.1, -1.2], fov: 51, blick: [-0.3, -0.9, -14], folge: .6 },
      { p: [-2.3, 1.9, -7], zone: [-2.7, -12.5, -.9, -8.2], y: [-1.65, -0.05], fov: 60, blick: [-1.9, -0.7, -12], folge: .6 },
      { p: [-2.3, 2.6, -9], zone: [-2.7, -8.4, .9, -6.6], y: [-0.4, 0.5], fov: 60, blick: [-1.2, 0.9, -7.4], folge: .6 },
      { p: [0.5, 4, -13.5], zone: [-.9, -12.5, .9, -8.2], y: [0.05, 1.95], fov: 60, blick: [0.1, 1, -9], folge: .6 },
      { p: [-1.95, 5.48, -7.96], zone: [-2.7, -14, .9, -12.3], y: [1.6, 2.5], fov: 50, blick: [0, 2.8, -13.7], folge: .6 },
      { p: [-2.3, 5.9, -7], zone: [-2.7, -12.5, -.9, -8.2], y: [2.05, 3.95], fov: 60, blick: [-1.9, 3, -12], folge: .6 },
      { p: [-2.3, 6.6, -9], zone: [-2.7, -8.4, .9, -6.6], y: [3.6, 4.5], fov: 60, blick: [-1.2, 4.9, -7.4], folge: .6 },
      { p: [0.5, 8.3, -13.5], zone: [-.9, -12.5, .9, -8.2], y: [4.05, 6.25], fov: 60, blick: [0.1, 5, -9], folge: .6 },
      { p: [-1.74, 9.65, -8.31], zone: [-2.7, -14, .9, -12.3], y: [5.9, 6.8], fov: 50, blick: [-0.2, 7.1, -13.9], folge: .6 },
      { p: [-2.3, 10.5, -7], zone: [-2.7, -12.5, -.9, -8.2], y: [6.35, 8.55], fov: 60, blick: [-1.9, 7.3, -12], folge: .6 },
      { p: [0.5, 11.2, -11.5], zone: [-2.7, -8.4, .9, -6.6], y: [8.2, 9.1], fov: 60, blick: [-1.2, 9.5, -7.4], folge: .6 },
      { p: [-2.3, -1.4, -7], zone: [-2.7, -14, .9, -8.4], y: [-3.5, -3.2], fov: 60, blick: [-1.2, -2.4, -11], folge: .6 },
    ],
  },
  // ============================================================ Obergeschoss
  station: {
    name: 'Stationsflur', stufe: 1, strom: 1, x0: -17, x1: -6.3, z0: 4.8, z1: 7.2, y: OG, h: 3.1, boden: 'dielen', decke: 'putz', df: '#a8a490', mond: [.86, -.42, .08],
    wand: { unten: 'putz', uh: 1.35, uf: '#5f7a6c', oben: 'putz', of: '#b8b49c', holz: 'holz_hell', sf: '#a8a894' },
    teile: [
      T('teppich', -11.6, 6, 90, { b: 1.0, d: 9.4, stoff: 'laeufer', ton: '#a8a8a0' }), H('leuchtstab', -9.2, 3.1, 6, 0, { st: .8 }), H('leuchtstab', -14.2, 3.1, 6, 0, { st: .7 }), T('liege', -12.4, 5.25, 90, { tuch: 1 }), T('rollstuhl', -15.45, 5.45, -82), T('infusion', -11.1, 5.15), H('plakat', -11.6, 1.75, 7.18, 180, { bild: 3 }), H('plakat', -6.9, 1.75, 4.82, 0, { bild: 0, weg: 1 }), T('bank', -11.8, 6.97, 180, { b: 1.3, weg: 1 }), H('uhr', -16.98, 2.7, 6.0, 90, { weg: 1 }), T('fleck', -15.2, 5.6, 0, { g: .4 }), H('rohr', 0, 0, 0, 0, { p: [[-6.4, 2.85, 4.95], [-16.9, 2.85, 4.95]], g: .05 }), T('heizkoerper', -7.4, 7.06, 180, { n: 7 }), T('truemmer', -14.9, 6.9, 0, { n: 9, g: .4 }), T('wagen', -16.66, 5.4, 90), H('fernseher', -16.62, .885, 5.4, 90), H('spur', -11.9, 1.5, 4.806, 0, { bild: 4, b: 1.2, h: 1.6 }), H('spur', -10.6, 2.4, 7.194, 180, { bild: 5, b: 1.4 }),
    ],
    kameras: [{ p: [-6.75, 2.65, 6.85], fov: 52, blick: [-12, .8, 5.9], folge: .45 }, { p: [-12, 2.65, 5.1], zone: [-9.4, 4.8, -6.3, 7.2], fov: 52, blick: [-7, .8, 6.2], folge: .45 }, { p: [-12.75, 2.3, 6.95], zone: [-17, 4.8, -13.3, 7.2], fov: 56, blick: [-15.9, .8, 5.8], folge: .4 }],
  },
  zimmer1: {
    name: 'Zimmer 1', stufe: 1, strom: 1, x0: -11.5, x1: -6.3, z0: 7.5, z1: 12, y: OG, h: 3.0, boden: 'dielen', decke: 'putz', mond: [-.2, -.6, -.78],
    wand: { oben: 'streif', of: '#a89a80', unten: 'streif', uh: .9, uf: '#7a8470', holz: 'holz_hell', sf: '#b0a890' },
    teile: [T('bett', -10.7, 10.8, 180, { zustand: 1 }), T('nachttisch', -9.8, 11.7, 180), H('tischlampe', -9.8, .62, 11.7, 0, { ton: '#b08a5a', st: .8 }), T('schrank', -6.65, 8.6, -90, { b: 1.0, h: 2.0 }), T('schaukelstuhl', -7.55, 10.8, 215), T('waschbecken', -11.2, 8.4, 90, { fuss: 0 }), H('spiegel', -11.48, 1.35, 8.4, 90), T('teppich', -9.0, 9.8, 0, { b: 1.8, d: 1.2, stoff: 'teppich_gold' }), T('koffer', -6.8, 11.3, -90), H('gemaelde', -11.48, 1.7, 10.0, 90, { bild: 5, b: .6 }), T('heizkoerper', -8.4, 11.86, 180, { n: 6 }), H('haengelampe', -8.9, 3.0, 9.7, 0, { l: .5, st: .7, ton: '#b8b098' }), H('spur', -10.6, 2.2, 7.506, 0, { bild: 5, b: 1.4 })],
    kameras: [{ p: [-11.16, 2.47, 11.55], fov: 53, blick: [-7.7, 0.8, 8.8], folge: .45 }],
  },
  zimmer2: {
    name: 'Zimmer 2', stufe: 1, strom: 1, x0: -17, x1: -11.8, z0: 7.5, z1: 12, y: OG, h: 3.0, boden: 'dielen', decke: 'putz', mond: [.25, -.6, -.76],
    wand: { oben: 'streif', of: '#8a9088', unten: 'streif', uh: .9, uf: '#5f6a66', holz: 'holz_hell', sf: '#a8a898' },
    teile: [T('bett', -16.2, 10.8, 180, { zustand: 3, gurte: 1 }), T('bett', -12.6, 10.8, 180, { zustand: 2 }), T('nachttisch', -15.3, 11.7, 180), T('infusion', -15.4, 10.2), T('schrank', -16.65, 8.5, 90, { b: 1.0, h: 2.0 }), T('stuhl', -14.2, 11.2, 190), T('fleck', -14.4, 9.6, 0, { g: .5 }), H('haengelampe', -14.4, 3.0, 9.7, 0, { l: .5, st: .7, ton: '#b8b098' }), H('plakat', -12.0, 1.7, 7.52, 0, { bild: 2, weg: 1 }), H('spur', -16.2, 1.65, 11.994, 180, { bild: 1, b: 1.3 }), H('spur', -11.806, 1.4, 9.4, -90, { bild: 3, b: 1 })],
    kameras: [{ p: [-12.2, 2.6, 7.9], fov: 64, blick: [-15, .6, 10.4], folge: .45 }],
  },
  zimmer3: {
    name: 'Zimmer 3', stufe: 1, strom: 1, x0: -11.5, x1: -6.3, z0: .3, z1: 4.5, y: OG, h: 3.0, boden: 'dielen', decke: 'putz', mond: [.2, -.6, .78],
    wand: { oben: 'tapete', of: '#9a7a82', unten: 'taefelung', uh: 1.1, uf: '#d0c8b8', holz: 'holz_hell', sf: '#b8b0a0' },
    teile: [T('bett', -10.7, 1.5, 0, { zustand: 1, dton: '#a87a7a' }), T('nachttisch', -9.8, .6, 0), H('spieluhr', -9.8, .62, .6, 10), H('stumpen', -9.95, .62, .72, 0, { n: 2, st: .9 }), T('schrank', -6.65, 1.4, -90, { b: 1.0, h: 2.0 }), T('schreibtisch', -7.6, 4.0, 0, { b: 1.3, s: .92 }), T('stuhl', -7.6, 3.3, 10), H('vase', -7.2, .72, 4.1, 0, { s: .7, ton: '#8a5a5a' }), H('papiere', -7.8, .708, 4.0, 0, { n: 5, g: .3 }), H('spiegel', -11.48, 1.3, 3.4, 90, { b: .6, h: .9 }), T('teppich', -8.8, 2.3, 0, { b: 2.0, d: 1.5, stoff: 'teppich_rot' }), H('gemaelde', -11.48, 1.7, 2.3, 90, { bild: 1, b: .5, weg: 1 }), H('haengelampe', -8.9, 3.0, 2.3, 0, { l: .5, st: .6, ton: '#c8a8a0' }), T('koffer', -11.1, 4.1, 90, { ton: '#6a3a3a' }), H('spur', -10.6, 1.75, .306, 0, { bild: 7, b: 1.1 })],
    kameras: [{ p: [-6.7, 2.6, 4.1], fov: 64, blick: [-9.6, .6, 1.8], folge: .45 }, { p: [-11.3, 1.87, 3.85], zone: [-8.85, 2.95, -6.35, 4.65], fov: 51, blick: [-7.6, 1, 3.9], folge: .5 }],
  },
  schwestern: {
    name: 'Schwesternzimmer', stufe: 1, strom: 1, x0: -17, x1: -11.8, z0: .3, z1: 4.5, y: OG, h: 3.0, boden: 'bodenfliese', decke: 'putz', mond: [-.2, -.6, .78],
    wand: { oben: 'putz', of: '#c0b89c', unten: 'putz', uh: 1.35, uf: '#8a9a8a', holz: 'holz_hell', sf: '#b0b0a0' },
    teile: [T('schreibtisch', -14.4, .85, 180, { b: 1.5 }), T('stuhl', -14.4, 1.75, 190), H('tischlampe', -13.95, .77, .75), H('telefon', -14.9, .77, .8, 180), H('papiere', -14.4, .77, .9), T('spind', -16.65, 2.8, 90, { b: 1.4, h: 2.0, stoff: 'lack', ton: '#c8ccb8' }), T('regal', -12.05, 3.2, -90, { b: 1.5, ware: 'flaschen', stoff: 'lack' }), T('liege', -15.6, 4.05, 90, { gurte: 0 }), T('waschbecken', -12.05, 1.5, -90), H('spiegel', -11.82, 1.35, 1.5, -90), T('aktenschrank', -16.7, 1.0, 90), H('leuchtstab', -14.4, 3.0, 2.5, 0, { st: .8 }), H('plakat', -14.4, 1.75, 4.48, 180, { bild: 0, weg: 1 }), H('uhr', -12.6, 2.5, .32, 0), T('karton', -12.1, 4.15, -70, { g: .9 }), H('spur', -16.2, 2.35, .306, 0, { bild: 5, b: 1.2 })],
    kameras: [{ p: [-12.2, 2.6, 4.1], fov: 64, blick: [-15, .7, 1.9], folge: .45 }],
  },
  oberflur: {
    name: 'Oberer Nordflur', stufe: 1, strom: 1, x0: -6, x1: -3, z0: -14, z1: -.3, y: OG, h: 3.0, boden: 'dielen', bdreh: 1, decke: 'putz', df: '#a8a490', mond: [-.9, -.42, 0],
    wand: { unten: 'putz', uh: 1.35, uf: '#6a7a70', oben: 'putz', of: '#b8b098', holz: 'holz_hell', sf: '#a8a894' },
    teile: [H('leuchtstab', -4.5, 3.0, -3.8, 90, { st: .8 }), H('leuchtstab', -4.5, 3.0, -11, 90, { st: .7 }), T('liege', -5.6, -11.3, 0, { tuch: 1 }), T('liege', -3.4, -3.4, 0), T('infusion', -5.7, -9.6), T('rollstuhl', -3.6, -12.9, -20), T('truemmer', -4.6, -8.9, 0, { n: 16, g: .8 }), T('fleck', -4.4, -11.0, 0, { g: .6 }), H('plakat', -5.98, 1.75, -4.2, 90, { bild: 3 }), T('bank', -5.75, -2.4, 90, { b: 1.5 }), H('rohr', 0, 0, 0, 0, { p: [[-5.85, 2.8, -.5], [-5.85, 2.8, -13.9]], g: .05 }), T('heizkoerper', -3.12, -9.6, -90, { n: 7 }), T('wagen', -5.68, -5.9, 90), H('fleck', -4.5, 0, -12.6, 176, { bild: 2, g: .5, l: 2.6 }), H('spur', -3.006, 1.55, -11.4, -90, { bild: 4, b: 1.3, h: 1.6 }), H('spur', -5.994, 1.3, -12.4, 90, { bild: 3, b: 1 })],
    kameras: [{ p: [-3.76, 2.81, -0.96], zone: [-6, -14, -3, -6.9], fov: 50, blick: [-4.9, 0.8, -11], folge: .5 }, { p: [-5.11, 2.65, -12.84], zone: [-6, -6.9, -3, -.3], fov: 50, blick: [-4.6, 0.8, -2.9], folge: .5 }],
  },
  waschraum: {
    name: 'Waschraum', stufe: 1, strom: 1, x0: -13.3, x1: -6.3, z0: -11.3, z1: -4.3, y: OG, h: 3.0, boden: 'bodenfliese', decke: 'putz', df: '#9aa096', spiegel: 1, mond: [.72, -.6, .3],
    wand: { unten: 'wandfliese', uh: 2.0, uf: '#c0c8c8', oben: 'putz', of: '#98a098', sockel: 0, holz: 'holz_hell', sf: '#8a9a98' },
    teile: [...reihe(4, i => [T('waschbecken', -12.4 + i * 1.1, -11.05), H('spiegel', -12.4 + i * 1.1, 1.35, -11.28)]), ...reihe(3, i => H('dusche', -13.28, 0, -9.6 + i * 1.3, 90)), T('toilette', -7.2, -10.85), T('paravent', -8.0, -10.4, 90, { s: .9 }), T('bank', -9.8, -7.4, 0, { b: 2.2 }), T('regal', -9.6, -4.55, 180, { b: 1.5, ware: 'waesche', stoff: 'lack' }), H('leuchtstab', -9.8, 3.0, -8.2, 0, { st: .9, farbe: '#c8e0e0' }), T('fleck', -11.6, -7.6, 0, { g: .9, bild: 5 }), H('rohr', 0, 0, 0, 0, { p: [[-13.15, 2.6, -4.6], [-13.15, 2.6, -11.1], [-6.5, 2.6, -11.1]], g: .045 }), T('wanne', -7.0, -5.6, 90, { weg: 1 }), H('spur', -6.306, 1.4, -7.4, -90, { bild: 3, b: 1 }), H('spur', -11.2, 2.4, -4.306, 180, { bild: 5, b: 1.8 }), H('spur', -8.55, 1.5, -11.294, 0, { bild: 4, b: .5, h: 1.2, weg: 1 })],
    kameras: [{ p: [-6.75, 2.6, -4.75], fov: 62, blick: [-10.4, .7, -8.4], folge: .5 }],
  },
  archiv: {
    name: 'Aktenkammer', stufe: 1, strom: 1, x0: -6, x1: 3.3, z0: -21, z1: -14.3, y: OG, h: 2.9, boden: 'dielen', decke: 'putz', df: '#8a8474', mond: [0, -.6, .8],
    wand: { oben: 'putz', of: '#9a9078', holz: 'holz' },
    teile: [...reihe(3, i => reihe(4, j => T('aktenschrank', -4.4 + j * .5, -19.6 + i * 1.9, i % 2 ? 180 : 0, { h: 1.52, offen: (i + j) % 5 === 0, ton: ['#a8a898', '#8f9484', '#9a8f7a'][(i + j) % 3], saat: i * 9 + j }))), ...reihe(4, i => T('regal', -.6 + i * 1.02, -20.75, 0, { b: 1.0, h: 2.3, ware: 'waesche', saat: i })), T('schreibtisch', 1.6, -17.2, -90, { b: 1.5 }), T('stuhl', 2.5, -17.2, -100), H('tischlampe', 1.55, .77, -16.7), H('papiere', 1.6, .77, -17.3, 0, { n: 9, g: .5 }), H('papiere', -.6, .0, -16.6, 0, { n: 14, g: 2.2 }), H('papiere', -3.5, .0, -18.7, 0, { n: 12, g: 1.8 }), H('haengelampe', -1.2, 2.9, -17.6, 0, { l: .5, st: 1 }), H('buchstapel', .8, 0, -15, 0, { n: 7 }), H('buchstapel', 1.2, 0, -14.8, 40, { n: 5 }), T('karton', -5.5, -15.0, 12), T('karton', -5.05, -14.75, 95), H('karton', -5.45, .33, -15.0, -20, { g: .9 }), H('spur', -5.994, 1.9, -17.2, 90, { bild: 5, b: 1.6 })],
    kameras: [{ p: [2.85, 2.5, -14.75], fov: 60, blick: [-1.8, .7, -18.2], folge: .5 }, { p: [2.2, 2.71, -19.15], zone: [-6, -22, -1.8, -17.6], fov: 50, blick: [-4.7, 0.8, -19.7], folge: .5 }, { p: [2.92, 2.62, -15.53], zone: [-6, -17.6, -1.8, -14.3], fov: 50, blick: [-4.4, 0.8, -15.2], folge: .5 }],
  },
  isolier: {
    name: 'Isolierstation', stufe: 1, strom: 1, x0: 6.3, x1: 16.3, z0: 5.8, z1: 8.2, y: OG, h: 3.0, boden: 'bodenfliese', bf: '#a8b0a8', decke: 'beton', mond: [-.86, -.42, .1],
    wand: { unten: 'wandfliese', uh: 1.6, uf: '#9ab0a4', oben: 'putz', of: '#a0a08c', sockel: 0, holz: 'eisen' },
    teile: [H('leuchtstab', 8.6, 3.0, 7, 0, { st: .8, farbe: '#c8e8c8' }), H('leuchtstab', 13.4, 3.0, 7, 0, { st: .6, farbe: '#c8e8c8' }), T('liege', 14.8, 6.25, 90, { tuch: 0 }), T('rollstuhl', 15.5, 7.6, -110), H('fleck', 12.0, 0, 7.3, 84, { bild: 2, g: .55, l: 3 }), T('fleck', 11.0, 6.8, 0, { g: .3 }), H('rohr', 0, 0, 0, 0, { p: [[6.4, 2.75, 8.05], [16.2, 2.75, 8.05]], g: .06 }), H('plakat', 9.9, 1.8, 5.82, 0, { bild: 3 }), T('infusion', 13.3, 6.1), H('spur', 10.15, 1.4, 8.194, 180, { bild: 3, b: 1 }), H('spur', 14.2, 1.7, 8.194, 180, { bild: 1, b: 1.3 }), H('spur', 7.4, 1.4, 5.806, 0, { bild: 6, b: 1.2, h: 2 })],
    kameras: [{ p: [15.9, 2.6, 7.85], fov: 52, blick: [10.8, .8, 6.9], folge: .45 }],
  },
  zelle1: {
    name: 'Zelle 1', stufe: 1, strom: 1, x0: 6.3, x1: 10, z0: 8.5, z1: 12, y: OG, h: 2.8, boden: 'beton', decke: 'beton', mond: [.1, -.6, -.8],
    wand: { oben: 'polster', of: '#c8bfa8', sockel: 0, holz: 'eisen' },
    teile: [T('bett', 9.4, 10.8, 180, { zustand: 2, ton: '#8a8a80' }), H('kette', 7.0, 1.6, 11.95, 0, { l: .7 }), H('kette', 7.5, 1.6, 11.95, 0, { l: .5 }), T('fleck', 7.6, 10.6, 0, { g: .8 }), H('haengelampe', 8.1, 2.8, 10.2, 0, { l: .2, st: .6 }), H('spur', 6.306, 1.45, 10.5, 90, { bild: 3, b: 1.1 }), H('spur', 9.994, 1.5, 9.4, -90, { bild: 7, b: 1.2 })],
    kameras: [{ p: [6.65, 2.45, 8.85], fov: 68, blick: [8.6, .5, 10.8], folge: .4 }],
  },
  zelle2: {
    name: 'Zelle 2', stufe: 1, strom: 1, x0: 10.3, x1: 14, z0: 8.5, z1: 12, y: OG, h: 2.8, boden: 'beton', decke: 'beton', mond: [-.1, -.6, -.8],
    wand: { oben: 'polster', of: '#b8aa98', sockel: 0, holz: 'eisen' },
    teile: [T('rollstuhl', 12.2, 11.2, 180), H('papiere', 12, 0, 10.2, 0, { n: 16, g: 2 }), T('fleck', 11.4, 11.0, 0, { g: .5 }), H('haengelampe', 12.1, 2.8, 10.2, 0, { l: .2, st: .5 }), T('kiste', 13.5, 9.1, 10, { weg: 1 }), H('spur', 13.994, 1.4, 10.6, -90, { bild: 7, b: 1.6 }), H('spur', 11.2, 1.3, 8.506, 0, { bild: 3, b: 1.0, weg: 1 })],
    kameras: [{ p: [13.65, 2.45, 8.85], fov: 68, blick: [11.7, .5, 10.8], folge: .4 }],
  },
  behandlung: {
    name: 'Behandlungszimmer', stufe: 1, strom: 1, x0: 6.3, x1: 13, z0: 0, z1: 5.5, y: OG, h: 3.0, boden: 'bodenfliese', bf: '#b0c0b8', decke: 'putz', spiegel: 1, mond: [-.8, -.5, .2],
    wand: { unten: 'wandfliese', uh: 1.9, uf: '#b0c4bc', oben: 'putz', of: '#9aa090', sockel: 0, holz: 'eisen' },
    teile: [T('liege', 9.6, 2.6, 0, { ton: '#4a3a2c' }), H('oplampe', 9.3, 3.0, 2.2, 0, { l: .55, st: .8 }), T('apparat', 11.6, .5, 0), T('regal', 12.72, 3.8, -90, { b: 1.6, ware: 'flaschen', stoff: 'lack' }), T('spind', 6.65, 3.4, 90, { b: 1.2, h: 2.0, stoff: 'lack', ton: '#c0c8b8' }), T('waschbecken', 6.55, 1.2, 90), T('infusion', 10.4, 1.8), T('tisch', 8.0, .5, 0, { b: 1.2, d: .5, stoff: 'lack', ton: '#c8ccc0' }), H('flasche', 7.8, .76, .5), H('flasche', 8.0, .76, .45, 0, { klein: 1 }), H('tiegel', 8.3, .76, .5), T('fleck', 9.9, 3.6, 0, { g: .6 }), T('hocker', 8.6, 3.3), T('rollstuhl', 12.2, 2.0, -60, { weg: 1 }), H('mikroskop', 8.45, .76, .48), H('spur', 12.994, 1.35, 2.3, -90, { bild: 1, b: 1.4 }), H('fleck', 8.4, 0, 4.4, 40, { bild: 1, g: .4 })],
    kameras: [{ p: [6.7, 2.6, 5.1], fov: 64, blick: [9.9, .8, 1.9], folge: .45 }],
  },
  // ============================================================ Badehaus
  vorraum: {
    name: 'Umkleide', stufe: 2, strom: 1, x0: -6, x1: 3.3, z0: -6.3, z1: -.6, y: DG, h: 3.2, boden: 'mosaik', bf: '#c8d0c8', decke: 'putz', spiegel: 1, mond: [.8, -.55, .1],
    wand: { unten: 'wandfliese', uh: 1.9, uf: '#90b0ae', oben: 'putz', of: '#b0b4a4', sockel: 0, holz: 'holz_hell', sf: '#8aa09c' },
    teile: [...reihe(5, i => T('spind', -5.68, -5.5 + i * .92, 90, { b: .88, h: 1.95, stoff: 'lack', ton: i % 2 ? '#a8b8b0' : '#98aaa4' })), T('bank', -3.6, -3.4, 90, { b: 2.4 }), T('waschbecken', 2.98, -4.6, -90), H('spiegel', 3.28, 1.35, -4.6, -90), T('waschbecken', 2.98, -3.5, -90), H('spiegel', 3.28, 1.35, -3.5, -90), H('leuchtstab', -1.4, 3.2, -3.4, 90, { st: .9 }), H('plakat', -2.2, 1.8, -6.28, 0, { bild: 1 }), T('kuebel', 2.8, -1.1, 0, { weg: 1 }), T('farn', 2.8, -1.1, 0, { kuebel: 1 }), H('rohr', 0, 0, 0, 0, { p: [[1.3, 0, -.72], [1.3, 2.9, -.72], [3.1, 2.9, -.72]], g: .06, stoff: 'messing' }), H('rohr', 0, 0, 0, 0, { p: [[1.7, 0, -.72], [1.7, 2.6, -.72], [3.1, 2.6, -.72]], g: .045 }), H('manometer', 1.7, 1.75, -.78, 180), H('ventil', 1.3, 1.1, -.76, 180, { ohneRad: 1 }), T('eimer', 2.85, -5.7, 40), H('spur', -1.2, 2.4, -.606, 180, { bild: 5, b: 1.5, weg: 1 }), H('spur', .9, 1.4, -6.294, 0, { bild: 6, b: 1.3, h: 2 })],
    kameras: [{ p: [2.85, 2.75, -5.9], fov: 62, blick: [-1.8, .7, -2.9], folge: .5 }],
  },
  schwimm: {
    name: 'Schwimmhalle', stufe: 2, strom: 1, x0: -9, x1: 9, z0: -.3, z1: 14.3, y: DG, h: 4.0, dichte: 9, ohneDecke: 1, boden: 'bodenfliese', bf: '#c0ccc4', spiegel: 1, mond: [.32, -.8, -.5], loecher: [[-4.5, 4.4, 9, 6.4]],
    wand: { unten: 'mosaik', uh: 1.3, uf: '#b8d0c8', oben: 'putz', of: '#a8b8ae', sockel: 0, fries: .5, ff: '#90a8a0', holz: 'eisen' },
    teile: [
      T('becken', 0, 7.6, 0, { b: 9, d: 6.4, tief: 1.3 }), H('glasdach', 0, 4.0, 7, 0, { b: 18, d: 14.6, h: 2.0, n: 7, hell: .75 }),
      ...[3.0, 7.6, 12.2].flatMap(z => [T('saeule', -6.6, z, 0, { h: 4.0, g: .15, stoff: 'marmor', ton: '#c8d0c4' }), T('saeule', 6.6, z, 0, { h: 4.0, g: .15, stoff: 'marmor', ton: '#c8d0c4' })]),
      T('palme', -8.2, 1.0, 0, { h: 2.4 }), T('palme', 8.2, 13.2, 0, { h: 2.6 }), T('palme', -8.2, 13.4, 0, { h: 2.2 }), T('palme', -4.0, .5, 0, { h: 1.9 }), T('farn', 8.3, .5, 0, { kuebel: 1, g: .7 }), T('bank', -8.6, 7.6, 90, { b: 2.4, stoff: 'marmor' }), T('bank', 8.6, 8.6, -90, { b: 2.4, stoff: 'marmor' }), T('liege', -7.9, 10.6, 20, { gurte: 0, ton: '#5a6a66', weg: 1 }), T('kerzen', 0, 0, 0, { weg: 1 }),
      ...[-6.6, 6.6].flatMap(x => [5.3, 9.9].map(z => H('haengelampe', x, 4.0, z, 0, { l: .9, st: 1.6, farbe: '#ffe0b0', ton: '#7a9088' }))), T('truemmer', 5.6, 2.4, 0, { n: 14, g: .8, stoff: 'emaille' }), T('infusion', -7.6, 4.6, 0, { weg: 1 }), T('rollstuhl', 3.4, 2.0, 160), H('spur', 5.4, 2.4, -.294, 0, { bild: 6, b: 2, h: 2.6 }), H('spur', -6.6, 2.5, -.294, 0, { bild: 5, b: 2.2 }),
    ],
    kameras: [{ p: [8.3, 3.7, .4], zone: [-9, -.3, 9, 14.3], fov: 62, blick: [-1.5, .2, 7.6], folge: .5 }, { p: [-5.05, 2.31, 9.92], zone: [1.5, -.3, 9, 14.3], fov: 51, blick: [4.9, 0.8, 6.8], folge: .5 }],
  },
  gewaechs: {
    name: 'Gewächshaus', stufe: 2, strom: 0, x0: 9.3, x1: 16.5, z0: -.3, z1: 14.3, y: DG, h: 3.0, dichte: 9, ohneDecke: 1, boden: 'stein', bf: '#b0b8a0', mond: [-.3, -.8, -.4],
    wand: { oben: 'ziegel', of: '#a89c90', sockel: 0, holz: 'eisen' },
    teile: [H('glasdach', 12.9, 3.0, 7, 0, { b: 7.2, d: 14.6, h: 1.7, n: 8, hell: 1 }), T('beet', 9.95, 9.6, 90, { b: 6.6, d: 1.0 }), T('beet', 15.85, 10.2, 90, { b: 7.0, d: 1.0 }), T('beet', 15.85, 3.0, 90, { b: 5.2, d: 1.0 }), T('beet', 12.9, 13.7, 0, { b: 3.6, d: .9 }), T('brunnen', 12.9, 7.0), T('gartenbank', 12.9, 11.2, 180), T('palme', 11.4, 10.6, 0, { h: 2.9, g: 1.5 }), T('palme', 14.4, 4.4, 0, { h: 2.6, g: 1.4 }), T('palme', 10.0, .5, 0, { h: 2.3 }), T('grossblatt', 11.2, 4.7, 0, { kuebel: 1, h: 1.2 }), T('farn', 14.5, 9.2, 0, { kuebel: 1, g: .75 }), T('farn', 14.5, 12.4, 0, { kuebel: 1, g: .7 }), T('tisch', 12.8, .45, 0, { b: 2.2, d: .7, stoff: 'holz_hell', ton: '#8a7a5a' }), H('kuebel', 12.1, .76, .4, 0, { s: .4 }), H('farn', 12.1, .93, .4, 0, { s: .45 }), H('kuebel', 13.4, .76, .45, 0, { s: .35 }), H('ranke', 9.32, 2.9, 2.0, 90, { l: 1.8, n: 4 }), H('ranke', 16.48, 2.9, 7.0, -90, { l: 2.0, n: 5 }), H('ranke', 12, 2.95, -.28, 0, { l: 1.2, n: 4 }), H('stumpen', 12.35, .93, 11.15, 0, { n: 4, y: .43, st: 1.5 }), H('stumpen', 13.3, .52, 7.75, 0, { n: 3, st: 1.4 }), H('ranke', 9.32, 2.9, 6.4, 90, { l: 1.4, n: 4 })],
    kameras: [{ p: [15.69, 2.32, 13.7], zone: [9.3, -.3, 16.5, 14.3], fov: 50, blick: [12.9, 0.8, 4.5], folge: .5 }, { p: [10.7, 2.62, 3.05], zone: [9.3, 8.2, 16.5, 14.3], fov: 51, blick: [12.4, 0.8, 11.9], folge: .5 }],
  },
  // ============================================================ Keller
  kellergang: {
    name: 'Kellergang', stufe: -1, x0: -12, x1: -3, z0: -9.2, z1: -6.6, y: KG, h: 2.7, boden: 'beton', decke: 'beton', wand: { oben: 'ziegel', of: '#9a8f86', sockel: 0, holz: 'eisen' },
    teile: [H('haengelampe', -5.0, 2.7, -7.9, 0, { l: .25, st: .8, farbe: '#ffc080' }), H('haengelampe', -10.2, 2.7, -7.9, 0, { l: .25, st: .5, farbe: '#ffb070' }), H('rohr', 0, 0, 0, 0, { p: [[-3.1, 2.4, -6.8], [-11.9, 2.4, -6.8]], g: .09 }), H('rohr', 0, 0, 0, 0, { p: [[-3.1, 2.15, -6.76], [-11.9, 2.15, -6.76]], g: .045, stoff: 'messing' }), H('rohr', 0, 0, 0, 0, { p: [[-9.8, 2.4, -6.8], [-9.8, 2.4, -9.1]], g: .06 }), T('kiste', -3.5, -8.7, 10), T('fass', -11.5, -6.95), T('fass', -10.9, -6.95), T('liege', -5.2, -8.8, 90, { tuch: 1 }), T('fleck', -8.9, -7.9, 0, { g: .7 }), T('truemmer', -6.3, -7.0, 0, { n: 12 }), H('plakat', -4.4, 1.6, -9.18, 0, { bild: 3 }), H('spur', -10.9, 1.4, -9.194, 0, { bild: 3, b: 1.1 }), H('spur', -4.9, 1.4, -6.606, 180, { bild: 6, b: 1.2, h: 2 }), H('fleck', -7.0, 0, -8.3, 80, { bild: 2, g: .5, l: 2.6 })],
    kameras: [{ p: [-11.72, 2.3, -7.5], fov: 54, blick: [-8.4, 0.8, -8.9], folge: .45 }],
  },
  heizung: {
    name: 'Heizungsraum', stufe: -1, x0: -12, x1: -3, z0: -6.3, z1: .5, y: KG, h: 3.2, boden: 'beton', decke: 'beton', wand: { oben: 'ziegel', of: '#8a7f78', sockel: 0, holz: 'eisen' },
    teile: [T('kessel', -8.6, -1.4, 180, { st: 1 }), H('rohr', 0, 0, 0, 0, { p: [[-11.85, 2.9, -6.1], [-11.85, 2.9, .2], [-3.2, 2.9, .2]], g: .1 }), H('rohr', 0, 0, 0, 0, { p: [[-3.15, 0, -5.2], [-3.15, 2.6, -5.2], [-3.15, 2.6, -1]], g: .05 }), H('rohr', 0, 0, 0, 0, { p: [[-3.15, 0, -4.4], [-3.15, 2.3, -4.4], [-3.15, 2.3, -1]], g: .05, stoff: 'messing' }), H('rohr', 0, 0, 0, 0, { p: [[-3.15, 0, -3.6], [-3.15, 2.0, -3.6], [-3.15, 2.0, -1]], g: .05 }), H('ventil', -3.2, 1.15, -5.2, -90, { ton: '#a83226' }), H('ventil', -3.2, 1.15, -4.4, -90, { ton: '#2f5f9a' }), H('ventil', -3.2, 1.15, -3.6, -90, { ton: '#b8902a' }), H('manometer', -3.2, 1.75, -5.2, -90, { wert: 2.4 }), H('manometer', -3.2, 1.75, -4.4, -90, { wert: .8 }), H('manometer', -3.2, 1.75, -3.6, -90, { wert: 1.4 }), T('kohlehaufen', -4.4, -.6, 0, { g: 1.0, h: .65 }), T('tisch', -11.5, -4.9, 90, { b: 1.2, d: .6, stoff: 'holz_hell', ton: '#7a6a50' }), T('stuhl', -10.8, -4.9, -80), H('haengelampe', -6.4, 3.2, -4.6, 0, { l: .4, st: .7 }), T('kiste', -11.5, -2.0, 90), T('tonne', -11.6, -.2, 0, { ton: '#a08070' }), T('fleck', -7.6, -4.2, 0, { g: .6, bild: 1 }), H('buchstapel', -11.5, .76, -5.2, 0, { n: 3 }), T('eimer', -10.75, -1.0, 0), H('spur', -11.994, 1.5, -3.6, 90, { bild: 6, b: 1.8, h: 2.4 }), H('spur', -5.2, 1.6, -6.294, 0, { bild: 4, b: 1.2, h: 1.6 })],
    kameras: [{ p: [-3.29, 2.1, -6.01], zone: [-12, -6.3, -3, .5], fov: 52, blick: [-9, 0.8, -2.6], folge: .45 }, { p: [-11.5, 2.8, -5.85], zone: [-5.2, -6.3, -3, .5], fov: 56, blick: [-4.2, .9, -3], folge: .5 }, { p: [-9.74, 2.95, -4.79], zone: [-12.05, -3.25, -10.35, -0.75], fov: 55, blick: [-11.3, 0.9, -2], folge: .5 }],
  },
  schlaf: {
    name: 'Dauerschlafsaal', stufe: -1, x0: -12, x1: -3, z0: -22, z1: -9.5, y: KG, h: 3.0, boden: 'bodenfliese', bf: '#98a498', decke: 'beton', wand: { unten: 'wandfliese', uh: 1.7, uf: '#8aa496', oben: 'putz', of: '#8a8c7c', sockel: 0, holz: 'eisen' },
    teile: [...reihe(5, i => [T('bett', -10.9, -20.6 + i * 2.05, 90, { zustand: [3, 3, 1, 3, 3][i], gurte: 1, saat: i }), T('bett', -4.1, -20.6 + i * 2.05, -90, { zustand: [3, 2, 3, 3, 1][i], gurte: i !== 1, saat: 20 + i }), T('infusion', -11.4, -19.6 + i * 2.05, 0, { saat: i }), ...(i === 1 ? [] : [T('infusion', -3.6, -19.6 + i * 2.05, 0, { saat: 9 + i })])]), H('haengelampe', -7.5, 3.0, -12.4, 0, { l: .5, st: .9, farbe: '#bfe0c8' }), H('haengelampe', -7.5, 3.0, -16.2, 0, { l: .5, st: .55, farbe: '#bfe0c8' }), H('haengelampe', -7.5, 3.0, -20, 0, { l: .5, st: .8, farbe: '#bfe0c8' }), T('pfeiler', -7.5, -14.3, 0, { h: 3, b: .36 }), T('pfeiler', -7.5, -18.2, 0, { h: 3, b: .36 }), H('rohr', 0, 0, 0, 0, { p: [[-11.7, 2.75, -9.7], [-11.7, 2.75, -21.9], [-3.3, 2.75, -21.9]], g: .07 }), H('plakat', -5.0, 1.8, -9.52, 180, { bild: 3 }), T('tisch', -7.6, -21.5, 0, { b: 1.4, d: .6, stoff: 'lack', ton: '#b8bcb0' }), H('kerzen', -8.0, .76, -21.5, 0, { n: 3 }), H('papiere', -7.4, .76, -21.5, 0, { n: 6 }), H('fleck', -8.7, 0, -16.6, 4, { bild: 2, g: .55, l: 3.6 }), H('fleck', -6.4, 0, -12.6, -30, { bild: 0, g: .5 }), T('wagen', -9.3, -21.6, 0), H('spur', -3.006, 1.7, -14.45, -90, { bild: 7, b: 1.3 }), H('spur', -11.994, 1.6, -12.3, 90, { bild: 4, b: 1.4, h: 1.8 }), H('spur', -11.994, 1.4, -16.6, 90, { bild: 3, b: 1.1 }), H('spur', -8.9, 1.4, -21.994, 0, { bild: 1, b: 1.6 })],
    kameras: [{ p: [-3.5, 2.6, -9.9], zone: [-12, -16.4, -3, -9.5], fov: 60, blick: [-8, .6, -14.5], folge: .45 }, { p: [-11.5, 2.6, -21.5], zone: [-12, -22, -3, -16.4], fov: 60, blick: [-7, .6, -17], folge: .45 }],
  },
  op: {
    name: 'Operationssaal', stufe: -1, x0: -2.7, x1: 4, z0: -22, z1: -15, y: KG, h: 3.1, boden: 'bodenfliese', bf: '#a0b0a8', decke: 'putz', df: '#8a9088', spiegel: 1, wand: { unten: 'wandfliese', uh: 3.1, uf: '#a4bcb0', oben: 'wandfliese', of: '#a4bcb0', sockel: 0, leiste: 0, holz: 'eisen' },
    teile: [T('liege', .7, -18.5, 0, { ton: '#5a4a3a' }), H('oplampe', .4, 3.1, -18.9, 0, { l: .5, st: 1.2 }), T('apparat', 3.2, -20.8, -45), T('spind', -2.35, -20.8, 90, { b: 1.4, h: 2.1, stoff: 'lack', ton: '#a8b4a8' }), T('tisch', 2.0, -18.0, 90, { b: 1.1, d: .5, stoff: 'lack', ton: '#c0c8c0' }), H('tiegel', 2.0, .76, -18.3), H('flasche', 2.05, .76, -17.8, 0, { klein: 1 }), T('fleck', .7, -17.2, 0, { g: .9 }), T('fleck', 1.4, -19.6, 0, { g: .5, bild: 1 }), T('spuele', .8, -21.65, 0), H('spiegel', .8, 1.5, -21.98, 0, { b: 1.0, h: .7 }), T('infusion', -.1, -19.4), T('regal', 3.72, -16.6, -90, { b: 1.8, ware: 'flaschen', stoff: 'lack' }), T('hocker', -.2, -17.7, 0, { polster: 0 }), T('tonne', -2.3, -15.5), H('spur', 3.994, 1.6, -19.0, -90, { bild: 1, b: 2 }), H('spur', -1.1, 1.9, -21.994, 0, { bild: 4, b: 1.2, h: 1.7 }), H('fleck', -1.2, 0, -17.2, 95, { bild: 2, g: .5, l: 2.6 })],
    kameras: [{ p: [-2.3, 2.7, -15.4], fov: 64, blick: [1.2, .8, -19], folge: .45 }],
  },
  abstieg: {
    name: 'Abstieg', stufe: -2, x0: -24, x1: -12.3, z0: -9, z1: -6.8, y: TK, h: 6.6, boden: 'stein', decke: 'fels', wand: { oben: 'ziegel', of: '#7a716a', sockel: 0, holz: 'eisen' }, dichte: 9,
    teile: [H('podest', -12.9, 4, -7.9, 0, { b: 1.2, d: 2.2, stoff: 'stein', kante: 'ziegel', massiv: 1, dick: 4 }), H('treppe', -13.5, 0, -7.9, 0, { weg: 1 }), T('treppe', -20.5, -7.9, -90, { b: 2.1, h: 4, l: 7, n: 24, stoff: 'stein', ton: '#a8a49a', voll: 1, wange: 'stein' }), H('rohr', 0, 0, 0, 0, { p: [[-12.5, 6.2, -6.95], [-20.6, 2.4, -6.95], [-23.9, 2.4, -6.95]], g: .1, stoff: 'messing' }), H('stumpen', -21.6, 0, -8.7, 0, { n: 5, st: 3 }), H('stumpen', -13.0, 4, -8.8, 0, { n: 4, st: 2.4 }), H('wandlampe', -17.2, 3.9, -8.98, 0, { st: 1.3 }), H('wandlampe', -23.2, 1.9, -8.98, 0, { st: .9 }), H('stumpen', -17.0, 2.0, -8.85, 0, { n: 3, st: .8, weg: 1 }), H('stalaktit', -22, 6.6, -7.9, 0, { l: 1.4 })],
    kameras: [{ p: [-23.5, 3.6, -7.1], fov: 56, blick: [-15.5, 2.4, -8], folge: .55 }, { p: [-17, 3.6, -7.2], zone: [-24.5, -10, -20, -6], fov: 56, blick: [-22, .8, -8], folge: .55 }],
  },
  quelle: {
    name: 'Quellkammer', stufe: -2, x0: -40, x1: -24.3, z0: -16, z1: .2, y: TK, h: 5.6, dichte: 9, boden: 'fels', bf: '#b0b8b8', decke: 'fels', df: '#8a9098', wand: { oben: 'fels', of: '#a0a8b0', sockel: 0, holz: 'eisen' }, spiegel: 1,
    teile: [T('quelle', -33.4, -7.9, 0, { g: 2.7, st: 1.3 }), ...[[-27, -13.4], [-29.4, -1.5], [-38.2, -13.2], [-38, -2.6]].map(([x, z], i) => T('saeule', x, z, 0, { h: 5.6, g: .3, stoff: 'stein', saat: i })), ...[[-29, -15, .9], [-31, -.6, .8], [-39.2, -8, 1.0], [-36.5, -15.2, .7], [-25.2, -14.8, .7], [-39.3, -5.0, .7], [-25.1, -.6, .8], [-35.4, -.5, .9]].map(([x, z, g], i) => T('stein', x, z, i * 40, { g, saat: i, h: 1 + (i % 3) * .5 })), ...[[-30, -5], [-36, -10], [-28, -10], [-37, -4], [-33, -12.5], [-32, -3]].map(([x, z], i) => T('stalaktit', x, z, 0, { y: 5.6, l: 1 + (i % 3) * .5, n: 6, saat: i })), T('liege', -29.0, -10.3, 60, { gurte: 1 }), T('infusion', -28.6, -11.4), H('rohr', 0, 0, 0, 0, { p: [[-24.4, 2.4, -6.95], [-27, 2.4, -6.95], [-29.6, 1.2, -7.4], [-30.4, .3, -7.6]], g: .1, stoff: 'messing' }), H('stumpen', -27.0, 0, -12.6, 0, { n: 6, st: 3 }), H('stumpen', -28.8, 0, -2.2, 0, { n: 6, st: 3 }), H('stumpen', -38.0, 0, -12.3, 0, { n: 5, st: 2.6 }), H('stumpen', -37.6, 0, -3.5, 0, { n: 5, st: 2.6 }), T('apparat', -26.0, -4.9, -60, { weg: 1 })],
    kameras: [{ p: [-24.9, 4.2, -.6], fov: 60, blick: [-33, .4, -8.2], folge: .45 }, { p: [-27.27, 3.18, -6.88], zone: [-41, -16, -33.5, 1], fov: 50, blick: [-36.7, 0.8, -8.1], folge: .5 }],
  },
};

// Oeffnungen. a/w: Raum und Wandseite; b: Raum dahinter (null = draussen); p: Lage laengs der Wand (Weltkoordinate)
// b_ Breite, h Hoehe, u Unterkante. typ: tuer (Kassette) | glas | eisen | gitter | haustuer | fenster
const T0 = { typ: 'tuer', b_: 1.05, h: 2.2 }, F0 = { typ: 'fenster', u: .9, b_: 1.2, h: 1.9 };
const oe = (id, a, w, p, nach, o = {}) => ({ ...(nach === null && !o.typ ? F0 : T0), id, a, w, p, nach, ...o });
const roh = [
  oe('haustuer', 'halle', 's', 0, null, { typ: 'haustuer', b_: 1.9, h: 2.7, name: 'Haustür', schloss: 'nie' }),
  oe('halle_speise', 'halle', 'w', 7.4, 'speise', { b_: 1.5, h: 2.4, name: 'Speisesaal' }),
  oe('halle_lese', 'halle', 'o', 4.2, 'lese', { b_: 1.5, h: 2.4, name: 'Lesesaal' }),
  oe('halle_nord', 'halle', 'n', -4.95, 'nordflur', { name: 'Nordflur', schloss: 'bretter' }),
  oe('speise_kueche', 'speise', 'n', -14.8, 'kueche', { name: 'Küche' }),
  oe('kueche_vorrat', 'kueche', 'o', -.6, 'vorrat', { b_: .95, h: 2.1, name: 'Vorratskammer', schloss: 'dunkel' }),
  oe('lese_musik', 'lese', 'n', 11.4, 'musik', { b_: 1.3, h: 2.4, name: 'Musiksalon', schloss: 'rostschluessel' }),
  oe('nord_apo', 'nordflur', 'o', -2.2, 'apotheke', { typ: 'glas', name: 'Apotheke' }),
  oe('nord_bad', 'nordflur', 'w', -7.8, 'baeder', { typ: 'glas', name: 'Bäderabteilung' }),
  oe('nord_treppe', 'nordflur', 'o', -7.45, 'treppenhaus', { b_: 1.0, name: 'Treppenhaus', schloss: 'riegel' }),
  oe('nord_direktion', 'nordflur', 'n', -4.5, 'direktion', { b_: 1.2, h: 2.3, name: 'Direktion', schloss: 'messingschluessel' }),
  oe('gal_station', 'halle', 'w', 6.0, 'station', { y: OG, b_: 1.2, name: 'Station' }),
  oe('gal_ober', 'halle', 'n', -5.2, 'oberflur', { y: OG, name: 'Oberer Nordflur', schloss: 'stationsschluessel' }),
  oe('gal_iso', 'halle', 'o', 7.0, 'isolier', { y: OG, typ: 'eisen', name: 'Isolierstation', schloss: 'strom' }),
  oe('st_z1', 'station', 's', -8.8, 'zimmer1', { b_: .95, h: 2.1, name: 'Zimmer 1' }), oe('st_z2', 'station', 's', -14.3, 'zimmer2', { b_: .95, h: 2.1, name: 'Zimmer 2' }),
  oe('st_z3', 'station', 'n', -8.8, 'zimmer3', { b_: .95, h: 2.1, name: 'Zimmer 3' }), oe('st_sw', 'station', 'n', -14.0, 'schwestern', { typ: 'glas', b_: .95, h: 2.1, name: 'Schwesternzimmer' }),
  oe('ob_wasch', 'oberflur', 'w', -7.8, 'waschraum', { typ: 'glas', name: 'Waschraum' }), oe('ob_treppe', 'oberflur', 'o', -7.45, 'treppenhaus', { y: OG, b_: 1.0, name: 'Treppenhaus' }), oe('ob_archiv', 'oberflur', 'n', -4.5, 'archiv', { name: 'Aktenkammer', schloss: 'strom' }),
  oe('iso_z1', 'isolier', 's', 8.1, 'zelle1', { typ: 'eisen', b_: .95, h: 2.1, name: 'Zelle 1' }), oe('iso_z2', 'isolier', 's', 12.1, 'zelle2', { typ: 'eisen', b_: .95, h: 2.1, name: 'Zelle 2' }), oe('iso_beh', 'isolier', 'n', 11.0, 'behandlung', { typ: 'eisen', name: 'Behandlungszimmer' }),
  oe('tr_vor', 'treppenhaus', 's', -.9, 'vorraum', { y: DG, typ: 'glas', b_: 1.2, name: 'Badehaus', schloss: 'badschluessel' }), oe('vor_schw', 'vorraum', 's', -.6, 'schwimm', { b_: 1.5, h: 2.3, typ: 'glas', name: 'Schwimmhalle' }), oe('schw_gew', 'schwimm', 'o', 3.4, 'gewaechs', { b_: 1.3, h: 2.3, typ: 'glas', name: 'Gewächshaus' }),
  oe('tr_keller', 'treppenhaus', 'w', -7.45, 'kellergang', { typ: 'eisen', b_: 1.0, name: 'Zur Anstalt', schloss: 'anstaltsschluessel' }), oe('kg_heiz', 'kellergang', 's', -7.0, 'heizung', { typ: 'eisen', name: 'Heizungsraum' }), oe('kg_schlaf', 'kellergang', 'n', -7.5, 'schlaf', { typ: 'eisen', b_: 1.2, name: 'Dauerschlafsaal' }),
  oe('sl_op', 'schlaf', 'o', -17.5, 'op', { typ: 'eisen', b_: 1.1, name: 'Operationssaal' }), oe('kg_ab', 'kellergang', 'w', -7.9, 'abstieg', { typ: 'eisen', name: 'Abstieg', schloss: 'dampf' }), oe('ab_qu', 'abstieg', 'w', -7.9, 'quelle', { typ: 'gitter', b_: 1.2, h: 2.3, name: 'Quellkammer' }),
  // Fenster
  ...[-3.3, 3.3].map((p, i) => oe('f_halle' + i, 'halle', 's', p, null, { b_: 1.7, h: 4.9, u: 1.2, hell: 1.2, vorhang: { offen: .75, ton: '#6b1f22' } })), oe('f_halle2', 'halle', 's', 0, null, { b_: 1.7, h: 2.6, u: 3.5, hell: 1.2 }),
  ...[-15.2, -12.8, -10.4, -8.0].map((p, i) => oe('f_speise' + i, 'speise', 's', p, null, { b_: 1.25, h: 2.3, u: .75, vorhang: { offen: .8, ton: '#5a3a24' } })),
  oe('f_kueche', 'kueche', 'w', -1.2, null, { b_: 1.3, h: 1.3, u: 1.3 }), ...[4.6, 6.7, 8.8].map((p, i) => oe('f_lese' + i, 'lese', 'o', p, null, { b_: 1.2, h: 2.4, u: .75, vorhang: { offen: .8, ton: '#2f3f4a' } })),
  ...[-5.2, -.9].map((p, i) => oe('f_musik' + i, 'musik', 'o', p, null, { b_: 1.4, h: 2.6, u: .6, vorhang: { offen: .8, ton: '#5a2430' } })), oe('f_nord', 'nordflur', 'w', -1.9, null, { b_: 1.0, h: 1.5, u: 1.1, weg: 1 }),
  oe('f_bad', 'baeder', 'w', -7.3, null, { b_: 1.4, h: .9, u: 1.75, nackt: 1 }), oe('f_dir1', 'direktion', 'n', -3.6, null, { b_: 1.2, h: 2.2, u: .8, vorhang: { offen: .8, ton: '#2c3f2e' } }), oe('f_dir2', 'direktion', 'n', .8, null, { b_: 1.2, h: 2.2, u: .8, vorhang: { offen: .8, ton: '#2c3f2e' } }),
  oe('f_tr1', 'treppenhaus', 'n', -.9, null, { y: 2.0, u: 2.0, b_: 1.2, h: 1.7, weg: 1 }), oe('f_tr2', 'treppenhaus', 'n', -.9, null, { y: DG, u: .4, b_: 1.5, h: 2.6, hell: 1.6 }),
  oe('f_st', 'station', 'w', 6.0, null, { b_: 1.1, h: 1.7 }), oe('f_z1', 'zimmer1', 's', -8.4, null, { b_: 1.1, h: 1.6, vorhang: { offen: .7, ton: '#8a7a5a', stoff: 'leinen' } }), oe('f_z2', 'zimmer2', 's', -14.4, null, { b_: 1.1, h: 1.6 }), oe('f_z3', 'zimmer3', 'n', -8.4, null, { b_: 1.1, h: 1.6, hell: 1.3, vorhang: { offen: .7, ton: '#8a5a62', stoff: 'leinen' } }), oe('f_sw', 'schwestern', 'n', -13.2, null, { b_: .9, h: 1.3, u: 1.2, weg: 1 }),
  oe('f_ob1', 'oberflur', 'o', -4.2, null, { b_: 1.0, h: 1.5, u: 1.1 }), oe('f_ob2', 'oberflur', 'o', -1.8, null, { b_: 1.0, h: 1.5, u: 1.1 }), oe('f_wa1', 'waschraum', 'w', -8.3, null, { b_: 2.0, h: .8, u: 1.95, nackt: 1, sx: 4 }), oe('f_ar', 'archiv', 'n', -3.0, null, { b_: 1.0, h: 1.3, u: 1.2 }), oe('f_iso', 'isolier', 'o', 7.0, null, { b_: 1.0, h: 1.5, u: 1.1 }), oe('f_ze1', 'zelle1', 's', 7.6, null, { b_: .7, h: .5, u: 1.95, nackt: 1, stoff: 'eisen', sx: 5, sy: 1 }), oe('f_ze2', 'zelle2', 's', 12.6, null, { b_: .7, h: .5, u: 1.95, nackt: 1, stoff: 'eisen', sx: 5, sy: 1 }), oe('f_be', 'behandlung', 'o', 2.0, null, { b_: 1.2, h: 1.2, u: 1.4, nackt: 1 }),
  oe('f_vo', 'vorraum', 'w', -3.4, null, { b_: 2.4, h: .8, u: 2.05, nackt: 1, sx: 4, stoff: 'eisen' }),
  ...[-6.8, -4.1, -1.4, 1.4, 4.1, 6.8].map((p, i) => oe('f_schw' + i, 'schwimm', 's', p, null, { b_: 1.9, h: 2.9, u: .45, stoff: 'eisen', ton: '#a8b0a8', nackt: 1, hell: 1.1, truebe: .5 })), ...[2.2, 5.4, 8.6, 11.8].map((p, i) => oe('f_schww' + i, 'schwimm', 'w', p, null, { b_: 2.0, h: 2.9, u: .45, stoff: 'eisen', ton: '#a8b0a8', nackt: 1, truebe: .5 })),
  ...[1.2, 4.2, 7.2, 10.2, 13.0].map((p, i) => oe('f_gew' + i, 'gewaechs', 'o', p, null, { b_: 2.1, h: 1.9, u: .8, stoff: 'eisen', ton: '#8aa088', nackt: 1, truebe: .55 })), ...[11.2, 14.4].map((p, i) => oe('f_gews' + i, 'gewaechs', 's', p, null, { b_: 2.1, h: 1.9, u: .8, stoff: 'eisen', ton: '#8aa088', nackt: 1, truebe: .55 })),
];
// Endform: b = Raum dahinter (null = draussen), breite = Breite der Oeffnung
const oeffnungen = roh.filter(o => !o.weg).map(({ nach, b_, ...o }) => ({ ...o, b: nach, breite: b_ }));

export const HAUS = { version: 1, start: { raum: 'halle', x: 0, z: 10.6, r: 180 }, raeume, oeffnungen };
for (const r of Object.values(raeume)) r.teile = r.teile.filter(t => !t.weg);
