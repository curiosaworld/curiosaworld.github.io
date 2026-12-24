import { racine } from './toile';
import * as THREE from 'three';
import { vers, type Fabrique } from './moteur';
import { plein } from './matiere';

/* Planches calculées pixel par pixel, dans les coordonnées du dessin (600 × 640, y vers le bas). */
export const outils = /* glsl */ `
uniform sampler2D uB; uniform float uT, uNuit; uniform vec2 uM; varying vec2 vUv;
const float PI = 3.14159265;
vec4 B(vec2 q){ return textureLod(uB, q, 0.0); }
vec4 B(vec2 q, float l){ return textureLod(uB, q, l); }
float h1(float n){ n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
mat2 tour(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
/** Position le long du segment (0 à 1) et distance. */
vec2 seg2(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; float k = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return vec2(length(q - d * k), k); }
float net(float d){ return clamp(0.5 - d * 1.1, 0.0, 1.0); }
vec3 lave(float t){ return vec3(0.85, 0.075, 0.006) * smoothstep(0.0, 0.5, t) + vec3(0.95, 0.30, 0.018) * smoothstep(0.38, 0.8, t) + vec3(0.75, 0.62, 0.22) * smoothstep(0.76, 1.05, t); }
/** Matière projetée sur trois axes : ni couture ni pôle visible sur une sphère. */
vec4 tri(vec3 p, float e){ vec3 w = pow(abs(normalize(p)), vec3(4.0)); w /= w.x + w.y + w.z; return B(p.zy * e + 0.13) * w.x + B(p.xz * e + 0.47) * w.y + B(p.xy * e) * w.z; }
vec3 etoiles(vec2 p){ vec3 c = vec3(0.0);
  for (int k = 0; k < 3; k++) { float e = k == 0 ? 0.018 : k == 1 ? 0.045 : 0.10; vec2 q = p * e + float(k) * 7.3, i = floor(q); float r = h2(i + float(k) * 17.0);
    vec2 o = vec2(h2(i + 3.1), h2(i + 9.7)) * 0.6 + 0.2; float d = length((fract(q) - o) / e);
    float v = pow(r, k == 0 ? 7.0 : 12.0) * (k == 0 ? 1.5 : 0.7); c += v * (exp(-d * d * 1.5) + (k == 0 ? 0.05 * exp(-d * 0.55) : 0.0)) * mix(vec3(0.62, 0.76, 1.1), vec3(1.1, 0.80, 0.55), h2(i + 5.0)) * (0.82 + 0.18 * sin(uT * 1.8 + r * 90.0)); }
  return c; }
/** Boule vue de face : normale, et couverture du pixel dans w. */
vec4 boule(vec2 p, vec2 c, float r){ vec2 q = vec2(p.x - c.x, c.y - p.y) / r; float d = length(q); return vec4(q, sqrt(max(1.0 - d * d, 0.0)), clamp((1.0 - d) * r + 0.5, 0.0, 1.0)); }
/** Coordonnées de carte (équirectangulaire) d'un point, globe incliné puis tourné. */
vec2 carte(vec3 n, float lat, float lon){ float a = lat; n.yz = vec2(n.y * cos(a) + n.z * sin(a), -n.y * sin(a) + n.z * cos(a)); return vec2(atan(n.x, n.z) / (2.0 * PI) + 0.5 + lon, asin(clamp(n.y, -1.0, 1.0)) / PI + 0.5); }
/** La Terre : carte et masques NASA (villes, nuages, mer), éclairée par S. */
vec3 globe(sampler2D jour, sampler2D masques, vec3 n, float r, float lat, float lon, vec3 S, float derive){
  vec2 u = carte(n, lat, lon); float l = max(log2(2048.0 / (6.28 * r * 1.6)), 0.0); vec3 sol = textureLod(jour, u, l).rgb, m = textureLod(masques, u, l).rgb; float nu = textureLod(masques, u + vec2(derive, 0.0), l).g; nu = mix(nu, textureLod(masques, u + vec2(derive + 0.09, 0.0), l).g, smoothstep(0.035, 0.004, abs(fract(u.x + derive + 0.5) - 0.5)));
  float d = dot(n, S), j = smoothstep(-0.10, 0.16, d); vec3 t = mix(vec3(1.0, 0.42, 0.18), vec3(1.0, 0.97, 0.92), smoothstep(-0.02, 0.32, d));
  sol = mix(sol * 1.25, sol * 0.6 + vec3(0.001, 0.008, 0.018), m.b);
  vec3 c = sol * max(d, 0.0) * t * 3.0; c += m.b * j * pow(max(dot(n, normalize(S + vec3(0.0, 0.0, 1.0))), 0.0), mix(60.0, 900.0, smoothstep(60.0, 220.0, r))) * mix(0.55, 0.16, smoothstep(60.0, 220.0, r)) * (1.0 - nu);
  c = mix(c, t * (max(d, 0.0) * 1.35 + 0.03) * j, pow(nu, 1.7) * 0.92);
  c += max(m.r - 0.05, 0.0) * 2.2 * vec3(1.0, 0.56, 0.21) * (1.0 - j) * (1.0 - nu * 0.7);
  float b = pow(1.0 - n.z, 2.6); return mix(c, vec3(0.16, 0.38, 0.95) * t * 1.1, b * j * 0.8) + vec3(0.04, 0.10, 0.25) * b * 0.10; }
/** Halo de l'air autour d'un globe. */
vec3 air(vec2 p, vec2 c, float r, vec3 S, float e){ vec2 q = vec2(p.x - c.x, c.y - p.y); float d = length(q) - r; if (d < -1.0) return vec3(0.0); float s = dot(q / max(length(q), 1.0), S.xy); return vec3(0.14, 0.38, 1.0) * exp(-max(d, 0.0) / e) * smoothstep(-0.35, 0.5, s) * 0.9; }
`;

