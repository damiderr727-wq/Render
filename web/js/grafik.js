// Darstellung: ein Grundshader fuer alles Feste, dazu Glas, Wasser, Lichtschaefte, Figuren.
// Licht kommt aus der gebackenen Karte. Live sind nur: Laterne (mit Schatten), zwei Punktlichter,
// der weiche Schatten der Figuren und eine Bodenspiegelung in nassen Raeumen.
import * as THREE from '../vendor/three.module.min.js';
import { STOFFE } from './stoffe.js';
import { LSKALA, SSKALA } from './back.js';
export { THREE };

const leer = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
const leerN = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 180, 255]), 1, 1); t.needsUpdate = true; return t; })();
const leerL = (() => { const t = new THREE.DataTexture(new Uint8Array([40, 40, 40, 255, 40, 128, 128, 255]), 2, 1); t.needsUpdate = true; return t; })();
export const leerC = (() => { const d = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); return t; }; const c = new THREE.CubeTexture(Array.from({ length: 6 }, () => { const q = document.createElement('canvas'); q.width = q.height = 1; const x = q.getContext('2d'); x.fillRect(0, 0, 1, 1); return q; })); c.needsUpdate = true; return c; })();
const u = v => ({ value: v }), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- gemeinsame Werte
export const G = {
  uZeit: u(0), uKam: u(V3()), uHimmel: u(new THREE.Color(.42, .62, 1.0)), uBlitz: u(0), uGrund: u(new THREE.Color(.013, .016, .022)),
  uNebel: u(new THREE.Color(.012, .016, .022)), uNebelD: u(.022), uFluss: u(1),
  uLatP: u(V3()), uLatR: u(V3(0, 0, 1)), uLatF: u(new THREE.Color(0, 0, 0)), uLatM: u(new THREE.Matrix4()), uLatS: u(null), uLatG: u(new THREE.Color(0, 0, 0)),
  uPktP: u([V3(), V3()]), uPktF: u([new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)]), uPktR: u([4, 4]),
  uFigM: u(new THREE.Matrix4()), uFigS: u(null), uFigR: u(V3(0, 1, 0)), uFigK: u(0),
  uSpT: u(leer), uSpM: u(new THREE.Matrix4()), uSpY: u(-999), uSpK: u(0), uWald: u(leer), uRegen: u(leer), uWellen: u(leerN), uWasserY: u(-999),
};

const LICHT = /* glsl */`
#define PI 3.14159265
uniform float uZeit, uBlitz, uNebelD, uFigK, uSpK, uSpY, uWasserY; uniform vec3 uKam, uHimmel, uGrund, uNebel;
uniform vec3 uLatP, uLatR, uLatF, uLatG, uFigR; uniform mat4 uLatM, uFigM, uSpM; uniform vec3 uPktP[2], uPktF[2]; uniform float uPktR[2];
uniform highp sampler2DShadow uLatS, uFigS; uniform sampler2D uSpT, uWellen; uniform samplerCube uCube; uniform vec3 uRMin, uRMax, uRMit; uniform float uLampe, uCubeK, uHell;
float D_GGX(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (PI * d * d); }
vec3 spekular(vec3 N, vec3 V, vec3 L, vec3 F0, float r) { vec3 H = normalize(V + L); float nl = max(dot(N, L), 0.), nv = max(dot(N, V), .05), nh = max(dot(N, H), 0.), vh = max(dot(V, H), 0.), a = max(r * r, .03), k = (r + 1.) * (r + 1.) / 8.; float g = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k) * 4.); return (F0 + (1. - F0) * pow(max(1. - vh, 0.), 5.)) * min(D_GGX(nh, a) * g * nl, 4.); }
float rausch(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float schattenLat(vec3 P, vec3 N) { vec4 q = uLatM * vec4(P + N * .035, 1.); if (q.w <= 0.) return 0.; vec3 c = q.xyz / q.w; if (any(lessThan(c.xy, vec2(0.))) || any(greaterThan(c.xy, vec2(1.)))) return 0.; float w = rausch(gl_FragCoord.xy) * 6.283, s = 0., t = 1.6 / 1024.; mat2 R = mat2(cos(w), sin(w), -sin(w), cos(w)); 
  s += texture(uLatS, vec3(c.xy + R * vec2(.9, .2) * t, c.z - .0009)); s += texture(uLatS, vec3(c.xy + R * vec2(-.5, .8) * t, c.z - .0009)); s += texture(uLatS, vec3(c.xy + R * vec2(-.4, -.7) * t, c.z - .0009)); s += texture(uLatS, vec3(c.xy + R * vec2(.3, -.5) * t, c.z - .0009)); return s * .25; }
float schattenFig(vec3 P, vec3 N) { if (uFigK <= 0.) return 1.; vec4 q = uFigM * vec4(P + N * .02, 1.); vec3 c = q.xyz; vec2 e = abs(c.xy - .5); if (max(e.x, e.y) > .49 || c.z > 1. || c.z < 0.) return 1.; float w = rausch(gl_FragCoord.xy + 7.) * 6.283, s = 0., t = 7. / 512.; mat2 R = mat2(cos(w), sin(w), -sin(w), cos(w));
  s += texture(uFigS, vec3(c.xy + R * vec2(.9, .1) * t, c.z - .003)); s += texture(uFigS, vec3(c.xy + R * vec2(-.4, .8) * t, c.z - .003)); s += texture(uFigS, vec3(c.xy + R * vec2(-.5, -.7) * t, c.z - .003)); s += texture(uFigS, vec3(c.xy + R * vec2(.35, -.35) * t, c.z - .003)); s *= .25; return mix(1., s, uFigK * smoothstep(.49, .3, max(e.x, e.y)) * smoothstep(-.1, .35, dot(N, uFigR))); }
// Spiegelbild des Raums aus der Wuerfelkarte, mit Kastenkorrektur
vec3 raumspiegel(vec3 P, vec3 R, float rau) { vec3 a = (uRMax - P) / R, b = (uRMin - P) / R, m = max(a, b); float d = min(min(m.x, m.y), m.z); vec3 q = P + R * d - uRMit; return textureLod(uCube, vec3(-q.x, q.yz), rau * 6.5).rgb * uCubeK; }
vec3 punktlichter(vec3 P, vec3 N, vec3 V, vec3 alb, vec3 F0, float rau) { vec3 o = vec3(0.);
  for (int i = 0; i < 2; i++) { vec3 l = uPktP[i] - P; float d2 = dot(l, l), r = uPktR[i]; if (d2 < r * r) { l /= sqrt(d2); float f = 1. - d2 / (r * r); f *= f / max(d2, .05); o += uPktF[i] * f * (alb * max(dot(N, l) * .85 + .15, 0.) + spekular(N, V, l, F0, rau)); } }
  { vec3 l = uLatP - P; float d2 = dot(l, l); if (d2 < 9.) { l /= sqrt(d2); float f = 1. - d2 / 9.; o += uLatG * f * f / (d2 + .35) * alb * max(dot(N, l) * .7 + .3, 0.); } }
  if (uLatF.r > 0.) { vec3 l = uLatP - P; float d2 = dot(l, l), d = sqrt(d2); l /= d; float c = dot(-l, uLatR), k = smoothstep(.42, .86, c); if (k > 0. && d < 15.) { float s = schattenLat(P, N), f = (1. - d / 15.); f = k * f * f * s / (.35 + d2 * .42) ; o += uLatF * f * (alb * max(dot(N, l), 0.) + spekular(N, V, l, F0, rau) * .7); } } return o; }
vec3 nebeln(vec3 c, vec3 P) { float d = distance(P, uKam), f = 1. - exp(-d * uNebelD * (1. + .7 * exp(-max(P.y - uRMin.y, 0.) * 1.4))); return mix(c, uNebel * (1. + uBlitz * 2.) + uHimmel * .004, f); }
vec3 oktRichtung(vec2 e) { e = e * 2. - 1.; vec3 v = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y); if (v.y < 0.) v.xz = (1. - abs(v.zx)) * vec2(v.x >= 0. ? 1. : -1., v.z >= 0. ? 1. : -1.); return normalize(v); }
`;

