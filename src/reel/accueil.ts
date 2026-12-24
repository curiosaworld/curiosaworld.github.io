import * as THREE from 'three';
import { passe, plein } from './matiere';
import { vers, type Fabrique } from './moteur';
import { image } from './peinture';

/* L'ouverture du livre : un vrai relief en 3D sort des pages, au-dessus d'une mer de nuages.
   Le relief et ses ombres sont calculés une seule fois au départ ; ensuite, la scène ne coûte presque rien.
   Unités : une page mesure 1,25 de large et 1,70 de haut ; x vers la droite, z vers le lecteur. */
const L = new THREE.Vector3(0.66, 0.46, -0.42).normalize();
const VOLCAN = [-0.6, -0.16] as const;
const commun = /* glsl */ `
uniform sampler2D uB; uniform float uT, uNuit;
vec4 B(vec2 q){ return texture2D(uB, q); }
float h1(float n){ n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const vec3 SO = vec3(${L.x.toFixed(4)}, ${L.y.toFixed(4)}, ${L.z.toFixed(4)});
vec3 soleil(){ return mix(vec3(2.55, 1.62, 0.95), vec3(0.42, 0.55, 0.82), uNuit); }
vec3 ambiante(float haut){ return mix(mix(vec3(0.20, 0.17, 0.18), vec3(0.32, 0.39, 0.55), haut), mix(vec3(0.020, 0.022, 0.034), vec3(0.050, 0.075, 0.135), haut), uNuit); }
vec3 brume(){ return mix(vec3(0.92, 0.66, 0.50), vec3(0.060, 0.085, 0.140), uNuit); }
`;

/** Altitude du monde (R), présence du monde sur la page (V), axe du volcan (B). */
const altitude = /* glsl */ `${commun} varying vec2 vUv;
float pyr(vec2 P, vec2 c, float d, float h){ vec2 q = P - c; q = mat2(0.92, 0.38, -0.38, 0.92) * q; float k = 1.0 - max(abs(q.x), abs(q.y)) / d; return k < 0.0 ? -1.0 : h * (k * 0.75 + 0.25 * floor(k * 22.0 + 0.5) / 22.0); }
void main(){ vec2 P = vec2((vUv.x - 0.5) * 2.5, (vUv.y - 0.5) * 1.7);
  float el = length(vec2(P.x / 1.14, (P.y + 0.05) / 0.74)) + (B(P * 0.21 + 0.3).r - 0.5) * 0.26 + (B(P * 0.9).r - 0.5) * 0.05, m = smoothstep(1.0, 0.86, el);
  float ch = smoothstep(-0.14, -0.46, P.y + 0.07 * sin(P.x * 3.4 + 0.6)); float r1 = B(P * 0.34 + vec2(0.18, 0.05)).b, r2 = B(P * 0.95 + 0.4).b, r3 = B(P * 2.7).b;
  float r0 = B(P * vec2(0.62, 0.85) + vec2(0.37, 0.12)).b, cr = exp(-pow((P.y + 0.50 - 0.05 * sin(P.x * 5.0)) / 0.17, 2.0)); float pic = 0.5 + 0.5 * cos((P.x - 0.70 + 0.10 * (r2 - 0.5)) * 9.5); float mo = ch * (0.07 * r1 + cr * (0.05 + 0.17 * smoothstep(0.38, 0.88, r0) + 0.17 * pic * pic) + 0.12 * r2 * r2 + 0.045 * r3 * r3); mo *= smoothstep(1.02, 0.70, abs(P.x));
  float w = mix(0.060, 0.400, smoothstep(-0.44, 0.42, P.y)), ax = 0.05 + 0.10 * sin(P.y * 4.2 + 0.5), ba = smoothstep(w + 0.09, w - 0.05, abs(P.x - ax) + (B(P * 0.55 + 0.6).r - 0.5) * 0.20);
  float te = 0.026 + 0.060 * B(P * 0.45 + 0.1).r + 0.030 * r2 * smoothstep(0.4, -0.2, P.y); te += smoothstep(0.42, 0.62, P.x) * 0.028 * B(vec2(P.x * 0.55 + P.y * 0.9, P.y * 0.28 - P.x * 0.12)).b; float h = mix(te, -0.075, ba);
  { float d = length((P - vec2(0.02, 0.30)) / vec2(0.085, 0.055)) + (B(P * 1.1).r - 0.5) * 0.9; h = max(h, 0.050 * smoothstep(1.0, 0.1, d) - 0.02 * step(1.0, d) + min(h, 0.0) * step(1.0, d)); }
  h += mo * (1.0 - 0.8 * ba);
  vec2 v = P - vec2(${VOLCAN[0].toFixed(2)}, ${VOLCAN[1].toFixed(2)}); float d = length(v), an = atan(v.y, v.x); float co = 0.43 * pow(max(1.0 - d / 0.42, 0.0), 1.85); co += 0.030 * (B(vec2(an * 0.32, d * 0.35)).b - 0.45) * smoothstep(0.02, 0.10, d) * smoothstep(0.42, 0.15, d); co = min(co, 0.345 + 0.012 * sin(an * 3.0)) - 0.075 * smoothstep(0.046, 0.022, d); if (d < 0.40) h = max(h, co + 0.02 * smoothstep(0.40, 0.34, d) - 0.02 * smoothstep(0.34, 0.40, d));
  float s = max(pyr(P, vec2(0.70, 0.02), 0.125, 0.165), max(pyr(P, vec2(0.90, -0.11), 0.105, 0.140), pyr(P, vec2(0.60, 0.20), 0.062, 0.080))); if (s > 0.0) h = max(h, 0.045 + s);
  gl_FragColor = vec4(h, m, s, 1.0); }`;