export type Image = [variable: string, fichier: string, couleur?: boolean];
/** couches : scènes fondues l'une dans l'autre, chacune dans son programme (préparés en parallèle), dessinées seulement si elles se voient.
 *  etats(n) : valeur visée de chaque variable à l'étape n ; durees : inertie en secondes. */
export const peinture = <C extends string>(frag: string, etats: (n: number) => Record<C, number>, durees: Partial<Record<C, number>> = {}, images: Image[] = [], couches: [appel: string, poids?: C][] = []): Fabrique => ({ rendu, bruit, nuit }) => {
  const clefs = Object.keys(etats(1)) as C[], but = etats(1);
  const u: Record<string, THREE.IUniform> = { uB: { value: bruit }, uT: { value: 0 }, uNuit: { value: 0 }, uM: { value: new THREE.Vector2() }, uE: { value: 1 } };
  clefs.forEach((k) => (u[k] = { value: but[k] })); images.forEach(([v]) => (u[v] = { value: null }));
  const code = `${outils}\nuniform float uE${clefs.map((k) => `, ${k}`).join('')};\n${images.map(([v]) => `uniform sampler2D ${v};`).join('\n')}\n${frag}`;
  const scene = new THREE.Scene(), voir: [THREE.Mesh, C?][] = [];
  for (const [i, [appel, poids]] of (couches.length ? couches : [['']] as [string, C?][]).entries()) {
  const main = appel && `\nvoid main(){ vec2 p = vec2(vUv.x * 600.0, (1.0 - vUv.y) * 640.0); gl_FragColor = vec4(max(${appel}, 0.0) * mix(1.0, 0.90, uNuit), ${poids ?? '1.0'}); }`;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: plein, fragmentShader: code + main, uniforms: u, depthTest: false, depthWrite: false, transparent: !!poids })); q.renderOrder = i - 20;
  q.frustumCulled = false; scene.add(q); voir.push([q, poids]); }
  /** Une couche opaque cache toutes celles du dessous. */
  const trier = () => { let cache = false; for (let i = voir.length - 1; i >= 0; i--) { const [q, k] = voir[i], v = k ? u[k].value : 1; q.visible = !cache && v > 0.002; if (v > 0.998) cache = true; } };
  return { scene, post: true,
    charger: async () => { await Promise.all(images.map(async ([v, f, c]) => { u[v].value = await image(rendu, f, c); })); },
    etape: (n, direct) => { Object.assign(but, etats(n)); u.uE.value = n; if (direct) clefs.forEach((k) => (u[k].value = but[k])); },
    image: (t, dt, s) => { u.uT.value = t; (u.uM.value as THREE.Vector2).set(s.x, s.y); const nn = nuit() ? 1 : 0; u.uNuit.value = dt ? vers(u.uNuit.value, nn, dt, 0.6) : nn; if (dt) clefs.forEach((k) => (u[k].value = vers(u[k].value, but[k], dt, durees[k] ?? 0.9))); if (couches.length) trier(); },
  };
};
export async function image(rendu: THREE.WebGLRenderer, nom: string, couleur = false) {
  const t = new THREE.Texture(await new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).loadAsync(`${racine}textures/${nom}.webp`));
  t.flipY = false; t.wrapS = THREE.RepeatWrapping; if (nom.startsWith('m/')) t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; rendu.initTexture(t); return t;
}
/** Une image du dossier public servie telle quelle ; se charge aussi hors de la page. */
export async function affiche(chemin: string) {
  const t = new THREE.Texture(await new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' }).loadAsync(racine + chemin));
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