const VS = /* glsl */`
in vec4 ton; out vec3 vP, vN; out vec2 vU; out vec4 vT;
#ifdef KARTE
in vec2 lm; uniform vec2 uLmG; out vec2 vLm;
#endif
#ifdef ECKLICHT
uniform sampler2D uLm; uniform vec2 uLmG; uniform int uVB; uniform int uHl; out vec4 vL; out vec3 vD;
vec3 okt2(vec2 e) { e = e * 2. - 1.; vec3 v = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y); if (v.y < 0.) v.xz = (1. - abs(v.zx)) * vec2(v.x >= 0. ? 1. : -1., v.z >= 0. ? 1. : -1.); return v; }
#endif
#ifdef BEWEGT
#include <skinning_pars_vertex>
out vec3 vO;
#endif
void main() {
  vec3 p = position, n = normal; vU = uv; vT = ton;
#ifdef BEWEGT
  vO = position; vec3 transformed = p; vec3 objectNormal = n; vec3 objectTangent = vec3(0.);
  #ifdef USE_SKINNING
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #endif
  p = transformed; n = objectNormal;
#endif
  vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = mat3(modelMatrix) * n; vN /= max(length(vN), 1e-5);
#ifdef KARTE
  vLm = lm / uLmG;
#endif
#ifdef ECKLICHT
  int i = uVB + gl_VertexID, B = int(uLmG.x); ivec2 q = ivec2(i % (B / 2), uHl + i / (B / 2)); vec4 a = texelFetch(uLm, q, 0), b = texelFetch(uLm, q + ivec2(B / 2, 0), 0); vL = vec4(a.rgb * a.rgb * ${LSKALA}., b.r * b.r * ${SSKALA}.); vD = okt2(b.gb);
#endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FS = LICHT + /* glsl */`
in vec3 vP, vN; in vec2 vU; in vec4 vT; out vec4 farbe;
uniform sampler2D map, nmap; uniform vec3 uF; uniform vec2 uRM; uniform float uLeucht, uAlpha;
#ifdef KARTE
uniform sampler2D uLm; in vec2 vLm;
#endif
#ifdef ECKLICHT
in vec4 vL; in vec3 vD;
#endif
#ifdef BEWEGT
uniform vec4 uSonde[6]; in vec3 vO; uniform float uTreffer;
#endif
void main() {
  vec3 Ng = normalize(vN); if (!gl_FrontFacing) Ng = -Ng; vec3 V = normalize(uKam - vP);
  vec4 tx = texture(map, vU); vec3 nm = texture(nmap, vU).rgb; vec3 alb = tx.rgb * uF * vT.rgb; float rau = clamp(nm.b * uRM.x * (1. - vT.a * .75), .05, 1.), met = uRM.y;
  if (vT.a > .96) { alb = vec3(.55, .6, .6) * (.5 + .5 * tx.g); rau = .06; met = 1.; }                  // Spiegel
  // Tangentenraum aus Ableitungen
  vec3 dp1 = dFdx(vP), dp2 = dFdy(vP); vec2 du1 = dFdx(vU), du2 = dFdy(vU); vec3 a2 = cross(dp2, Ng), a1 = cross(Ng, dp1), T = a2 * du1.x + a1 * du2.x, B = a2 * du1.y + a1 * du2.y; float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); vec2 nx = nm.xy * 2. - 1.; vec3 N = normalize(Ng + (T * nx.x + B * nx.y) * im * 1.15);
  { vec3 q1 = dFdx(N), q2 = dFdy(N); rau = sqrt(min(1., rau * rau + min(.35, (dot(q1, q1) + dot(q2, q2)) * .6))); }
  vec3 L; float S; vec3 D;
#ifdef KARTE
  vec3 k = texture(uLm, vLm).rgb, h = texture(uLm, vLm + vec2(.5, 0.)).rgb; L = k * k * ${LSKALA}.; S = h.r * h.r * ${SSKALA}.; D = oktRichtung(h.gb);
#endif
#ifdef ECKLICHT
  L = vL.rgb; S = vL.a; D = normalize(vD + Ng * .02);
#endif
#ifdef BEWEGT
  { vec3 q = N * N; vec4 e = q.x * uSonde[N.x > 0. ? 0 : 1] + q.y * uSonde[N.y > 0. ? 2 : 3] + q.z * uSonde[N.z > 0. ? 4 : 5]; L = e.rgb; S = e.a; vec4 g = vec4(.33, .33, .33, 1.); D = normalize(vec3(dot(uSonde[0] - uSonde[1], g), dot(uSonde[2] - uSonde[3], g), dot(uSonde[4] - uSonde[5], g)) + vec3(1e-4, 2e-3, 0.)); }
#endif
  // Relief im gebackenen Licht
  float rel = 1.;
#ifndef BEWEGT
  rel = clamp((.32 + .68 * max(dot(N, D), 0.)) / (.32 + .68 * max(dot(Ng, D), .12)), .35, 1.9);