/** Hauteur finale (R), ombre portée (V), lumière du ciel (B), présence du monde (A). */
const ombres = /* glsl */ `${commun} uniform sampler2D uH; varying vec2 vUv;
float page(float x){ x = abs(x); return 0.050 * (1.0 - exp(-x * 10.0)) - 0.040 * x * x; }
float y(vec2 u){ vec4 a = texture2D(uH, u); return mix(page((u.x - 0.5) * 2.5), max(a.r, 0.0) + 0.030, a.g); }
void main(){ float h = y(vUv), o = 1.0, ao = 0.0; vec2 d = vec2(SO.x / 2.5, SO.z / 1.7);
  for (int i = 1; i < 56; i++) { float t = float(i) * 0.015; o = min(o, 0.5 + 0.5 * (h + SO.y * t - y(vUv + d * t)) / (0.005 + t * 0.030)); }
  for (int i = 0; i < 20; i++) { float a = float(i) * 2.399, r = 0.010 + 0.0055 * float(i); ao += clamp((y(vUv + vec2(cos(a) / 2.5, sin(a) / 1.7) * r) - h) / r, 0.0, 1.4); }
  gl_FragColor = vec4(h, clamp(o, 0.0, 1.0), clamp(1.0 - ao / 15.0, 0.12, 1.0), texture2D(uH, vUv).g); }`;

