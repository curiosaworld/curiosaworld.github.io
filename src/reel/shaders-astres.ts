export const sommetGlobe = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vT;
void main() {
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vT = normalize(mat3(modelMatrix) * vec3(normal.z, 0.0, -normal.x) + 1e-5);
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

const lumiere = /* glsl */ `
vec3 couleurSoleil(float d) { return mix(vec3(1.0, 0.32, 0.10), vec3(1.0, 0.97, 0.92), smoothstep(-0.02, 0.32, d)); }
`;

export const terreFrag = /* glsl */ `
uniform sampler2D uJour, uMasques; uniform vec3 uSoleil, uDirLune; uniform float uClairDeLune, uDerive, uVilles;
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
${lumiere}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), S = uSoleil;
  float d = dot(N, S), jour = smoothstep(-0.10, 0.16, d);
  vec3 sol = texture2D(uJour, vUv).rgb;
  vec3 m = texture2D(uMasques, vUv).rgb;
  float mer = m.b;
  sol = mix(sol * 1.25, sol * 0.55 + vec3(0.001, 0.006, 0.014), mer);
  // Ombre des nuages, décalée à l'opposé du Soleil
  float ombre = texture2D(uMasques, vUv + vec2(uDerive - 0.0022, 0.0)).g;
  vec3 c = sol * max(d, 0.0) * couleurSoleil(d) * 3.0 * (1.0 - 0.55 * ombre * ombre);
  // Reflet du Soleil sur l'océan : un cœur vif et un halo de houle
  vec3 Hs = normalize(S + V); float nh = max(dot(N, Hs), 0.0);
  float fr = 0.02 + 0.98 * pow(1.0 - max(dot(V, Hs), 0.0), 5.0);
  c += mer * jour * couleurSoleil(d) * (pow(nh, 420.0) * 9.0 + pow(nh, 46.0) * 1.1) * (0.12 + fr) * (1.0 - ombre * 0.85);
  // Clair de Lune sur la face nocturne
  vec3 Hl = normalize(uDirLune + V);
  float l = max(dot(N, uDirLune), 0.0) * uClairDeLune * (1.0 - jour);
  c += l * (sol * vec3(0.55, 0.70, 1.0) * 0.55 + mer * pow(max(dot(N, Hl), 0.0), 60.0) * vec3(0.30, 0.36, 0.45));
  // Villes
  float v = max(m.r - 0.05, 0.0); v = v * v * 8.0 + v * 1.7;
  c += v * vec3(1.0, 0.56, 0.21) * (1.0 - jour) * (1.0 - ombre * 0.75) * uVilles;
  // Voile atmosphérique vers le bord
  float bord = pow(1.0 - max(dot(N, V), 0.0), 3.2);
  c = mix(c, vec3(0.16, 0.38, 0.95) * couleurSoleil(d) * 1.15, bord * jour * 0.85);
  c += vec3(0.05, 0.12, 0.30) * bord * 0.10;
  gl_FragColor = vec4(c, 1.0);
}`;

export const nuagesFrag = /* glsl */ `
uniform sampler2D uMasques; uniform vec3 uSoleil, uDirLune; uniform float uClairDeLune, uDerive;
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vT;
${lumiere}
void main() {
  vec2 u = vUv + vec2(uDerive, 0.0);
  float n = texture2D(uMasques, u).g;
  vec3 N = normalize(vN), T = normalize(vT), B = cross(N, T), V = normalize(cameraPosition - vP);
  // Relief des nuages à partir de leur densité
  float e = 0.0011;
  float gx = texture2D(uMasques, u + vec2(e, 0.0)).g - n, gy = texture2D(uMasques, u + vec2(0.0, e)).g - n;
  vec3 Nn = normalize(N - (T * gx + B * gy) * 0.55);
  float d = dot(Nn, uSoleil), jour = smoothstep(-0.12, 0.14, dot(N, uSoleil));
  float a = pow(n, 1.9) * 0.94;
  vec3 c = couleurSoleil(dot(N, uSoleil)) * (max(d, 0.0) * 1.45 + 0.04) * jour;
  c += vec3(0.42, 0.52, 0.72) * max(dot(Nn, uDirLune), 0.0) * uClairDeLune * 0.16 * (1.0 - jour);
  float bord = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  gl_FragColor = vec4(c, a * (1.0 - bord * 0.7) * mix(0.55, 1.0, jour));
}`;

export const atmosphereFrag = /* glsl */ `
uniform vec3 uSoleil; varying vec3 vP;
void main() {
  vec3 D = normalize(vP - cameraPosition);
  float t = -dot(cameraPosition, D);
  vec3 p = cameraPosition + D * t;            // point du rayon le plus proche du centre
  float r = length(p), h = max(r - 1.0, 0.0);
  float s = dot(p / r, uSoleil);
  float bas = exp(-h / 0.0075), haut = exp(-h / 0.017);
  float jour = smoothstep(-0.22, 0.28, s);
  vec3 bleu = vec3(0.12, 0.36, 1.0), couchant = vec3(1.0, 0.36, 0.10);
  vec3 c = mix(couchant * 1.1, bleu * 1.5, smoothstep(-0.12, 0.22, s)) * haut * jour;
  c += mix(couchant, vec3(0.65, 0.84, 1.0), smoothstep(-0.05, 0.25, s)) * bas * jour * 1.5;
  c += vec3(0.05, 0.22, 0.16) * bas * 0.05;   // faible lueur nocturne de l'air
  float fin = 1.0 - smoothstep(0.075, 0.115, h);
  gl_FragColor = vec4(c * fin * step(0.0, t), 1.0);
}`;

export const luneFrag = /* glsl */ `
uniform sampler2D uSol, uRelief; uniform vec3 uSoleil, uCentre; uniform float uDisparue, uRayon;
varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vT;
void main() {
  // La lumière du centre du disque arrive en premier : la Lune s'éteint donc du centre vers le bord.
  vec3 axe = normalize(uCentre - cameraPosition), q = vP - uCentre;
  float disque = length(q - axe * dot(q, axe)) / uRayon;
  if (disque < uDisparue * 1.04) discard;
  vec3 N = normalize(vN), T = normalize(vT), B = cross(N, T);
  vec3 r = texture2D(uRelief, vUv).xyz * 2.0 - 1.0;
  vec3 n = normalize(T * r.x + B * r.y + N * r.z * 0.8);
  vec3 V = normalize(cameraPosition - vP);
  float nl = max(dot(n, uSoleil), 0.0) * smoothstep(-0.03, 0.06, dot(N, uSoleil)), nv = max(dot(N, V), 0.05);
  float reflet = nl / (nl + nv) * 1.25 + nl * 0.35;   // sol poudreux : disque peu assombri au bord
  vec3 sol = pow(texture2D(uSol, vUv).rgb, vec3(0.85)) * vec3(1.0, 0.975, 0.94);
  vec3 c = sol * reflet * 2.5 + sol * vec3(0.35, 0.5, 0.8) * 0.022;
  gl_FragColor = vec4(c, 1.0);
}`;

export const finalFrag = /* glsl */ `
uniform sampler2D uImage; uniform vec2 uTaille; uniform float uTemps;
varying vec2 vUv;
/** Un pixel invalide ne doit pas contaminer ses voisins. On lit les bits : le pilote supprime les tests ordinaires. */
bool faux(vec3 v){ return any(equal(floatBitsToUint(v) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }
vec3 sain(vec3 v){ return faux(v) ? vec3(0.0) : v; }
#ifdef PROFONDEUR
uniform sampler2D uProf; uniform vec4 uNet;
float cercle(vec2 u){ float z = texture2D(uProf, u).x * 2.0 - 1.0, d = 2.0 * uNet.x * uNet.y / (uNet.y + uNet.x - z * (uNet.y - uNet.x)); return clamp(abs(1.0 - uNet.z / d) * uNet.w, 0.0, 1.0); }
/** Flou de profondeur : pastilles en spirale ; un point net ne bave pas sur le fond. */
vec3 profondeur(vec2 u){ float c0 = cercle(u); vec3 s = sain(texture2D(uImage, u).rgb); float w = 1.0; float R = uTaille.y * 0.016; if (uNet.w < 0.01) return s;
  float a0 = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) * 6.283;
  for (int i = 1; i <= 22; i++) { float r = sqrt(float(i) / 22.0), a = a0 + float(i) * 2.39996; vec2 q = u + vec2(cos(a), sin(a)) * r * R / uTaille; float c = cercle(q), k = smoothstep(r - 0.25, r + 0.05, min(c, max(c0, c * 0.6)) + 0.02); s += sain(textureLod(uImage, q, c0 * 1.6).rgb) * k; w += k; } return s / w; }
#endif
float bruit(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031 + uTemps * 0.137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 flou(float n) {
  vec2 e = exp2(n) / uTaille * 0.75; vec3 s = vec3(0.0);
  s += textureLod(uImage, vUv + e, n).rgb + textureLod(uImage, vUv - e, n).rgb;
  s += textureLod(uImage, vUv + vec2(e.x, -e.y), n).rgb + textureLod(uImage, vUv + vec2(-e.x, e.y), n).rgb;
  return s * 0.25;
}
void main() {
  vec3 c = texture2D(uImage, vUv).rgb;
  c = sain(c);
#ifdef PROFONDEUR
  c = profondeur(vUv);
#endif
  vec3 h = flou(2.0) * 0.45 + flou(3.5) * 0.33 + flou(5.0) * 0.22;
  if (faux(h)) h = c;
  c = mix(c, h, 0.10) + max(h - 0.55, 0.0) * 0.22;     // diffusion des hautes lumières
  vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.55;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float g = bruit(gl_FragCoord.xy) - 0.5;
  gl_FragColor.rgb += g * 0.045 * (1.0 - 0.6 * gl_FragColor.g);
}`;

/** Lac de montagne la nuit, avec ou sans Lune. Paysage inventé, entièrement calculé. */
export const solFrag = /* glsl */ `
uniform float uA, uL, uT, uAsp, uH, uK; uniform vec2 uC; uniform sampler2D uVoie, uLune; varying vec2 vUv;
float h1(float n){ n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float nl(float x){ float i = floor(x); return mix(h1(i), h1(i + 1.0), fract(x)); }
float crete(float x){ float s = 0.0, a = 0.5; for (int i = 0; i < 7; i++) { s += a * (1.0 - abs(2.0 * nl(x) - 1.0)); x = x * 2.03 + 7.1; a *= 0.47; } return s; }
vec3 etoiles(vec2 p){ vec3 c = vec3(0.0); for (int k = 0; k < 2; k++) { float e = k == 0 ? 46.0 : 95.0; vec2 q = p * e, i = floor(q); float r = h2(i + float(k) * 17.0);
  vec2 o = vec2(h2(i + 3.1), h2(i + 9.7)) * 0.6 + 0.2; float d = length(fract(q) - o);
  float v = pow(r, k == 0 ? 26.0 : 14.0) * 1.7 * exp(-d * d * (k == 0 ? 160.0 : 60.0)); c += v * mix(vec3(0.75, 0.85, 1.1), vec3(1.1, 0.9, 0.7), h2(i + 5.0)) * (0.8 + 0.2 * sin(uT * 2.0 + r * 90.0)); } return c; }
vec3 monde(vec2 p){
  float y = p.y - uH, haut = clamp(y / (1.0 - uH), 0.0, 1.0);
  vec3 c = mix(vec3(0.0032, 0.0042, 0.0075), vec3(0.0010, 0.0014, 0.0034), sqrt(haut));
  c += uL * mix(vec3(0.050, 0.075, 0.115), vec3(0.010, 0.020, 0.046), pow(haut, 0.6));
  float a = 0.95; vec2 v = mat2(cos(a), -sin(a), sin(a), cos(a)) * (p - vec2(uC.x * uAsp, 0.72)) * 0.21 + vec2(0.5, 0.5);
  vec3 voie = texture2D(uVoie, v).rgb; // La carte réelle est étirée en une bande oblique ; des nuées irrégulières cassent son flou.
  float bande = (p.x - uC.x * uAsp) * 0.62 + (p.y - 0.68) * 0.78; float gr = n2(p * 7.0) * 0.5 + n2(p * 17.0) * 0.3 + n2(p * 41.0) * 0.2;
  float dens = exp(-bande * bande * 26.0) * (0.35 + 0.9 * gr), fente = exp(-pow(bande + 0.10 * (n2(p * 4.0) - 0.5) - 0.01, 2.0) * 900.0) * smoothstep(0.35, 0.6, n2(p * 5.0 + 3.0));
  c += (dens * (1.0 - 0.8 * fente) * vec3(0.050, 0.047, 0.055) + dens * dens * vec3(0.040, 0.026, 0.018)) * (1.0 - 0.98 * uL) * smoothstep(0.0, 0.25, haut);
  c += voie * voie * vec3(0.08, 0.08, 0.10) * (1.0 - 0.96 * uL) * smoothstep(0.0, 0.25, haut);
  c += etoiles(p) * mix(0.75, 0.05, uL) * smoothstep(0.0, 0.12, haut);
  vec2 m = p - vec2(uC.x * uAsp, uC.y); float R = 0.052, d = length(m) / R;
  c += uL * vec3(0.55, 0.66, 0.85) * (0.10 * exp(-d * 0.42) + 0.30 * exp(-d * 1.5));
  if (d < 1.0) { vec3 n = vec3(m / R, sqrt(1.0 - d * d)); vec3 t = texture2D(uLune, vec2(atan(n.x, n.z) / 6.2832 + 0.5, asin(n.y) / 3.1416 + 0.5)).rgb; c = mix(c, t * t * 9.0 + 0.25, uL * smoothstep(1.0, 0.96, d)); }
  for (int i = 0; i < 4; i++) { float k = float(i) / 3.0;
    float r = (0.27 - 0.20 * k) * uK * (0.35 + crete(p.x * (0.75 + k * 1.5) + 11.0 * float(i) + 3.3));
    float mas = smoothstep(-0.0012, 0.0012, r - y);
    float prf = r - y; vec2 q = vec2(p.x * (15.0 + 9.0 * k) + prf * 9.0 * sin(p.x * 7.0 + float(i)), prf * 13.0 + float(i) * 9.0);
    float pli = n2(q) * 0.55 + n2(q * 2.3 + 4.0) * 0.28 + n2(q * 5.1) * 0.17;
    float neige = smoothstep(0.50, 0.86, y / r * 0.72 + pli * 0.55) * (1.0 - k);
    vec3 lune = vec3(0.012, 0.019, 0.033) * (1.3 - k) * (0.6 + 0.8 * pli) + vec3(0.10, 0.135, 0.185) * neige * smoothstep(0.22, 0.72, pli);
    lune = mix(lune, vec3(0.040, 0.060, 0.095), (1.0 - k) * 0.35 * smoothstep(r, 0.0, y));
    vec3 roche = vec3(0.00055, 0.0007, 0.0012) * (1.6 - k) + lune * uL;
    c = mix(c, roche, mas); }
  return c; }
float sapins(float x, float y){ float m = 0.0; for (int i = 0; i < 2; i++) { float e = 22.0 + 17.0 * float(i), q = x * e, id = floor(q), f = fract(q) - 0.5;
  float hh = (0.05 + 0.11 * h1(id + float(i) * 31.0)) * (0.75 + 0.5 * n1(x * 2.3)); float t = y / hh;
  float l = 0.46 * (1.0 - t) * (0.62 + 0.38 * fract(-t * 6.0)); m = max(m, step(abs(f), l) * step(t, 1.0)); } return m; }
void main(){
  vec2 p = vec2(vUv.x * uAsp, vUv.y); vec3 c;
  if (p.y > uH) c = monde(p); else {
    float prof = (uH - p.y); float o = (n2(vec2(p.x * 9.0, prof * 190.0 / (0.25 + prof * 3.0) + uT * 0.5)) - 0.5);
    c = monde(vec2(p.x + o * 0.035 * prof * 4.0, uH + prof * 0.92 + abs(o) * 0.02)) * vec3(0.50, 0.56, 0.62);
    float dx = abs(p.x - uC.x * uAsp); float g = n2(vec2(p.x * 26.0, prof * 420.0 / (0.3 + prof * 3.0) - uT * 1.1));
    c += uL * vec3(0.75, 0.86, 1.0) * pow(g, 7.0) * 1.6 * exp(-dx * dx / (0.0016 + prof * 0.03));
    c += uL * vec3(0.05, 0.07, 0.10) * exp(-prof * 70.0);
  }
  float bord = uH * 0.30 * (0.55 + 0.9 * n1(p.x * 1.7 + 4.0));
  float premier = max(step(p.y, bord), sapins(p.x, p.y - bord + 0.01));
  c = mix(c, vec3(0.0004, 0.0006, 0.0011) + uL * vec3(0.0016, 0.0026, 0.0045), premier);
  vec2 cab = p - vec2(uC.x * uAsp - 0.34, uH + 0.006); float dc = length(cab * vec2(1.0, 1.25));
  c += vec3(1.0, 0.50, 0.17) * (0.9 * exp(-dc * dc * 90000.0) + 0.030 * exp(-dc * 46.0)) * (1.0 - premier) * step(-0.002, cab.y)
     + vec3(1.0, 0.50, 0.17) * 0.05 * exp(-abs(cab.x) * 210.0) * exp(cab.y * 26.0) * step(cab.y, -0.002) * (1.0 - premier) * (0.5 + n2(vec2(p.x * 30.0, p.y * 260.0 + uT)));
  gl_FragColor = vec4(c, uA); }`;