#endif
  L = mix(vec3(dot(L, vec3(.3, .55, .15))), L, .68); vec3 him = uHimmel * (1. + uBlitz * 7.), E = L * uLampe + S * him; float sf = schattenFig(vP, Ng); E *= mix(.30, 1., sf); vec3 F0 = mix(vec3(.04), alb, met), c = alb * (1. - met) * (E * rel + uGrund + uGrund * max(Ng.y, 0.));
#ifdef BEWEGT
  c += alb * uTreffer * vec3(.9, .05, .02);
  { float r = pow(clamp(1. - dot(N, V), 0., 1.), 3.); c += r * (E + uGrund * 3.) * .22; }                    // Randlicht hebt Figuren vom Dunkel ab
#endif
  c += spekular(N, V, D, F0, max(rau, .16)) * E * 1.1;
  float nv = max(dot(N, V), 0.); vec3 Fr = F0 + (max(vec3(1. - rau), F0) - F0) * pow(max(1. - nv, 0.), 5.); vec3 R = reflect(-V, N); vec3 sp = raumspiegel(vP, R, rau) * mix(1., .35, met * rau);
  if (uSpK > 0. && abs(vP.y - uSpY) < .03 && Ng.y > .9) { vec4 q = uSpM * vec4(vP, 1.); vec2 s = q.xy / q.w + nx * .05; vec3 z = textureLod(uSpT, s, rau * 7.).rgb; sp = mix(sp, z, uSpK * smoothstep(.75, .25, rau)); Fr = max(Fr, vec3(.05 + .5 * pow(max(1. - nv, 0.), 3.)) * (1. - rau)); }
  c += sp * Fr;
  c += punktlichter(vP, N, V, alb * (1. - met * .6), F0, max(rau, .12));
  if (vP.y < uWasserY && vP.y > uWasserY - 3.) { vec2 q = vP.xz * .5 + N.xz * vP.y; float w1 = texture(uWellen, q * .5 + uZeit * .013).b, w2 = texture(uWellen, q * .43 - uZeit * .011 + .3).b, ka = pow(1. - abs(w1 - w2) * 2.4, 9.); float tf = uWasserY - vP.y; c *= exp(-tf * vec3(1.1, .42, .36)); c += alb * ka * (E + .03) * vec3(.6, 1.1, 1.) * 1.3; }
  if (uLeucht > 0.) c = mix(c, vT.rgb * tx.rgb * max(vT.a, .6) * uLeucht * max(uLampe, .02), clamp(uLeucht, 0., 1.)) + (uLeucht < 1. ? c * .3 : vec3(0.));
  farbe = vec4(nebeln(c * uHell, vP), uAlpha);
}`;

// Fensterglas: dahinter liegt keine Geometrie. Der Shader rechnet drei Baumreihen im Nebel mit Tiefe aus.
const FS_GLAS = LICHT + /* glsl */`
in vec3 vP, vN; in vec2 vU; in vec4 vT; out vec4 farbe; uniform sampler2D uWald, uRegen;
void main() {
  vec3 N = normalize(vN), I = normalize(vP - uKam); float tr = vT.a; bool dach = vT.b < .5; vec2 u = vU;
  // Tropfen: ruhende und laufende
  vec3 r1 = texture(uRegen, u * 1.7).rgb; float sp = floor(u.x * 26.), z = rausch(vec2(sp, 3.)); vec2 lu = vec2(u.x * 1.9, u.y * .8 + uZeit * (.05 + .16 * z) + z * 7.); vec3 r2 = texture(uRegen, lu).rgb; vec2 d = (r1.xy * 2. - 1.) * smoothstep(.05, .3, r1.b) + (r2.xy * 2. - 1.) * smoothstep(.1, .4, r2.b); float nass = max(r1.b, r2.b);
  vec3 J = normalize(I + d.x * .22 * cross(N, vec3(0., 1., 0.)) + vec3(0., d.y * .22, 0.)); vec3 c; float bl = uBlitz;
  vec3 dunst = uHimmel * .16, hoch = uHimmel * .045;
  if (dach) { vec2 q = J.xz / max(J.y, .12); float w = texture(uWellen, q * .10 + uZeit * .004).b * .6 + texture(uWellen, q * .23 - uZeit * .006).b * .4; c = mix(hoch, dunst * 1.5, w * w) * (1. + bl * 9.); }
  else { float ho = max(-dot(J, N), .02); vec3 q = vP + J * (3. / ho); float hh = J.y / ho; c = mix(dunst, hoch, smoothstep(-.1, 1.1, hh)) * (1. + bl * 8.);
    vec3 S = cross(vec3(0., 1., 0.), N); float lod = .6 + tr * 2.6;
    vec3 a; float yb = uRMin.y - 1.2;
    vec3 p3 = vP + J * (26. / ho), p2 = vP + J * (13. / ho), p1 = vP + J * (6. / ho);
    a.x = textureLod(uWald, vec2(dot(p3, S) / 60., clamp((p3.y - yb) / 17., .01, .99)), lod).b; a.y = textureLod(uWald, vec2(dot(p2, S) / 34. + .37, clamp((p2.y - yb) / 12., .01, .99)), lod).g; a.z = textureLod(uWald, vec2(dot(p1, S) / 22. + .11, clamp((p1.y - yb) / 10., .01, .99)), lod * .8).r;
    if (p3.y > yb + 17.) a.x = 0.; if (p2.y > yb + 12.) a.y = 0.; if (p1.y > yb + 10.) a.z = 0.;
    c = mix(c, dunst * .62 * (1. + bl * 4.), a.x * .75); c = mix(c, dunst * .30 * (1. + bl * 2.), a.y * .85); c = mix(c, dunst * .07, a.z * .93); }
  // milchige, angelaufene Scheibe mit Schmutz am Rand
  vec2 kante = vec2(vT.r - abs(u.x), min(u.y, vT.g - u.y)); float rand = dach ? 0. : 1. - smoothstep(0., .22, min(kante.x, kante.y)); float fl = texture(uWellen, u * .7).b; float milch = clamp(tr * (.25 + .6 * fl) + rand * .55 * (.5 + fl), 0., .95);
  c = mix(c, uHimmel * (.085 + .05 * fl) * (1. + bl * 6.), milch * .75); c = mix(c, vec3(.05, .032, .018) * (.4 + bl), rand * rand * .55 * fl); c += uHimmel * .05 * smoothstep(.25, .7, nass) * (1. + bl * 4.);
  float f = pow(clamp(1. - dot(-I, N), 0., 1.), 4.); vec3 R = reflect(I, N); c += raumspiegel(vP, R, .1 + tr * .5) * (.03 + .5 * f); { vec3 l = uLatP - vP; float d2 = dot(l, l); l /= sqrt(d2); c += (uLatF + uLatG) * pow(max(dot(R, l), 0.), 90.) * .25 / (1. + d2 * .2); }
  farbe = vec4(nebeln(c * uHell, vP), 1.);
}`;

const FS_WASSER = LICHT + /* glsl */`
in vec3 vP, vN; in vec2 vU; in vec4 vT; out vec4 farbe; uniform float uAlpha;
void main() {
  vec3 V = normalize(uKam - vP); vec2 p = vP.xz; vec2 n = texture(uWellen, p * .23 + uZeit * vec2(.011, .007)).xy + texture(uWellen, p * .41 - uZeit * vec2(.009, .013)).xy + texture(uWellen, p * 1.3 + uZeit * .021).xy * .35 - 1.175; vec3 N = normalize(vec3(n.x * .22, 1., n.y * .22)); float nv = max(dot(N, V), 0.), f = .03 + .97 * pow(max(1. - nv, 0.), 5.);
  vec3 R = reflect(-V, N); vec3 s = raumspiegel(vP, R, .05); if (uSpK > 0.) { vec4 q = uSpM * vec4(vP, 1.); s = textureLod(uSpT, q.xy / q.w + n * .07, 1.2).rgb; } float glut = max(vT.a - 1., 0.);
  vec3 c = vT.rgb * (.35 + uBlitz * .5) * (uGrund * 14. + uHimmel * .10 + .12 * uLampe) + s * f * 1.15; c += punktlichter(vP, N, V, vT.rgb * .25, vec3(.04), .12);
  if (glut > 0.) { float w = texture(uWellen, p * .16 + uZeit * .008).b, w2 = texture(uWellen, p * .27 - uZeit * .01).b; c += vT.rgb * (1.2 + 5. * pow(1. - abs(w - w2), 10.)) * glut * uLampe; }
  farbe = vec4(nebeln(c * uHell, vP), clamp(min(vT.a, 1.) * uAlpha + f * .8 + glut, 0., .97));
}`;
const FS_KLAR = LICHT + /* glsl */`
in vec3 vP, vN; in vec2 vU; in vec4 vT; out vec4 farbe;
void main() { vec3 N = normalize(vN), V = normalize(uKam - vP); if (dot(N, V) < 0.) N = -N; float f = pow(clamp(1. - dot(N, V), 0., 1.), 3.); vec3 c = raumspiegel(vP, reflect(-V, N), .08) * (.25 + f) + punktlichter(vP, N, V, vec3(.03), vec3(.06), .1); farbe = vec4(nebeln(c * uHell, vP), .10 + .4 * f); }`;
const FS_STRAHL = /* glsl */`
in vec3 vP, vN; in vec2 vU; in vec4 vT; out vec4 farbe; uniform vec3 uKam, uHimmel; uniform float uZeit, uBlitz, uHell; uniform sampler2D uWellen;
void main() { float a = vU.y, w = texture(uWellen, vec2(vU.x * .6 + vT.r * 3., a * .35 - uZeit * .006) + uZeit * .003).b; float sr = dot(normalize(vP - uKam), vN); float r = (1. - .8 * sr * sr) * smoothstep(0., .2, vU.x) * smoothstep(1., .8, vU.x) * smoothstep(0., .04, a) * pow(1. - a, 1.3); float n = smoothstep(.8, 5., distance(uKam, vP)); farbe = vec4(uHimmel * (1. + uBlitz * 6.) * r * (.35 + .9 * w) * vT.a * n * uHell, 1.); }`;
const VS_HOF = /* glsl */`in vec4 ton; out vec4 vT; out vec2 vK; uniform float uHoehe; void main() { vec4 v = modelViewMatrix * vec4(position, 1.); vT = ton; float g = ton.a; v.xyz += normalize(-v.xyz) * .22; gl_Position = projectionMatrix * v; gl_PointSize = min(uHoehe * g * projectionMatrix[1][1] / gl_Position.w, 900.); }`;
const FS_HOF = /* glsl */`in vec4 vT; out vec4 farbe; uniform float uLampe, uHell, uZeit; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); a = a * a * .10 + pow(a, 9.) * .5; farbe = vec4(vT.rgb * a * uLampe * uHell, 1.); }`;
const VS_STAUB = /* glsl */`uniform float uZeit, uHoehe; uniform vec3 uKam; out float vA; float r(float n) { return fract(sin(n) * 43758.5453); } void main() { vec3 b = vec3(7., 3.4, 7.), p = position * b; p.x += sin(uZeit * .11 + position.z * 40.) * .4; p.y -= uZeit * (.02 + .03 * r(position.x * 91.)); p.z += cos(uZeit * .09 + position.x * 50.) * .4; vec3 q = mod(p - uKam + b * .5, b) - b * .5; vec4 v = viewMatrix * vec4(q + uKam, 1.); gl_Position = projectionMatrix * v; vA = smoothstep(3.5, 1.5, length(q)) * smoothstep(.3, .9, -v.z) * (.4 + .6 * sin(uZeit + position.y * 60.)); gl_PointSize = clamp(uHoehe * .0045 / gl_Position.w, 1., 5.); }`;
const FS_STAUB = /* glsl */`in float vA; out vec4 farbe; uniform vec3 uHimmel, uLatF; uniform float uHell; void main() { float d = length(gl_PointCoord - .5) * 2.; farbe = vec4((uHimmel * .10 + uLatF * .012) * max(vA, 0.) * max(0., 1. - d) * uHell, 1.); }`;

// ---------------------------------------------------------------- Texturen
const cache = new Map(); let lader, gl; export const LADEN = { soll: 0, ist: 0, bei: null };
function hol(url, srgb, wdh = true) {
  if (cache.has(url)) return cache.get(url); LADEN.soll++; const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wdh) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  t.versprechen = new Promise((ok, nein) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; LADEN.ist++; LADEN.bei && LADEN.bei(); ok(t); }; i.onerror = () => { LADEN.ist++; LADEN.bei && LADEN.bei(); console.warn('Textur fehlt:', url); nein(Error('Textur ' + url)); }; i.src = url; }); t.versprechen.catch(() => {}); cache.set(url, t); return t;
}
export const texturen = () => Promise.allSettled([...cache.values()].map(t => t.versprechen));

// ---------------------------------------------------------------- Raumwerte und Materialien
export function raumwerte(r) { return { uLm: u(leerL), uLmG: u(new THREE.Vector2(2, 1)), uHl: { value: 0 }, uLampe: u(1), uHell: u(1), uCube: u(leerC), uCubeK: u(0), uRMin: u(V3(r.x0, r.y, r.z0)), uRMax: u(V3(r.x1, r.y + r.h, r.z1)), uRMit: u(V3((r.x0 + r.x1) / 2, r.y + Math.min(1.7, r.h / 2), (r.z0 + r.z1) / 2)) }; }
const REIN = new Set();
export function material(stoff, art, W, extra = {}) {
  const S = STOFFE[stoff], basis = { ...G, ...W }; let fs = FS, opt = { side: THREE.FrontSide };
  const m = { glsl3: 1 }; const def = {}; if (art === 'A') def.KARTE = 1; else if (art === 'P') def.ECKLICHT = 1; else if (art === 'D') def.BEWEGT = 1;
  const un = { ...basis, map: u(S.tex ? hol(`tex/${S.tex}.jpg`, true) : leer), nmap: u(S.tex ? hol(`tex/${S.tex}_n.jpg`, false) : leerN), uF: u(V3(...S.f)), uRM: u(new THREE.Vector2(S.rau ?? 1, S.metall ?? 0)), uLeucht: u(S.leucht ?? 0), uAlpha: u(1), uVB: { value: 0 }, uSonde: u(Array.from({ length: 6 }, () => new THREE.Vector4(.05, .05, .05, .05))), uTreffer: u(0), ...extra };
  if (S.feuer) un.uLampe = G.uFluss;
  if (S.glas) { fs = FS_GLAS; delete def.ECKLICHT; } if (S.wasser) { fs = FS_WASSER; opt.transparent = true; opt.depthWrite = false; delete def.ECKLICHT; } if (S.klar) { fs = FS_KLAR; opt.transparent = true; opt.depthWrite = false; delete def.ECKLICHT; }
  if (S.strahl) { fs = FS_STRAHL; Object.assign(opt, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); delete def.ECKLICHT; }
  const M = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms: un, defines: def, ...opt }); REIN.add(M); return M;
}
/** Macht aus einem gebauten Teil Three-Netze */
export function netze(m, W, { bewegt = false, nur = null } = {}) {
  const g = new THREE.Group(); W.uLmG && !bewegt && W.uLmG.value.set(m.W * 2, m.H); if (!bewegt) W.uHl.value = m.Hl;
  for (const t of m.teile) { if (t.art === 'B' || (nur && !nur(t))) continue; const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(t.pos, 3)); const n = new Int8Array(t.nrm.length); for (let i = 0; i < n.length; i++) n[i] = Math.round(t.nrm[i] * 127); B.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); B.setAttribute('uv', new THREE.BufferAttribute(t.uv, 2)); B.setAttribute('ton', new THREE.BufferAttribute(t.ton, 4)); if (t.lm) B.setAttribute('lm', new THREE.BufferAttribute(t.lm, 2)); B.setIndex(new THREE.BufferAttribute(t.idx, 1));
    const M = material(t.stoff, bewegt ? 'D' : t.art, W); M.uniforms.uVB.value = t.vbasis; const o = new THREE.Mesh(B, M); o.userData.art = t.art; o.userData.stoff = t.stoff; const S = STOFFE[t.stoff]; o.renderOrder = S.wasser ? 5 : S.klar ? 6 : S.strahl ? 8 : 0; if (S.wasser || S.klar || S.strahl || S.glas || S.leucht >= 1) o.userData.ohneSchatten = true; if (!bewegt) { o.matrixAutoUpdate = false; } g.add(o); }
  return g;
}
export function weg(o) { o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) { REIN.delete(q.material); q.material.dispose(); } }); o.removeFromParent(); }

/** Lichtschaefte unter mondbeschienenen Fenstern und Hoefe um die Lampen */
export function dunst(m, r, W) {
  const g = new THREE.Group(), p = [], uv = [], t = [], ix = []; let dm = [0, -1, 0];
  if (r.mond) { const l = Math.hypot(...r.mond), d = r.mond.map(v => v / l); dm = d; for (const [fi, f] of m.fenster.entries()) { const ein = d[0] * f.N[0] + d[1] * f.N[1] + d[2] * f.N[2]; if (ein < .15) continue; const n = Math.max(3, Math.round(f.w / .34)), hz = f.h / 2 - .04; for (let i = 0; i < n; i++) { const s = (i + .5) / n * f.w - f.w / 2, A = [0, 1, 2].map(k => f.c[k] + f.U[k] * s - f.V[k] * hz), B = [0, 1, 2].map(k => f.c[k] + f.U[k] * s + f.V[k] * hz), L = Math.min(9, (B[1] - r.y) / Math.max(.15, -d[1])), b = p.length / 3; for (const [q, x, y] of [[A, 0, 0], [B, 1, 0], [B, 1, 1], [A, 0, 1]]) { p.push(q[0] + d[0] * L * y, q[1] + d[1] * L * y, q[2] + d[2] * L * y); uv.push(x, y); t.push((fi * .37 + i * .13) % 1, 0, 0, .026 * Math.min(1, 1.3 / f.w) * Math.min(1, 5 / L) * (f.hell || 1)); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } } }
  if (p.length) { const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); B.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => dm[i % 3]), 3)); B.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); B.setAttribute('ton', new THREE.Float32BufferAttribute(t, 4)); B.setIndex(ix); const o = new THREE.Mesh(B, material('strahl', 'S', W)); o.renderOrder = 8; o.userData.ohneSchatten = true; o.layers.set(2); g.add(o); }
  for (const feuer of [0, 1]) { const L = m.lampen.filter(l => !!l.feuer === !!feuer && l.r < 1); if (!L.length) continue; const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(l => l.p), 3)); B.setAttribute('ton', new THREE.Float32BufferAttribute(L.flatMap(l => { const s = Math.max(...l.f), k = Math.min(1.6, .35 + s * .22) / s; return [l.f[0] * k, l.f[1] * k, l.f[2] * k, Math.min(2.2, .5 + s * .16)]; }), 4)); const M = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS_HOF, fragmentShader: FS_HOF, uniforms: { ...G, uLampe: feuer ? G.uFluss : W.uLampe, uHell: W.uHell, uHoehe: HOEHE }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const o = new THREE.Points(B, M); o.renderOrder = 9; o.userData.ohneSchatten = true; o.layers.set(2); o.frustumCulled = false; g.add(o); }
  return g;
}
const HOEHE = u(1000);

// ---------------------------------------------------------------- Nachbearbeitung
const VS_BILD = 'out vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const bildmat = (fs, un, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS_BILD, fragmentShader: 'precision highp float; in vec2 vU; out vec4 farbe;\n' + fs, uniforms: un, depthTest: false, depthWrite: false, ...o });
const FS_AB = `uniform sampler2D t; uniform vec2 p; uniform float ein; vec3 s(vec2 o) { return textureLod(t, vU + o * p, 0.).rgb; } void main() { vec3 c = s(vec2(0.)) * .25 + (s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) * .125 + (s(vec2(2., 0.)) + s(vec2(-2., 0.)) + s(vec2(0., 2.)) + s(vec2(0., -2.))) * .0625; if (ein > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.35, 1.5, l); c = min(c, vec3(9.)); } if (!(c.r >= 0. && c.g >= 0. && c.b >= 0.)) c = vec3(0.); farbe = vec4(c, 1.); }`;
const FS_AUF = `uniform sampler2D t; uniform vec2 p; uniform float k; vec3 s(vec2 o) { return textureLod(t, vU + o * p, 0.).rgb; } void main() { farbe = vec4((s(vec2(0.)) * 4. + (s(vec2(1., 0.)) + s(vec2(-1., 0.)) + s(vec2(0., 1.)) + s(vec2(0., -1.))) * 2. + s(vec2(1., 1.)) + s(vec2(-1., 1.)) + s(vec2(1., -1.)) + s(vec2(-1., -1.))) / 16. * k, 1.); }`;
const FS_ENDE = `uniform sampler2D t, tb; uniform float uZeit, crt, korn, bel, schwarz, rot, unscharf; uniform vec2 g; uniform vec3 tief, licht;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 agx(vec3 v) { mat3 m = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104); v = m * v; v = clamp((log2(max(v, 1e-6)) + 10.2) / 14.3, 0., 1.); vec3 x2 = v * v, x4 = x2 * x2; v = 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + .4298 * x2 + .1191 * v - .00232; v = pow(max(v, 0.), vec3(1.12)); float l = dot(v, vec3(.2126, .7152, .0722)); v = l + 1.12 * (v - l); return mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * v; }
void main() { vec2 q = vU, m = q - .5;
  if (crt > 0.) { m *= 1. + dot(m, m) * .16 * crt; q = m + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) { farbe = vec4(0., 0., 0., 1.); return; } }
  float r2 = dot(m, m); vec2 ab = m * r2 * (.006 + .010 * crt + .02 * rot); vec3 c; c.r = texture(t, q + ab).r; c.g = texture(t, q).g; c.b = texture(t, q - ab).b; vec3 b = texture(tb, q).rgb; if (unscharf > 0.) c = mix(c, b * 1.6, unscharf);
  c = c * bel + b * .085 * bel; c = max(c, 0.); c = agx(c); float l = dot(c, vec3(.3, .6, .1)); c = mix(c * tief, c * licht, smoothstep(.0, .55, l)); c *= 1. - smoothstep(.16, .62, r2) * .62; c = mix(c, vec3(l * .9, l * .16, l * .12), clamp(rot * (r2 * 3.2 + .1), 0., .8));
  float n = h(gl_FragCoord.xy + fract(uZeit * 7.3) * 517.) - .5; c += n * korn * (.034 - .018 * l);
  if (crt > 0.) { float z = sin(q.y * g.y * .5 * 3.14159) * .5 + .5; c *= mix(1., .72 + .36 * z, crt * .75); int k = int(mod(gl_FragCoord.x, 3.)); vec3 mk = k == 0 ? vec3(1.12, .92, .92) : k == 1 ? vec3(.92, 1.12, .92) : vec3(.92, .92, 1.12); c *= mix(vec3(1.), mk, crt * .7); c *= 1. + .02 * sin(uZeit * 50. + q.y * 5.) * crt; c *= 1. + .12 * crt; }
  farbe = vec4(clamp(c, 0., 1.) * (1. - schwarz) , 1.); }`;

export class Bild {
  constructor(canvas, { aa = 4 } = {}) {
    gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); gl.autoClear = false; gl.info.autoReset = false; gl.setClearColor(0, 1); this.aa = Math.min(aa, gl.capabilities.maxSamples); this.skala = 1; this.maxPixel = 2.6e6; this.b = this.h = 0;
    G.uWald.value = hol('tex/wald.jpg', false); G.uRegen.value = hol('tex/regen.png', false); G.uWellen.value = hol('tex/wellen.png', false); G.uWald.value.wrapT = THREE.ClampToEdgeWrapping;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qk = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mAb = bildmat(FS_AB, { t: u(null), p: u(new THREE.Vector2()), ein: u(0) }); this.mAuf = bildmat(FS_AUF, { t: u(null), p: u(new THREE.Vector2()), k: u(1) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.ende = { t: u(null), tb: u(null), uZeit: G.uZeit, crt: u(0), korn: u(1), bel: u(2.9), schwarz: u(0), rot: u(0), unscharf: u(0), g: u(new THREE.Vector2()), tief: u(V3(.90, .98, 1.10)), licht: u(V3(1.04, 1.0, .95)) }; this.mEnde = bildmat(FS_ENDE, this.ende);
    const tiefe = (n) => { const t = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; const z = new THREE.WebGLRenderTarget(n, n, { depthTexture: t }); return z; };
    this.sLat = tiefe(1024); this.sFig = tiefe(512); G.uLatS.value = this.sLat.depthTexture; G.uFigS.value = this.sFig.depthTexture; for (const z of [this.sLat, this.sFig]) { gl.setRenderTarget(z); gl.clear(); } gl.setRenderTarget(null); // sonst sind die Schattenkarten beim ersten Bild noch leer und ungueltig
    this.kLat = new THREE.PerspectiveCamera(128, 1, .12, 15); this.kFig = new THREE.OrthographicCamera(-2.2, 2.2, 2.2, -2.2, .1, 9); this.kFig.layers.set(1); this.kLat.layers.enable(1);
    this.mTief = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.kSp = new THREE.PerspectiveCamera(); this.kSp.layers.enable(1); this.spiegelAn = true; this.schattenAn = true; this.latAlt = 1;
    this.sSp = new THREE.WebGLRenderTarget(512, 384, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1; const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.staub = new THREE.Points(B, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS_STAUB, fragmentShader: FS_STAUB, uniforms: { ...G, uHoehe: HOEHE, uHell: u(1) }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.staub.frustumCulled = false; this.staub.renderOrder = 10; this.staub.layers.set(2); this.staub.userData.ohneSchatten = true; }
  }
  groesse(b, h, dpr) { const cb = Math.max(2, Math.round(b * dpr)), ch = Math.max(2, Math.round(h * dpr)); if (this.cb !== cb || this.ch !== ch) { this.cb = cb; this.ch = ch; this.gl.setPixelRatio(1); this.gl.setSize(cb, ch, false); this.b = 0; } const k = Math.min(1, Math.sqrt(this.maxPixel / (cb * ch))) * this.skala, B = Math.max(2, Math.round(cb * k / 8) * 8), H = Math.max(2, Math.round(ch * k / 8) * 8); if (B === this.b && H === this.h) return; this.b = B; this.h = H; HOEHE.value = H; if (this.haupt) this.haupt.dispose(); this.haupt = new THREE.WebGLRenderTarget(B, H, { type: THREE.HalfFloatType, samples: this.aa }); this.bl && this.bl.forEach(q => q.dispose()); this.bl = [2, 4, 8, 16, 32].map(d => new THREE.WebGLRenderTarget(Math.max(2, B / d | 0), Math.max(2, H / d | 0), { type: THREE.HalfFloatType, depthBuffer: false })); this.sSp.setSize(Math.max(2, B >> 1), Math.max(2, H >> 1)); this.ende.g.value.set(cb, Math.min(ch, 900)); }
  pass(m, ziel) { this.quad.material = m; this.gl.setRenderTarget(ziel); this.gl.render(this.qs, this.qk); }
  ohne(szene, fn) { const l = []; szene.traverseVisible(o => { if (o.userData.ohneSchatten) l.push(o); }); l.forEach(o => o.visible = false); fn(); l.forEach(o => o.visible = true); }
  schatten(szene, latAn, figur, richt) {
    const g = this.gl; if (latAn && this.schattenAn) { const k = this.kLat; k.position.copy(G.uLatP.value); k.lookAt(G.uLatP.value.clone().add(G.uLatR.value)); k.updateMatrixWorld(); G.uLatM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse); this.ohne(szene, () => { szene.overrideMaterial = this.mTief; g.setRenderTarget(this.sLat); g.clear(); g.render(szene, k); szene.overrideMaterial = null; }); this.latLeer = false; } else if (!this.latLeer) { g.setRenderTarget(this.sLat); g.clear(); this.latLeer = true; }
    if (figur) { const k = this.kFig, r = richt; k.position.copy(figur).addScaledVector(r, 4.5); k.up.set(0, 0, 1); if (Math.abs(r.z) > .9) k.up.set(1, 0, 0); k.lookAt(figur); k.updateMatrixWorld(); G.uFigR.value.copy(r); G.uFigM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse); szene.overrideMaterial = this.mTief; g.setRenderTarget(this.sFig); g.clear(); g.render(szene, k); szene.overrideMaterial = null; }
  }
  spiegel(szene, kam, y) {
    if (y === null || !this.spiegelAn || kam.position.y < y + .05) { G.uSpK.value = 0; return; } const k = this.kSp, p = kam.getWorldPosition(V3()), z = V3(0, 0, -1).applyQuaternion(kam.getWorldQuaternion(new THREE.Quaternion())).add(p); k.position.set(p.x, 2 * y - p.y, p.z); k.up.set(0, 1, 0).applyQuaternion(kam.getWorldQuaternion(new THREE.Quaternion())); k.up.y *= -1; k.up.negate(); k.lookAt(z.x, 2 * y - z.y, z.z); k.near = kam.near; k.far = kam.far; k.updateMatrixWorld(); k.projectionMatrix.copy(kam.projectionMatrix); G.uSpM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    const e = new THREE.Plane().setFromNormalAndCoplanarPoint(V3(0, 1, 0), V3(0, y + .005, 0)).applyMatrix4(k.matrixWorldInverse), c = new THREE.Vector4(e.normal.x, e.normal.y, e.normal.z, e.constant), P = k.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    G.uSpK.value = 0; const alt = G.uKam.value.clone(); G.uKam.value.copy(k.position); G.uSpT.value = leer; const wy = G.uWasserY.value; G.uWasserY.value = -999; this.gl.setRenderTarget(this.sSp); this.gl.clear(); this.gl.render(szene, k); G.uKam.value.copy(alt); G.uSpT.value = this.sSp.texture; G.uSpK.value = 1; G.uSpY.value = y; G.uWasserY.value = wy;
  }
  /** Wuerfelkarte des Raums einmalig aufnehmen */
  wuerfel(szene, W, alt) { const z = alt || new THREE.WebGLCubeRenderTarget(96, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), k = new THREE.CubeCamera(.05, 40, z); k.position.copy(W.uRMit.value); const a = G.uKam.value.clone(), sp = G.uSpK.value, lf = G.uLatF.value.clone(), lg = G.uLatG.value.clone(); G.uSpK.value = 0; G.uKam.value.copy(k.position); G.uLatF.value.set(0, 0, 0); G.uLatG.value.set(0, 0, 0); W.uCubeK.value = 0; W.uCube.value = leerC; const fk = G.uFigK.value; G.uFigK.value = 0; k.update(this.gl, szene); G.uFigK.value = fk; W.uCube.value = z.texture; W.uCubeK.value = 1; G.uKam.value.copy(a); G.uSpK.value = sp; G.uLatF.value.copy(lf); G.uLatG.value.copy(lg); this.gl.setRenderTarget(null); return z; }
  zeichne(szene, kam) {
    const g = this.gl; kam.layers.enable(1); kam.layers.enable(2); G.uKam.value.copy(kam.position); g.setRenderTarget(this.haupt); g.clear(); g.render(szene, kam); this.zahlen = { aufrufe: g.info.render.calls, dreiecke: g.info.render.triangles };
    let q = this.haupt.texture, b = this.b, h = this.h; for (let i = 0; i < this.bl.length; i++) { this.mAb.uniforms.t.value = q; this.mAb.uniforms.p.value.set(1 / b, 1 / h); this.mAb.uniforms.ein.value = i === 0 ? 1 : 0; this.pass(this.mAb, this.bl[i]); q = this.bl[i].texture; b = this.bl[i].width; h = this.bl[i].height; }
    for (let i = this.bl.length - 1; i > 0; i--) { this.mAuf.uniforms.t.value = this.bl[i].texture; this.mAuf.uniforms.p.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); this.pass(this.mAuf, this.bl[i - 1]); }
    this.ende.t.value = this.haupt.texture; this.ende.tb.value = this.bl[0].texture; this.pass(this.mEnde, null); g.info.reset();
  }
}

// ---------------------------------------------------------------- Dampf, Rauch, Funken, Tropfen
const VS_TEIL = /* glsl */`in vec4 ton; in float gr; out vec4 vT; uniform float uHoehe; void main() { vT = ton; vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = ton.a <= 0. ? 0. : clamp(uHoehe * gr * projectionMatrix[1][1] / gl_Position.w, 1., 600.); }`;
const FS_TEIL = /* glsl */`in vec4 vT; out vec4 farbe; uniform float uHell; uniform sampler2D uWellen; uniform float uZeit; void main() { vec2 q = gl_PointCoord - .5; float d = length(q) * 2.; float n = texture(uWellen, q * .35 + vT.rg * 3. + uZeit * .02).b; float a = smoothstep(1., .1, d + n * .35) * vT.a; if (a < .004) discard; farbe = vec4(vT.rgb * uHell, a); }`;
export class Partikel {
  constructor(szene, n = 260) { this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.t = new Float32Array(n * 4); this.g = new Float32Array(n); this.d = Array.from({ length: n }, () => ({ l: 0 })); const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); B.setAttribute('ton', new THREE.BufferAttribute(this.t, 4)); B.setAttribute('gr', new THREE.BufferAttribute(this.g, 1)); this.o = new THREE.Points(B, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS_TEIL, fragmentShader: FS_TEIL, uniforms: { ...G, uHoehe: HOEHE, uHell: u(1) }, transparent: true, depthWrite: false })); this.o.frustumCulled = false; this.o.renderOrder = 11; this.o.layers.set(2); this.o.userData.ohneSchatten = true; szene.add(this.o); }
  neu(p, v, o) { const i = this.i = (this.i + 1) % this.n; this.p.set(p, i * 3); this.d[i] = { l: o.l, l0: o.l, v: [...v], f: o.f, a: o.a, g0: o.g, w: o.w ?? 0, s: o.s ?? 0 }; }
  wolke(p, n, o) { for (let i = 0; i < n; i++) { const r = () => Math.random() * 2 - 1; this.neu([p[0] + r() * (o.b ?? .05), p[1] + r() * (o.b ?? .05), p[2] + r() * (o.b ?? .05)], [(o.v?.[0] ?? 0) + r() * o.w0, (o.v?.[1] ?? 0) + r() * o.w0, (o.v?.[2] ?? 0) + r() * o.w0], o); } }
  tick(dt) { let da = false; for (let i = 0; i < this.n; i++) { const d = this.d[i]; if (d.l <= 0) { if (this.t[i * 4 + 3]) { this.t[i * 4 + 3] = 0; da = true; } continue; } da = true; d.l -= dt; const u = Math.max(0, d.l / d.l0); d.v[1] -= d.s * dt; for (let k = 0; k < 3; k++) this.p[i * 3 + k] += d.v[k] * dt; this.t.set(d.f, i * 4); this.t[i * 4 + 3] = d.a * Math.min(1, u * 1.6) * Math.min(1, (1 - u) * 8); this.g[i] = d.g0 + d.w * (1 - u); } this.o.visible = da; if (da) for (const k of ['position', 'ton', 'gr']) this.o.geometry.attributes[k].needsUpdate = true; }
}
/** Gegenstand als kleines Bild fuer das Inventar */
export function symbolbild(bild, g, W, n = 160) {
  const s = new THREE.Scene(), b = new THREE.Box3().setFromObject(g), m = b.getCenter(V3()), r = b.getSize(V3()).length() / 2, k = new THREE.PerspectiveCamera(26, 1, .01, 20), z = new THREE.WebGLRenderTarget(n * 2, n * 2, { type: THREE.HalfFloatType, samples: 4 }), a = new THREE.WebGLRenderTarget(n, n); k.position.copy(m).add(V3(.55, .8, .75).normalize().multiplyScalar(r / Math.sin(13 * Math.PI / 180) * .92)); k.lookAt(m); k.updateMatrixWorld(); s.add(g); g.updateMatrixWorld(true); const w = (r, g, b, h) => new THREE.Vector4(r, g, b, h); W.uSonde.value = [w(1.7, 1.2, .8, 0), w(.12, .16, .25, .3), w(1.6, 1.4, 1.2, .2), w(.1, .1, .1, 0), w(1.2, 1, .8, .1), w(.1, .12, .2, .3)];
  const alt = [G.uKam.value.clone(), G.uNebelD.value, G.uSpK.value, G.uFigK.value, G.uLatF.value.clone(), bild.ende.crt.value, bild.ende.schwarz.value, bild.ende.rot.value, bild.ende.korn.value, bild.ende.bel.value, G.uLatG.value.clone(), bild.ende.unscharf.value]; G.uKam.value.copy(k.position); G.uNebelD.value = 0; G.uSpK.value = 0; G.uFigK.value = 0; G.uLatF.value.set(0, 0, 0); G.uLatG.value.set(0, 0, 0); bild.gl.setRenderTarget(z); bild.gl.clear(); bild.gl.render(s, k); const e = bild.ende; e.crt.value = 0; e.schwarz.value = 0; e.rot.value = 0; e.korn.value = 0; e.unscharf.value = 0; e.bel.value = 1.7; e.t.value = z.texture; e.tb.value = leer2(); const px = new Uint8Array(n * n * 4); for (let i = 0; i < 3; i++) { bild.pass(bild.mEnde, a); bild.gl.readRenderTargetPixels(a, 0, 0, n, n, px); const H = []; for (let q = 0; q < px.length; q += 4) { const l = Math.max(px[q], px[q + 1], px[q + 2]); if (l > 5) H.push(l); } H.sort((a, b) => a - b); const h = H[H.length * .85 | 0] || 200; if (h > 165 && h < 225) break; e.bel.value = Math.min(16, Math.max(.6, e.bel.value * (195 / h) ** 1.5)); } bild.gl.setRenderTarget(null); [G.uNebelD.value, G.uSpK.value, G.uFigK.value] = alt.slice(1, 4); G.uKam.value.copy(alt[0]); G.uLatF.value.copy(alt[4]); G.uLatG.value.copy(alt[10]); [e.crt.value, e.schwarz.value, e.rot.value, e.korn.value, e.bel.value] = alt.slice(5, 10); e.unscharf.value = alt[11];
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const q = ((n - 1 - y) * n + i) * 4, t = (y * n + i) * 4, l = Math.max(px[q], px[q + 1], px[q + 2]); d.data[t] = px[q]; d.data[t + 1] = px[q + 1]; d.data[t + 2] = px[q + 2]; d.data[t + 3] = Math.min(255, l * 7); } x.putImageData(d, 0, 0); z.dispose(); a.dispose(); weg(g); return c.toDataURL();
}
const leer2 = (() => { let t; return () => { if (!t) { t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; } return t; }; })();