const terrain = /* glsl */ `${commun} uniform sampler2D uH, uO; uniform vec3 uCam; varying vec2 vU; varying vec3 vP;
void main(){ vec4 a = texture2D(uH, vU), o = texture2D(uO, vU); vec2 P = vP.xz; float m = a.g, h = a.r; vec3 V = normalize(uCam - vP);
  vec2 e = vec2(1.0 / 1024.0, 1.0 / 704.0); vec3 n = normalize(vec3((texture2D(uO, vU - vec2(e.x, 0.0)).r - texture2D(uO, vU + vec2(e.x, 0.0)).r) / (2.0 * e.x * 2.5), 1.0, (texture2D(uO, vU - vec2(0.0, e.y)).r - texture2D(uO, vU + vec2(0.0, e.y)).r) / (2.0 * e.y * 1.7)));
  vec3 S = soleil();
  // Le papier : fibres, lignes de texte, courbes de niveau gravées qui annoncent le relief
  float fi = B(P * 1.3).a, ta = B(P * 0.33 + 0.2).r; vec3 pa = vec3(0.80, 0.70, 0.52) * (0.86 + 0.16 * fi) * (0.90 + 0.16 * ta); pa *= 1.0 - 0.55 * exp(-abs(P.x) * 26.0); pa *= 1.0 - 0.18 * smoothstep(1.0, 1.25, abs(P.x)) - 0.12 * smoothstep(0.70, 0.85, abs(P.y));
  { float li = P.y * 27.0, id = floor(li), f = fract(li); float mot = B(vec2(P.x * 0.9 + id * 0.137, id * 0.0731)).a, le = step(0.42, fract(P.x * 88.0 + h1(id) * 5.0)); float marge = smoothstep(0.105, 0.110, abs(P.x)) * smoothstep(1.140, 1.135, abs(P.x)) * smoothstep(0.765, 0.760, abs(P.y)); float encre = smoothstep(0.30, 0.38, f) * smoothstep(0.66, 0.58, f) * smoothstep(0.36, 0.42, mot) * (0.55 + 0.45 * le); pa = mix(pa, vec3(0.115, 0.075, 0.050), encre * marge * 0.62 * smoothstep(0.02, 0.0, m)); }
  { float el = length(vec2(P.x / 1.14, (P.y + 0.05) / 0.74)) + (B(P * 0.21 + 0.3).r - 0.5) * 0.26 + (B(P * 0.9).r - 0.5) * 0.05; float zo = smoothstep(1.13, 1.02, el); pa = mix(pa, vec3(0.80, 0.70, 0.52) * 0.95, zo * 0.9); float c = abs(fract(el * 46.0) - 0.5), g = fwidth(el * 46.0); pa = mix(pa, vec3(0.20, 0.115, 0.065), smoothstep(0.10 + g, 0.10, c) * zo * 0.62); }
  float al = o.g, ci = o.b; vec3 np = normalize(vec3((P.x > 0.0 ? 1.0 : -1.0) * -0.10, 1.0, 0.0)); vec3 papier = pa * (S * max(dot(np, SO), 0.0) * al * 0.95 + ambiante(1.0) * ci * 1.35);
  if (m < 0.004) { gl_FragColor = vec4(papier, 1.0); return; }
  vec3 c; float feu = 0.0; vec2 v = P - vec2(${VOLCAN[0].toFixed(2)}, ${VOLCAN[1].toFixed(2)}); float dv = length(v), vo = smoothstep(0.40, 0.24, dv + (B(P * 0.8).r - 0.5) * 0.18);
  if (h > 0.0) {
    float d1 = B(P * 3.1).b, d2 = B(P * 9.0 + 0.3).a, g1 = B(P * 1.1 + 0.5).g; vec3 b = vec3(B(P * 9.0 + vec2(0.006, 0.0)).b - B(P * 9.0 - vec2(0.006, 0.0)).b, 0.0, B(P * 9.0 + vec2(0.0, 0.006)).b - B(P * 9.0 - vec2(0.0, 0.006)).b); float ro = smoothstep(0.90, 0.62, n.y); vec3 N = normalize(n - b * (0.25 + 0.75 * ro));
    vec3 he = mix(vec3(0.070, 0.115, 0.028), vec3(0.170, 0.180, 0.050), d1) * (0.70 + 0.55 * d2), sa = mix(vec3(0.56, 0.39, 0.21), vec3(0.72, 0.53, 0.31), d1), pi = mix(vec3(0.115, 0.105, 0.105), vec3(0.265, 0.235, 0.215), d1) * (0.65 + 0.6 * d2);
    c = mix(he, sa, max(smoothstep(0.40, 0.56, P.x + (g1 - 0.5) * 0.30) * smoothstep(-0.36, -0.18, P.y), smoothstep(0.016, 0.004, h))); c = mix(c, pi, ro * smoothstep(0.04, 0.10, h)); c = mix(c, pi * 1.1, smoothstep(0.13, 0.20, h));
    float ne = smoothstep(0.185, 0.255, h + (d1 - 0.5) * 0.10) * smoothstep(0.30, 0.62, n.y + 0.22 * d2); c = mix(c, vec3(0.88, 0.91, 0.96), ne * (1.0 - vo)); c = mix(c, mix(vec3(0.050, 0.043, 0.043), vec3(0.135, 0.095, 0.080), d1) * (0.6 + 0.6 * d2), vo * smoothstep(0.03, 0.09, h));
    if (a.b > 0.0) { float as = fract(h * 118.0); c = vec3(0.70, 0.52, 0.32) * (0.72 + 0.35 * d2) * (0.80 + 0.25 * step(0.25, as)); N = n; }
    float dif = max(dot(N, SO), 0.0) * al; c *= S * dif * 1.25 + ambiante(0.5 + 0.5 * n.y) * ci * 1.5 + S * 0.05 * max(dot(n, vec3(-SO.x, 0.3, -SO.z)), 0.0);
    // Coulées de lave et lueur du cratère
    float an = atan(v.y, v.x), si = B(vec2(an * 0.55 + 0.05 * sin(dv * 24.0), dv * 0.30 + 0.2)).b, co = smoothstep(0.68, 0.84, si + 0.10 * sin(an * 2.0 - 1.0)) * smoothstep(0.32, 0.10, dv) * smoothstep(0.03, 0.05, dv); co *= 0.65 + 0.55 * B(vec2(an * 1.5, dv * 1.6 - uT * 0.018)).b; feu = co * vo + smoothstep(0.050, 0.020, dv) * (0.9 + 0.2 * sin(uT * 1.7));
    c += (vec3(3.4, 0.62, 0.07) * smoothstep(0.05, 0.9, feu) + vec3(1.2, 0.85, 0.25) * smoothstep(0.55, 1.1, feu)) * mix(0.80, 1.0, uNuit) + vec3(1.0, 0.20, 0.03) * exp(-dv * 13.0) * mix(0.05, 0.16, uNuit);
    // Les lampes des villages, au bord de l'eau
    { vec2 q = P * 74.0, i = floor(q); float r = h2(i), vi = smoothstep(0.17, 0.05, length((P - vec2(0.45, -0.08)) / vec2(1.0, 0.8))) + smoothstep(0.11, 0.03, length(P - vec2(-0.36, 0.22))) + smoothstep(0.035, 0.012, length(P - vec2(0.02, 0.30))); vec2 k = fract(q) - 0.3 - 0.4 * vec2(h2(i + 3.0), h2(i + 7.0)); c += vec3(1.0, 0.55, 0.20) * exp(-dot(k, k) * 26.0) * step(1.0 - 0.55 * vi, r) * step(a.b, 0.0) * mix(0.25, 2.4, uNuit); c += vec3(1.0, 0.50, 0.18) * vi * 0.035 * uNuit; }
  } else {
    // La mer : houle, fond clair près des côtes, écume, chemin de lumière
    vec2 q = P * vec2(1.0, 1.25); float t = uT; vec2 g = vec2(0.0); for (int k = 0; k < 3; k++) { float K = float(k), f = 1.7 + K * 2.6; vec2 s = q * f + vec2(t * (0.010 + K * 0.006), t * (0.014 - K * 0.017)) + K * 0.37; float z = B(s).r; g += vec2(B(s + vec2(0.012, 0.0)).r - z, B(s + vec2(0.0, 0.012)).r - z) * (1.35 - K * 0.30); }
    vec3 N = normalize(vec3(-g.x, 0.34, -g.y)); float fr = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 4.0), pr = smoothstep(0.0, -0.055, h);
    vec3 fo = mix(vec3(0.10, 0.36, 0.34), vec3(0.010, 0.070, 0.115), pr) * (S * 0.42 + ambiante(1.0) * 0.9), cie = mix(mix(vec3(0.90, 0.62, 0.46), vec3(0.24, 0.38, 0.62), clamp(reflect(-V, N).y * 1.5, 0.0, 1.0)), vec3(0.045, 0.070, 0.125), uNuit); c = mix(fo, cie, fr * 0.85);
    float sp = max(dot(N, normalize(SO + V)), 0.0); c += S * (pow(sp, 260.0) * 3.2 + pow(sp, 34.0) * 0.20 + uNuit * pow(sp, 14.0) * 0.30) * (0.35 + 0.65 * al); float ec = smoothstep(0.55, 0.85, B(P * 3.4 + vec2(0.0, t * 0.012)).g + 0.30 * smoothstep(-0.016, 0.0, h + 0.004 * sin(t * 0.9 + P.x * 30.0))) * smoothstep(-0.020, -0.002, h); c = mix(c, vec3(0.92, 0.94, 0.95) * (S * 0.5 + ambiante(1.0)), ec * 0.85);
  }
  c = mix(c, brume(), smoothstep(-0.10, -0.95, P.y) * mix(0.42, 0.34, uNuit) * smoothstep(0.36, 0.02, h)); gl_FragColor = vec4(mix(papier, c, smoothstep(0.02, 0.45, m + (B(P * 1.9).b - 0.55) * 0.45 * (1.0 - m))), 1.0); }`;

const fond = /* glsl */ `${commun} uniform sampler2D uLu, uVo; uniform vec4 uCadre; uniform vec3 uLune; uniform float uA, uHz; uniform vec2 uGl; varying vec2 vUv;
float nu(vec2 q){ vec2 w = (B(q * 0.6 + 0.3).rb - 0.5) * 0.06; return textureLod(uB, q + w, 2.0).g * 0.62 + textureLod(uB, q * 2.1 + w + 0.2, 1.5).g * 0.27 + textureLod(uB, q * 4.6 + 0.5, 1.0).g * 0.13; }
void main(){ vec2 f = vUv * uCadre.zw + uCadre.xy, p = vec2((f.x - 0.5) * uA, f.y) + uGl; float hz = uHz + uGl.y, h = clamp((p.y - hz) / (1.0 - hz), 0.0, 1.0); vec2 lu = vec2((uLune.x - 0.5) * uA, uLune.y) + uGl * 0.9; float dl = length(p - lu);
  vec3 jo = mix(vec3(1.00, 0.62, 0.40), vec3(0.52, 0.40, 0.50), smoothstep(0.0, 0.30, h)); jo = mix(jo, vec3(0.110, 0.165, 0.315), smoothstep(0.16, 0.52, h)); jo = mix(jo, vec3(0.040, 0.075, 0.175), smoothstep(0.45, 1.0, h));
  vec3 nui = mix(vec3(0.052, 0.072, 0.125), vec3(0.0060, 0.0090, 0.0240), smoothstep(0.0, 0.62, h)); vec3 c = mix(jo, nui, uNuit); vec2 so = vec2(uA * 0.40, hz + 0.02); c += (1.0 - uNuit) * vec3(1.0, 0.50, 0.20) * exp(-length((p - so) * vec2(0.6, 1.5)) * 4.5) * 0.85;
  // Étoiles et Voie lactée
  { float vis = mix(0.10 * smoothstep(0.45, 1.0, h), smoothstep(0.02, 0.35, h), uNuit); vec3 s = vec3(0.0); for (int k = 0; k < 3; k++) { float e = k == 0 ? 11.0 : k == 1 ? 26.0 : 58.0; vec2 q = p * e + float(k) * 7.3, i = floor(q); float r = h2(i + float(k) * 17.0); vec2 o = vec2(h2(i + 3.1), h2(i + 9.7)) * 0.6 + 0.2; float d = length((fract(q) - o) / e) * 620.0; s += pow(r, k == 0 ? 6.0 : 11.0) * (k == 0 ? 1.5 : 0.8) * exp(-d * d * 1.3) * mix(vec3(0.65, 0.78, 1.1), vec3(1.1, 0.82, 0.58), h2(i + 5.0)) * (0.8 + 0.2 * sin(uT * 1.8 + r * 90.0)); }
    vec2 v = mat2(0.80, -0.60, 0.60, 0.80) * (p - vec2(-0.30, 0.80)); float ba = exp(-v.y * v.y * 34.0), g = B(v * 0.62 + 0.2).g * 0.6 + B(v * 1.7).g * 0.4, fe = smoothstep(0.42, 0.70, B(v * vec2(0.6, 1.2) + 0.6).g + 0.16 * exp(-v.y * v.y * 420.0)); s += ba * g * g * (1.0 - 0.75 * fe) * vec3(0.105, 0.110, 0.165) + pow(ba * g, 3.0) * vec3(0.20, 0.12, 0.08) * (1.0 - fe); c += s * vis; }
  // La Lune : la vraie face visible
  { float R = uLune.z; vec2 q = (p - lu) / R; vec3 t = texture2D(uLu, q * 0.494 + 0.5).rgb; float pl = mix(0.55, 1.0, uNuit); vec3 k = mix(jo + pow(t, vec3(1.1)) * vec3(4.4, 3.9, 3.5), pow(t, vec3(1.25)) * vec3(5.6, 5.7, 5.8) + 0.04, uNuit); c += vec3(0.55, 0.66, 0.90) * uNuit * (0.30 * exp(-max(dl - R, 0.0) * 13.0) + 0.10 * exp(-max(dl - R, 0.0) * 3.4)); c = mix(c, k, smoothstep(R + 0.0012, R - 0.0012, dl) * max(pl, 0.9)); }
  // Cirrus
  { float n = B(vec2(p.x * 0.20 + uT * 0.0006, p.y * 0.95)).r + B(vec2(p.x * 0.62 + uT * 0.0010, p.y * 2.3) + 0.4).r * 0.42, a = smoothstep(0.70, 1.10, n) * smoothstep(0.02, 0.18, h) * smoothstep(0.85, 0.40, h); c = mix(c, mix(vec3(1.0, 0.66, 0.52), vec3(0.085, 0.110, 0.170) * (0.7 + 2.0 * exp(-dl * 4.0)), uNuit), a * mix(0.55, 0.40, uNuit)); }
  // La mer de nuages, jusqu'à l'horizon
  if (p.y < hz + 0.03) { float z = max(hz - p.y, 0.0), pr = 1.0 / (0.035 + z); vec2 u = vec2(p.x * pr * 0.125, pr * 0.062 + uT * 0.0016), s = vec2(0.020, -0.026) * (0.35 + 0.9 * exp(-z * 3.0)); float n = nu(u), k = nu(u + s); float re = clamp(0.46 + (n - k) * 4.4, 0.0, 1.3); vec3 a = mix(vec3(0.50, 0.42, 0.50), vec3(0.018, 0.026, 0.050), uNuit), b = mix(vec3(1.08, 0.80, 0.64), vec3(0.120, 0.155, 0.235), uNuit); vec3 w = mix(a, b, re * (0.45 + 0.75 * n)); w = mix(w, mix(vec3(1.00, 0.68, 0.48), vec3(0.060, 0.082, 0.138), uNuit), exp(-z * 11.0) * 0.85); w = mix(w, mix(vec3(0.93, 0.88, 0.82), vec3(0.014, 0.013, 0.014), uNuit), smoothstep(0.16, 0.42, z) * 0.75); c = mix(c, w, smoothstep(0.004, -0.012, p.y - hz - 0.020 * (nu(vec2(p.x * 0.42 + uT * 0.0008, 0.3)) - 0.45))); }
  gl_FragColor = vec4(c, 1.0); }`;

/** Nuages et panache : des voiles tournés vers le lecteur. */
const nuage = /* glsl */ `${commun} uniform vec4 uG; varying vec2 vUv;
float dens(vec2 q){ vec2 u = vec2(q.x * uG.y, q.y * uG.y * uG.z) + uG.x + vec2(uT * 0.0016, 0.0); float n = textureLod(uB, u, 1.5).g * 0.60 + textureLod(uB, u * 2.3 + 0.2, 1.0).g * 0.28 + textureLod(uB, u * 5.1, 0.5).g * 0.14; vec2 e = q * 2.0 - 1.0; e.y *= e.y < 0.0 ? 1.5 : 1.0; return n - 0.28 - dot(e, e) * 0.62; }
void main(){ float d = dens(vUv); if (d <= 0.0) discard; float o = clamp(0.55 + (d - dens(vUv + vec2(0.055, 0.075))) * 3.0, 0.05, 1.25); vec3 c = mix(mix(vec3(0.46, 0.40, 0.47), vec3(1.25, 0.96, 0.78), o), mix(vec3(0.030, 0.042, 0.075), vec3(0.200, 0.250, 0.350), o), uNuit); gl_FragColor = vec4(c, smoothstep(0.0, 0.26, d) * uG.w); }`;
const panache = /* glsl */ `${commun} varying vec2 vUv;
float dens(vec2 q){ float y = q.y, x = q.x - 0.30 - 0.34 * y * y - 0.03 * sin(y * 7.0 - uT * 0.25) * y, w = 0.030 + 0.20 * pow(y, 0.85); vec2 u = vec2(x * 1.15, y * 1.05 - uT * 0.020 - y * y * 0.25); float n = textureLod(uB, u * 0.80, 1.5).g * 0.58 + textureLod(uB, u * 2.0 + 0.3, 1.0).g * 0.30 + textureLod(uB, u * 4.6, 0.5).g * 0.15; return n - 0.16 - pow(abs(x) / w, 2.0) * 0.40 - smoothstep(0.45, 1.0, y) * 0.55; }
void main(){ float d = dens(vUv); if (d <= 0.0) discard; float o = clamp(0.50 + (d - dens(vUv + vec2(0.040, 0.030))) * 3.4, 0.0, 1.2), y = vUv.y; vec3 c = mix(mix(vec3(0.20, 0.17, 0.20), vec3(0.98, 0.72, 0.56), o), mix(vec3(0.022, 0.026, 0.042), vec3(0.150, 0.180, 0.250), o), uNuit); c += vec3(1.6, 0.36, 0.06) * exp(-y * 9.0) * (0.7 + 0.5 * d) * mix(0.7, 1.0, uNuit); gl_FragColor = vec4(c, smoothstep(0.0, 0.20, d) * 0.92 * smoothstep(1.0, 0.6, y)); }`;

/** Objets simples (tranches, reliure, voilier, arbres, oiseaux). */
const objet = (sommet = '', matiere = '', attributs = '') => ({
  vertexShader: `${commun} uniform sampler2D uO, uH; varying vec3 vN, vQ, vC; varying vec2 vUv; attribute vec3 teinte; ${attributs}
    void main(){ vec3 q = position, n = normal; vUv = uv; vC = teinte; ${sommet} vN = normalize(mat3(modelMatrix) * n); vec4 p = modelMatrix * vec4(q, 1.0); vQ = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `${commun} varying vec3 vN, vQ, vC; varying vec2 vUv;
    void main(){ vec3 N = normalize(gl_FrontFacing ? vN : -vN), c = vC; float br = 0.0; ${matiere} vec3 S = soleil(); c = c * (S * (max(dot(N, SO), 0.0) + 0.16 * max(dot(-N, SO), 0.0)) + ambiante(0.5 + 0.5 * N.y) * 1.3) + br * S * pow(max(dot(N, normalize(SO + vec3(0.0, 0.3, 1.0))), 0.0), 40.0); gl_FragColor = vec4(c, 1.0); }`,
});

const fabrique: Fabrique = ({ rendu, bruit, niveau, nuit, descente }) => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  const uT = { value: 0 }, uNuit = { value: 0 }, uB = { value: bruit }, base = { uT, uNuit, uB };
  const vide = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t as THREE.Texture; };
  const carte = () => new THREE.WebGLRenderTarget(1024, 704, { type: THREE.HalfFloatType, depthBuffer: false });
  const cH = carte(), cO = carte(), uH = { value: cH.texture }, uO = { value: cO.texture };
  for (const [frag, cible] of [[altitude, cH], [ombres, cO]] as const) { const mat = new THREE.ShaderMaterial({ vertexShader: plein, fragmentShader: frag, uniforms: { ...base, uH } }); passe(rendu, mat, cible); mat.dispose(); }

  // Le décor du fond
  const uF = { ...base, uLu: { value: vide() }, uVo: { value: vide() }, uCadre: { value: new THREE.Vector4(0, 0, 1, 1) }, uLune: { value: new THREE.Vector3(0.8, 0.74, 0.06) }, uA: { value: 16 / 9 }, uHz: { value: 0.4 }, uGl: { value: new THREE.Vector2() } };
  const ciel = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: plein, fragmentShader: fond, uniforms: uF, depthTest: false, depthWrite: false }));
  ciel.frustumCulled = false; ciel.renderOrder = -10; scene.add(ciel);

  // Le livre
  const livre = new THREE.Group(); scene.add(livre);
  const seg = niveau === 'haut' ? [460, 312] : [300, 204], plaine = new THREE.PlaneGeometry(2.5, 1.7, seg[0], seg[1]);
  const monde = new THREE.Mesh(plaine, new THREE.ShaderMaterial({ uniforms: { ...base, uH, uO, uCam: { value: camera.position } }, fragmentShader: terrain,
    vertexShader: 'uniform sampler2D uO; varying vec2 vU; varying vec3 vP; void main(){ vU = vec2(uv.x, 1.0 - uv.y); vec4 p = modelMatrix * vec4(position.x, textureLod(uO, vU, 0.0).r, -position.y, 1.0); vP = vec3(position.x, p.y, -position.y); gl_Position = projectionMatrix * viewMatrix * p; }' }));
  monde.frustumCulled = false; livre.add(monde);
  const page = (x: number) => { const a = Math.abs(x); return 0.05 * (1 - Math.exp(-a * 10)) - 0.04 * a * a; };
  const teindre = (g: THREE.BufferGeometry, r: number, v: number, b: number) => { const n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([r, v, b], i * 3); g.setAttribute('teinte', new THREE.BufferAttribute(a, 3)); return g; };
  const chose = (g: THREE.BufferGeometry, o: ReturnType<typeof objet>, u: Record<string, THREE.IUniform> = {}) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...o, uniforms: { ...base, uH, uO, ...u }, side: THREE.DoubleSide })); m.frustumCulled = false; return m; };
  // Tranche des pages : une bande qui suit la courbe du papier, sur tout le tour
  { const N = 60, pos: number[] = [], nor: number[] = [], uv: number[] = [], ind: number[] = [], BAS = -0.115;
    const bande = (pts: [number, number][], n: [number, number, number]) => { const d = pos.length / 3; pts.forEach(([x, z], i) => { pos.push(x, page(x), z, x, BAS, z); nor.push(...n, ...n); uv.push(i / 8, 1, i / 8, 0); if (i) { const k = d + i * 2; ind.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); };
    bande(Array.from({ length: N + 1 }, (_, i) => [-1.25 + (2.5 * i) / N, 0.85]), [0, 0.1, 1]); bande([[-1.25, -0.85], [-1.25, 0.85]], [-1, 0.1, 0]); bande([[1.25, -0.85], [1.25, 0.85]], [1, 0.1, 0]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind);
    livre.add(chose(teindre(g, 0.78, 0.67, 0.49), objet('', 'float li = B(vec2(vQ.x * 0.12 + vQ.z * 0.1, vUv.y * 1.7)).b * 0.6 + B(vec2(vQ.x * 0.3, vUv.y * 4.6)).a * 0.6; c *= 0.42 + 0.75 * li; c *= 0.45 + 0.65 * smoothstep(0.0, 0.35, vUv.y); c *= 1.0 - 0.7 * exp(-abs(vQ.x) * 40.0);'))); }
  // Reliure de cuir et filet doré
  { const cuir = objet('', 'float g = B(vQ.xz * 2.6 + vQ.y).g, k = B(vQ.xz * 7.0).a; c *= 0.70 + 0.5 * g; br = 0.10 + 0.2 * k; float d = max(abs(vQ.x) - 1.285, abs(vQ.z) - 0.885); float w = fwidth(d), o = smoothstep(0.005 + w, 0.004, abs(d + 0.013)) * step(0.5, N.y); c = mix(c, vec3(0.75, 0.50, 0.18), o); br = mix(br, 0.6, o);');
    for (const s of [-1, 1]) { const m = chose(teindre(new THREE.BoxGeometry(1.30, 0.026, 1.79), 0.185, 0.030, 0.026), cuir); m.position.set(s * 0.665, -0.128, 0); livre.add(m); }
    const dos = chose(teindre(new THREE.CylinderGeometry(0.05, 0.05, 1.79, 20, 1), 0.24, 0.035, 0.030), cuir); dos.rotation.x = Math.PI / 2; dos.position.set(0, -0.118, 0); dos.scale.set(1, 1, 0.5); livre.add(dos); }
  // Le signet de soie, qui flotte
  { const g = new THREE.PlaneGeometry(0.036, 0.62, 2, 40); g.translate(0, -0.31, 0); livre.add(chose(teindre(g, 0.62, 0.07, 0.05), objet('float s = -position.y; float w = smoothstep(0.06, 0.62, s); q = vec3(position.x + 0.06 * sin(s * 5.0 + 0.5) * w + 0.022 * sin(uT * 0.9 + s * 6.0) * w, 0.006 - s * 0.16 - 0.62 * max(s - 0.12, 0.0), 0.80 + min(s, 0.12) * 0.75 + 0.10 * w + 0.03 * sin(uT * 1.2 - s * 7.0) * w); n = normalize(vec3(0.3 * cos(s * 5.0), 0.7, 0.8 + 0.5 * cos(uT * 1.2 - s * 7.0) * w));', 'br = 0.25; c *= 0.8 + 0.3 * abs(vUv.x - 0.5);'))); }
  // La forêt : chaque arbre trouve seul sa hauteur, et disparaît s'il tombe dans l'eau ou sur la neige
  { const n = niveau === 'haut' ? 2600 : 1400, a = new THREE.ConeGeometry(0.0085, 0.030, 6, 1); a.translate(0, 0.015, 0); const g = new THREE.InstancedBufferGeometry(); g.index = a.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, a.getAttribute(k)); teindre(g, 0.040, 0.075, 0.022);
    const o = new Float32Array(n * 4); let s = 5; const al = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) o.set([al() * 2.2 - 1.1, al() * 1.3 - 0.75, al(), al()], i * 4); g.setAttribute('pose', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    livre.add(chose(g, objet(`vec2 u = vec2(pose.x / 2.5 + 0.5, pose.y / 1.7 + 0.5); vec4 a = textureLod(uH, u, 0.0), o = textureLod(uO, u, 0.0); float bois = textureLod(uB, pose.xy * 0.62 + 0.5, 2.0).g; float ok = step(0.010, a.r) * step(a.r, 0.150 + 0.03 * pose.z) * step(0.96, a.g) * step(a.b, 0.0) * step(0.47, bois + 0.10 * pose.w) * step(pose.x, 0.42 - 0.1 * pose.z) * step(0.20, distance(pose.xy, vec2(${VOLCAN[0]}, ${VOLCAN[1]}))); q = q * (0.65 + 0.75 * pose.z) * ok; q += vec3(pose.x, o.r - 0.002, pose.y); vC *= (0.6 + 0.8 * pose.w) * (0.35 + 0.65 * o.g) * mix(0.7, 1.0, uv.y);`, '', 'attribute vec4 pose;'))); }
  // Le voilier
  const bateau = new THREE.Group(); { const o = objet('', 'br = 0.05;'), oo = (g: THREE.BufferGeometry, r: number, v: number, b: number) => { const m = chose(teindre(g, r, v, b), o); bateau.add(m); return m; };
    const co = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); co.scale(0.062, 0.022, 0.017); oo(co, 0.21, 0.10, 0.05).position.y = 0.014; const po = new THREE.CircleGeometry(1, 24); po.rotateX(-Math.PI / 2); po.scale(0.062, 1, 0.017); oo(po, 0.42, 0.28, 0.16).position.y = 0.014;
    for (const [x, h] of [[-0.024, 0.085], [0.016, 0.105]]) { const m = new THREE.CylinderGeometry(0.0010, 0.0016, h, 6); m.translate(x, 0.014 + h / 2, 0); oo(m, 0.25, 0.15, 0.08); for (let k = 0; k < 2; k++) { const l = (k ? 0.026 : 0.036) * (h / 0.1), ht = h * 0.40, v = new THREE.PlaneGeometry(l, ht, 6, 6), p = v.getAttribute('position'); for (let i = 0; i < p.count; i++) { const a = p.getX(i) / l, b = p.getY(i) / ht; p.setZ(i, 0.012 * (1 - 4 * a * a) * (0.6 + 0.4 * (0.5 - b))); } v.computeVertexNormals(); v.rotateY(0.55); v.translate(x, 0.032 + ht * (0.5 + k * 1.08), 0); oo(v, 0.92, 0.84, 0.70); } }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0.018, 0.108, 0, 0.074, 0.020, 0, 0.024, 0.026, 0.006], 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); f.computeVertexNormals(); oo(f, 0.90, 0.81, 0.66); bateau.scale.setScalar(1.25); livre.add(bateau); }
  // Des oiseaux s'échappent des pages
  { const n = 16, a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.010, 0, 0, -0.012, 0.018, 0, -0.003, 0.018, 0, -0.003, 0, 0, -0.012, 0.040, 0, -0.012, 0, 0, 0.010, -0.018, 0, -0.003, 0, 0, -0.012, -0.018, 0, -0.003, -0.040, 0, -0.012, 0, 0, -0.012], 3)); a.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 12 }, () => [0, 1, 0]).flat(), 3)); a.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2));
    const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, a.getAttribute(k)); teindre(g, 0.72, 0.66, 0.56); const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, r = Math.ceil(i / 2); o.set([s * r * 0.050 + 0.012 * Math.sin(i * 5), -r * 0.040 + 0.010 * Math.cos(i * 3), i * 0.71, 0.75 + 0.4 * ((i * 7) % 5) / 5], i * 4); } g.setAttribute('pose', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    livre.add(chose(g, objet('float b = sin(uT * 7.0 + pose.z * 5.0) * (0.55 + 0.45 * sin(uT * 0.7 + pose.z)); q *= pose.w * 1.35; q.y += abs(position.x) * b * 0.75; n = normalize(vec3(-sign(position.x) * b * 0.7, 1.0, 0.0)); float k = uT * 0.10 - 0.6; vec3 c0 = vec3(0.10 + 0.62 * cos(k), 0.62 + 0.10 * sin(k * 1.7), 0.18 + 0.38 * sin(k)); float an = atan(cos(k) * 0.38, -sin(k) * 0.62); vec3 d = vec3(pose.x, 0.012 * sin(uT * 0.8 + pose.z), pose.y) + q; float ca = cos(an - 1.5708), sa = sin(an - 1.5708); q = c0 + vec3(d.x * ca + d.z * sa, d.y, d.x * sa - d.z * ca);', '', 'attribute vec4 pose;'))); }
  // Nuages accrochés au relief, panache, et brume au premier plan
  const voile = (frag: string, l: number, h: number, x: number, y: number, z: number, uG: number[] = []) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: frag, uniforms: { ...base, uG: { value: new THREE.Vector4(...uG) } }, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.renderOrder = Math.round(z * 10) + 20; livre.add(m); return m; };
  const nuages = [voile(nuage, 0.95, 0.24, 0.30, 0.40, -0.44, [0.13, 0.42, 0.42, 0.85]), voile(nuage, 0.70, 0.17, -0.10, 0.31, -0.30, [0.57, 0.36, 0.40, 0.70]), voile(nuage, 0.60, 0.15, 0.86, 0.36, -0.28, [0.81, 0.32, 0.42, 0.75]), voile(nuage, 0.62, 0.15, -1.02, 0.27, -0.10, [0.35, 0.34, 0.42, 0.75])];
  voile(panache, 0.86, 0.60, VOLCAN[0] + 0.172, 0.345 + 0.285, VOLCAN[1] - 0.01);
  voile(nuage, 1.9, 0.44, -1.30, -0.17, 0.98, [0.21, 0.62, 0.40, 0.95]); voile(nuage, 1.8, 0.40, 1.38, -0.18, 1.02, [0.66, 0.60, 0.40, 0.92]); voile(nuage, 1.5, 0.26, 0.25, -0.27, 1.10, [0.44, 0.52, 0.36, 0.85]);

  // Cadrage : deux compositions, paysage et portrait, recadrées comme « background-size: cover », calées en bas
  let portrait = false; const cam = new THREE.Vector3(), vise = new THREE.Vector3(); let defile = 0;
  return { scene, camera, post: true,
    charger: async () => { const [a, b] = await Promise.all([image(rendu, 'lune-disque', true), image(rendu, 'voie-lactee', true)]); uF.uLu.value = a; uF.uVo.value = b; },
    cadrer: (l, h) => { const a = l / h; portrait = a < 1; const F = portrait ? 0.5 : 16 / 9; let w = 1, v = 1, x = 0; if (a > F) v = F / a; else { w = a / F; x = (1 - w) / 2; }
      uF.uA.value = F; uF.uCadre.value.set(x, 0, w, v); camera.fov = portrait ? 62 : 36; camera.aspect = F; camera.setViewOffset(1000 * F, 1000, x * 1000 * F, (1 - v) * 1000, w * 1000 * F, v * 1000);
      uF.uLune.value.set(portrait ? 0.72 : 0.815, portrait ? 0.468 : 0.735, portrait ? 0.026 : 0.066); uF.uHz.value = portrait ? 0.37 : 0.44; },
    etape: () => {},
    image: (t, dt, s) => { uT.value = t; const nn = nuit() ? 1 : 0; uNuit.value = dt ? vers(uNuit.value, nn, dt, 0.8) : nn; const k = dt ? descente() : 0; defile = dt ? vers(defile, k, dt, 0.18) : 0;
      if (portrait) { cam.set(0, 2.05, 5.15); vise.set(0, 1.42, 0); } else { cam.set(0, 1.30, 3.75); vise.set(0, 0.53, 0); }
      const r = 0.035 * Math.sin(t * 0.11) * (dt ? 1 : 0); camera.position.set(cam.x + s.x * 0.30 + r * 2, cam.y + s.y * 0.13 + defile * 0.75, cam.z - defile * 0.95); camera.lookAt(vise.x + s.x * 0.05, vise.y - defile * 0.35, vise.z); uF.uGl.value.set(s.x * 0.016, s.y * 0.010 - defile * 0.05);
      livre.position.y = dt ? 0.010 * Math.sin(t * 0.5) : 0; livre.rotation.z = dt ? 0.004 * Math.sin(t * 0.37) : 0;
      const b = t * 0.045; bateau.position.set(0.10 + 0.17 * Math.cos(b + 1), 0.026 + 0.0025 * Math.sin(t * 1.1), 0.44 + 0.07 * Math.sin(b + 1)); bateau.rotation.set(0.05 * Math.sin(t * 0.9), -Math.atan2(0.07 * Math.cos(b + 1), -0.17 * Math.sin(b + 1)), 0.03 * Math.sin(t * 1.1));
      nuages.forEach((n, i) => { n.position.x += dt * 0.004 * (i % 2 ? 1 : 0.7); if (n.position.x > 1.25) n.position.x = -1.25; }); },
  };
};
export default fabrique;
