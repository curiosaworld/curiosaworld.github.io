/* Le monde en volume : créatures articulées, matières photographiées, ciel, végétation et caméra qui voyage. Unités : mètres. */
import { racine, feuilleVierge } from './toile';
import * as THREE from 'three';
import { passe, plein } from './matiere';
import { image } from './peinture';
import { vers } from './moteur';

export type V3 = [number, number, number];
export const v3 = (a: V3) => new THREE.Vector3(...a);
export const lisser = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const hasard = (g: number) => () => { g |= 0; g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- Créatures ---------- */
export interface Modele { geo: THREE.BufferGeometry; os: { nom: string; parent: number; p: V3 }[] }
export async function modele(nom: string): Promise<Modele> {
  const r = await fetch(`${racine}modeles/${nom}.bin`); if (!r.ok) throw new Error('modèle absent : ' + nom);
  const b = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), l = new DataView(b).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l)));
  let o = 4 + l; const lire = <T>(C: new (b: ArrayBuffer, o: number, n: number) => T, n: number, taille: number) => { const a = new C(b, o, n); o += Math.ceil((n * taille) / 4) * 4; return a; };
  const I = t.grand ? lire(Uint32Array, t.i, 4) : lire(Uint16Array, t.i, 2), P = lire(Uint16Array, t.n * 3, 2), N = lire(Int8Array, t.n * 4, 1), C = lire(Uint8Array, t.n * 4, 1), O = lire(Uint8Array, t.n * 4, 1), W = lire(Uint8Array, t.n * 4, 1);
  const p = new Float32Array(t.n * 3); for (let i = 0; i < p.length; i++) { const j = i % 3; p[i] = t.min[j] + (P[i] / 65535) * (t.max[j] - t.min[j]); }
  const g = new THREE.BufferGeometry(), cn = new THREE.InterleavedBuffer(N, 4), cc = new THREE.InterleavedBuffer(C, 4);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(cn, 3, 0, true)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(cc, 3, 0, true)); g.setAttribute('genre', new THREE.InterleavedBufferAttribute(cc, 1, 3, false));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(O, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
  return { geo: g, os: t.os };
}
export interface Creature { groupe: THREE.Group; corps: THREE.SkinnedMesh; os: Record<string, THREE.Bone>; repos: Record<string, THREE.Vector3> }
export function creature(m: Modele, mat: THREE.Material, avec?: Creature): Creature {
  const s = new THREE.SkinnedMesh(m.geo, mat); s.frustumCulled = false; s.castShadow = s.receiveShadow = true;
  if (avec) { s.bind(avec.corps.skeleton, new THREE.Matrix4()); avec.groupe.add(s); return { ...avec, corps: s }; }
  const os: Record<string, THREE.Bone> = {}, repos: Record<string, THREE.Vector3> = {}, L = m.os.map((o) => { const b = new THREE.Bone(); b.name = o.nom; os[o.nom] = b; const q = o.parent < 0 ? [0, 0, 0] : m.os[o.parent].p; b.position.set(o.p[0] - q[0], o.p[1] - q[1], o.p[2] - q[2]); repos[o.nom] = b.position.clone(); return b; });
  const g = new THREE.Group(); m.os.forEach((o, i) => (o.parent < 0 ? g : L[o.parent]).add(L[i])); g.add(s); g.updateMatrixWorld(true); s.bind(new THREE.Skeleton(L), new THREE.Matrix4());
  return { groupe: g, corps: s, os, repos };
}

/* ---------- Matières ---------- */
const entete = /* glsl */ `varying vec3 vObj, vNb; varying mat3 vRep;`;
const sommet = (monde: boolean) => /* glsl */ `#include <begin_vertex>
  { mat3 r = mat3(1.0);
  #ifdef USE_SKINNING
    r = mat3(bindMatrixInverse * (skinWeight.x * getBoneMatrix(skinIndex.x) + skinWeight.y * getBoneMatrix(skinIndex.y) + skinWeight.z * getBoneMatrix(skinIndex.z) + skinWeight.w * getBoneMatrix(skinIndex.w)) * bindMatrix);
  #endif
  #ifdef USE_INSTANCING
    r = mat3(instanceMatrix);
  #endif
  vObj = position; vNb = normal; vRep = normalMatrix * r;
  ${monde ? `vec4 w = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    w = instanceMatrix * w;
  #endif
  vObj = (modelMatrix * w).xyz; vNb = normalize(mat3(modelMatrix) * r * normal); vRep = mat3(viewMatrix);` : ''} }`;
/** Écailles : cellules serrées, une grosse pour quelques petites. RG : pente · B : hauteur · A : hasard par écaille. */
export function ecailles(rendu: THREE.WebGLRenderer, taille = 1024) {
  const t = new THREE.WebGLRenderTarget(taille, taille, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }); t.texture.anisotropy = 8;
  passe(rendu, new THREE.ShaderMaterial({ vertexShader: plein, fragmentShader: /* glsl */ `varying vec2 vUv;
    vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    vec2 cel(vec2 p, float n){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, r = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 o = vec2(x, y), c = mod(i + o, n), k = h2(c + 7.0); float d = length(o + 0.18 + k * 0.64 - f) - 0.16 * h2(c + 3.0).x; if (d < a) { b = a; a = d; r = k.x; } else if (d < b) b = d; } return vec2(smoothstep(0.0, 0.34, b - a), r); }
    float H(vec2 u){ vec2 a = cel(u * 34.0, 34.0), b = cel(u * 90.0, 90.0); return a.x * (0.75 + 0.25 * a.y) * 0.8 + b.x * 0.2; }
    void main(){ float e = 1.0 / ${taille.toFixed(1)}; float h = H(vUv); gl_FragColor = vec4(0.5 - (H(vUv + vec2(e, 0.0)) - h) * 1.6, 0.5 - (H(vUv + vec2(0.0, e)) - h) * 1.6, h, cel(vUv * 34.0, 34.0).y); }` }), t);
  return t.texture;
}
/** Peau vivante : écailles par projection sur trois axes, plis, bouche humide, ivoire, œil brillant. */
export function peau(ec: THREE.Texture, bruit: THREE.Texture, o: { echelle?: number; relief?: number; rugosite?: number; plume?: number; /** Couleur unique d'os fossile. */ fossile?: number; fondu?: THREE.IUniform; /** Sous l'eau : temps, pour les reflets dansants du soleil. */ eau?: THREE.IUniform; /** Échelle des marbrures de la peau lisse. */ marbre?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rugosite ?? 0.72, side: o.plume ? THREE.DoubleSide : THREE.FrontSide });
  // Chaque réglage a son propre programme : sans cette clé, three.js réutilise le premier compilé
  const cle = 'peau' + JSON.stringify({ ...o, fondu: !!o.fondu, eau: !!o.eau }); m.customProgramCacheKey = () => cle;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFo: { value: new THREE.Color(o.fossile ?? 0) }, uEc: { value: ec }, uBr: { value: bruit }, uFondu: o.fondu ?? { value: 0 }, uTe: o.eau ?? { value: 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${entete} attribute float genre; varying float vGenre;`).replace('#include <begin_vertex>', sommet(false) + ' vGenre = genre;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${entete} varying float vGenre; uniform sampler2D uEc, uBr; uniform float uFondu, uTe; uniform vec3 uFo; vec3 gPente; float gRug; vec3 totalEmissive = vec3(0.0);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += totalEmissive;')
      .replace('#include <color_fragment>', /* glsl */ `
        if (uFondu > 0.0) { float g = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); if (g < uFondu) discard; }
        diffuseColor.rgb *= pow(max(vColor.rgb, 0.0), vec3(2.2)); gPente = vec3(0.0); gRug = roughness;
        ${o.fossile ? `{ vec4 a = texture2D(uBr, vObj.xy * 0.9), d = texture2D(uBr, vObj.zy * 1.7); float l = dot(max(vColor.rgb, 0.0), vec3(0.34)); diffuseColor.rgb = uFo * (0.45 + 0.9 * smoothstep(0.02, 0.4, l)) * (0.55 + 0.8 * a.r) * (1.0 - 0.45 * smoothstep(0.70, 0.80, d.b)); gPente = vec3(a.b - 0.5, d.b - 0.5, 0.0) * 0.5; gRug = 0.85; }` : ''}
        ${o.fossile ? 'if (false) {' : 'if (vGenre < 0.5) {'} vec3 w = pow(abs(normalize(vNb)), vec3(5.0)); w /= w.x + w.y + w.z; vec3 q = vObj * ${(o.echelle ?? 1.5).toFixed(3)};
          vec4 x = texture2D(uEc, q.zy), y = texture2D(uEc, q.xz), z = texture2D(uEc, q.xy), c = x * w.x + y * w.y + z * w.z;
          vec4 bx = texture2D(uBr, vObj.zy * 0.45), bz = texture2D(uBr, vObj.xy * 0.45), g = mix(bz, bx, w.x);
          gPente = (vec3(0.0, x.y - 0.5, x.x - 0.5) * w.x + vec3(y.x - 0.5, 0.0, y.y - 0.5) * w.y + vec3(z.xy - 0.5, 0.0) * w.z) * ${(o.relief ?? 1.5).toFixed(2)};
          diffuseColor.rgb *= (0.42 + 0.70 * c.b) * (0.78 + 0.42 * c.a) * (0.62 + 0.72 * g.r); gRug = clamp(roughness + 0.12 - c.b * 0.22 + (g.b - 0.5) * 0.2, 0.3, 1.0); }
        else if (${o.fossile ? 'true' : 'false'}) {} else if (vGenre < 1.5) gRug = 0.34; else if (vGenre < 2.5) gRug = 0.04; else if (vGenre > 3.5 && vGenre < 4.5) { vec3 w = pow(abs(normalize(vNb)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vObj * ${(o.plume ?? 6).toFixed(2)}; vec2 e = vec2(0.42, 1.0); vec4 x = texture2D(uEc, q.zy), y = texture2D(uEc, q.xz * e), z = texture2D(uEc, q.xy * e), c = x * w.x + y * w.y + z * w.z; float f = texture2D(uBr, vec2(q.x * 0.5 + q.z, (q.y + q.z) * 5.0)).a; gPente = (vec3(y.x + z.x - 1.0, z.y - 0.5, y.y - 0.5)) * 0.16; diffuseColor.rgb *= (0.88 + 0.14 * c.b) * (0.58 + 0.84 * f); gRug = 0.62 - 0.12 * c.b; }
        else if (vGenre > 7.5) { totalEmissive = diffuseColor.rgb * 7.0; } else if (vGenre > 6.5) { vec3 w = pow(abs(normalize(vNb)), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vObj * ${(o.marbre ?? 0.2).toFixed(3)}; vec4 a = texture2D(uBr, q.zy) * w.x + texture2D(uBr, q.xz) * w.y + texture2D(uBr, q.xy) * w.z, f = texture2D(uBr, q.zy * 5.3) * w.x + texture2D(uBr, q.xz * 5.3) * w.y + texture2D(uBr, q.xy * 5.3) * w.z; diffuseColor.rgb *= (0.62 + 0.55 * a.r + 0.35 * smoothstep(0.5, 0.8, f.b)) * (0.8 + 0.4 * f.a); gPente = vec3(f.r - 0.5, f.b - 0.5, a.b - 0.5) * 0.22; gRug = 0.42 - 0.12 * f.b; }
        else if (vGenre > 5.5) { vec3 q = vObj * ${(o.plume ?? 6).toFixed(2)}; float f = texture2D(uBr, vec2(q.x * 0.9 + q.y * 0.4, (q.y - q.x * 0.3 + q.z) * 7.0)).a, h = texture2D(uBr, vec2(q.x * 0.35, (q.y + q.z) * 2.2)).b; diffuseColor.rgb *= (0.45 + 1.1 * f) * (0.7 + 0.5 * h); gPente = vec3(0.0, f - 0.5, f - 0.5) * 0.9; gRug = 0.85; }
        else if (vGenre < 3.5) { gRug = 0.2; vec4 g = texture2D(uBr, vObj.xz * 3.0); diffuseColor.rgb *= 0.7 + 0.6 * g.b; }
        ${o.eau ? 'if (vGenre < 7.5) { vec2 q = vObj.xz * 0.16; float ca = min(texture2D(uBr, q + uTe * 0.011).b, texture2D(uBr, q * 1.31 - uTe * 0.009 + 0.4).b); diffuseColor.rgb *= 0.8 + 2.4 * smoothstep(0.50, 0.80, ca) * smoothstep(-0.1, 0.8, normalize(vNb).y); }' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRug;')
      .replace('#include <normal_fragment_maps>', '{ vec3 nn = normal + vRep * gPente; float ln = dot(nn, nn); normal = ln > 1e-6 && ln < 1e6 ? nn / sqrt(ln) : vec3(0.0, 0.0, 1.0); }');
  };
  return m;
}
export interface Photo { couleur: THREE.Texture; relief: THREE.Texture }
export async function photo(rendu: THREE.WebGLRenderer, id: string): Promise<Photo> { const [couleur, relief] = await Promise.all([image(rendu, `m/${id}`, true), image(rendu, `m/${id}-r`)]); for (const t of [couleur, relief]) t.wrapT = THREE.RepeatWrapping; return { couleur, relief }; }
export interface Pbr { echelle: number; relief?: number; teinte?: number; /** Deuxième matière, là où « masque » (code GLSL : p position du monde, n normale, b bruit) vaut 1. */ autre?: { photo: Photo; echelle: number; masque: string; teinte?: number }; /** Retouche finale : modifie col, rug, gEm (lumière propre) ; lit p, n, b, b2, uBr. */ retouche?: string; uniformes?: Record<string, THREE.IUniform>; local?: boolean; /** Fonctions GLSL ajoutées en tête. */ tete?: string }
/** Matière photographiée projetée sur trois axes, dans l'espace du monde. */
export function pbr(ph: Photo, bruit: THREE.Texture, o: Pbr, base: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...base }), u = o.uniformes ?? {};
  const cle = 'pbr' + JSON.stringify({ e: o.echelle, r: o.relief, x: o.retouche, l: o.local, h: o.tete, a: o.autre && [o.autre.echelle, o.autre.masque], u: Object.keys(u) }); m.customProgramCacheKey = () => cle;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uC1: { value: ph.couleur }, uR1: { value: ph.relief }, uBr: { value: bruit }, uTe1: { value: new THREE.Color(o.teinte ?? 0xffffff) }, ...u }); if (o.autre) Object.assign(s.uniforms, { uC2: { value: o.autre.photo.couleur }, uR2: { value: o.autre.photo.relief }, uTe2: { value: new THREE.Color(o.autre.teinte ?? 0xffffff) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${entete}`).replace('#include <begin_vertex>', sommet(!o.local));
    const lire = (k: number, e: number) => `{ vec3 q = p * ${e.toFixed(4)}; vec3 rx = texture2D(uR${k}, q.zy).rgb, ry = texture2D(uR${k}, q.xz * vec2(1.0, -1.0)).rgb, rz = texture2D(uR${k}, q.xy).rgb; c${k} = (texture2D(uC${k}, q.zy).rgb * w.x + texture2D(uC${k}, q.xz * vec2(1.0, -1.0)).rgb * w.y + texture2D(uC${k}, q.xy).rgb * w.z) * uTe${k}; g${k} = vec3(0.0, rx.y - 0.5, rx.x - 0.5) * w.x + vec3(ry.x - 0.5, 0.0, 0.5 - ry.y) * w.y + vec3(rz.xy - 0.5, 0.0) * w.z; r${k} = rx.z * w.x + ry.z * w.y + rz.z * w.z; }`;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${entete} uniform sampler2D uC1, uR1, uC2, uR2, uBr; uniform vec3 uTe1, uTe2; ${Object.keys(u).map((k) => `uniform float ${k};`).join(' ')} ${o.tete ?? ''} vec3 gPente; float gRug; vec3 gEm = vec3(0.0);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += gEm;')
      .replace('#include <map_fragment>', /* glsl */ `{ vec3 p = vObj, n = normalize(vNb), w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; vec4 b = texture2D(uBr, p.xz * 0.021 + p.y * 0.013), b2 = texture2D(uBr, p.xz * 0.13 + p.y * 0.07);
        vec3 c1, g1, c2, g2; float r1, r2; ${lire(1, o.echelle)} vec3 col = c1, g = g1; float rug = r1;
        ${o.autre ? `float k = clamp(${o.autre.masque}, 0.0, 1.0); if (k > 0.003) { ${lire(2, o.autre.echelle)} float f = dot(c1, vec3(0.33)) - dot(c2, vec3(0.33)); k = smoothstep(0.0, 1.0, clamp(k * 1.6 - 0.3 - f * 0.8, 0.0, 1.0)); col = mix(c1, c2, k); g = mix(g1, g2, k); rug = mix(r1, r2, k); }` : ''}
        col *= 0.72 + 0.56 * b.r; { ${o.retouche ?? ''} } diffuseColor.rgb *= col; gPente = g * ${((o.relief ?? 1) * 2).toFixed(2)}; gRug = rug; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRug * roughness, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', '{ vec3 nn = normal + vRep * gPente; float ln = dot(nn, nn); normal = ln > 1e-6 && ln < 1e6 ? nn / sqrt(ln) : vec3(0.0, 0.0, 1.0); }');
  };
  return m;
}

/* ---------- Ciel ---------- */
export interface Ciel { soleil: V3; zenith: number; horizon: number; lueur: number; nuages?: number; force?: number; sol?: number }
/** Voûte : dégradé, soleil voilé, nuages en deux couches éclairés par la tranche. */
export function ciel(bruit: THREE.Texture, c: Ciel, rayon = 400) {
  const u = { uB: { value: bruit }, uS: { value: v3(c.soleil).normalize() }, uZ: { value: new THREE.Color(c.zenith) }, uH: { value: new THREE.Color(c.horizon) }, uL: { value: new THREE.Color(c.lueur) }, uNu: { value: c.nuages ?? 0.5 }, uF: { value: c.force ?? 1 }, uT: { value: 0 }, uSol: { value: new THREE.Color(c.sol ?? c.horizon) } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(rayon, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 q = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = q.xyww; }',
    fragmentShader: /* glsl */ `varying vec3 vD; uniform sampler2D uB; uniform vec3 uS, uZ, uH, uL, uSol; uniform float uNu, uF, uT;
      float nu(vec2 q){ vec4 a = texture2D(uB, q), b = texture2D(uB, q * 2.7 + 0.31), d = texture2D(uB, q * 7.1 + 0.7); return a.r * 0.52 + b.g * 0.30 + d.g * 0.18; }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0), s = max(dot(d, uS), 0.0);
        vec3 c = mix(uH, uZ, pow(y, 0.52)); c += uL * (pow(s, 5.0) * 0.38 + pow(s, 40.0) * 0.6 + smoothstep(0.99955, 0.9998, s) * 9.0) * (1.0 - 0.3 * y);
        if (d.y > 0.01) { vec2 q = d.xz / (d.y + 0.16) * 0.085 + uT * 0.0004; float n = nu(q), k = smoothstep(1.0 - uNu * 0.72, 1.18 - uNu * 0.55, n + 0.30), l = nu(q + uS.xz * 0.018); float e = clamp(0.62 + (n - l) * 4.5, 0.0, 1.35); c = mix(c, mix(uH * 0.62 + uZ * 0.12, uL * 0.55 + uH * 0.62, e) * (1.0 + pow(s, 6.0) * 0.6), k * smoothstep(0.01, 0.14, d.y) * 0.92); }
        c = mix(uSol, c, smoothstep(-0.06, 0.015, d.y)); gl_FragColor = vec4(c * uF, 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return Object.assign(m, { u });
}
/** Lumière d'ambiance tirée du ciel lui-même. */
export function ambiance(rendu: THREE.WebGLRenderer, voute: THREE.Mesh) { const s = new THREE.Scene(), p = voute.parent; s.add(voute); const g = new THREE.PMREMGenerator(rendu), t = g.fromScene(s, 0.02, 0.1, 1000).texture; g.dispose(); p?.add(voute); return t; }
export function soleil(c: Ciel, couleur: number, force: number, portee = 9, carte = 2048) {
  const l = new THREE.DirectionalLight(couleur, force), d = v3(c.soleil).normalize(); l.position.copy(d).multiplyScalar(60); l.castShadow = true; l.shadow.mapSize.set(carte, carte); Object.assign(l.shadow.camera, { left: -portee, right: portee, top: portee, bottom: -portee, near: 5, far: 140 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.radius = 2.5;
  return Object.assign(l, { viser: (p: V3) => { l.target.position.set(...p); l.position.copy(d).multiplyScalar(60).add(l.target.position); l.target.updateMatrixWorld(); } });
}

/* ---------- Végétation ---------- */
/** Dessine une feuille découpée sur fond transparent ; la couleur du vert est étalée sous les bords, pour éviter les liserés. */
function feuille(l: number, h: number, fond: string, dessin: (c: CanvasRenderingContext2D) => void) {
  const a = feuilleVierge(l, h); const c = a.getContext('2d')!; dessin(c);
  const d = c.getImageData(0, 0, l, h), f = feuilleVierge(300, 150).getContext('2d')!; f.fillStyle = fond; f.fillRect(0, 0, 1, 1); const q = f.getImageData(0, 0, 1, 1).data;
  for (let i = 0; i < d.data.length; i += 4) { const k = d.data[i + 3] / 255; if (k < 1) for (let j = 0; j < 3; j++) d.data[i + j] = d.data[i + j] * k + q[j] * (1 - k); }
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), l, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const teinte = (r: number, h: number, s: number, l: number, e = 8) => `hsl(${h + (r - 0.5) * e} ${s}% ${l + (r - 0.5) * 12}%)`;
/** Fronde de fougère : folioles dentées de part et d'autre de la tige, la base en bas. */
export const fronde = (g = 3, h = 88, sat = 42, lum = 27) => feuille(256, 768, `hsl(${h} ${sat}% ${lum}%)`, (c) => { const r = hasard(g); c.translate(128, 764); c.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const t = i / 46, y = -30 - t * 726, L = 118 * Math.sin(Math.min(1, t * 1.25 + 0.16) * Math.PI) ** 0.75 * (1 - t * 0.45); for (const s of [-1, 1]) { c.save(); c.translate(0, y); c.rotate(s * (-0.18 - t * 0.55)); for (let k = 0; k < 13; k++) { const u = k / 13, x = s * (5 + u * L), w = L * 0.105 * (1 - u * 0.75); c.fillStyle = teinte(r(), h, sat, lum + u * 6); for (const v of [-1, 1]) { c.beginPath(); c.ellipse(x + s * w * 0.4, v * w * 0.72, w * 0.95, w * 0.5, s * v * 0.95, 0, 7); c.fill(); } } c.strokeStyle = teinte(r(), h - 8, sat - 6, lum - 4); c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(s * L, 0); c.stroke(); c.restore(); } }
  c.strokeStyle = `hsl(${h - 26} 30% ${lum - 3}%)`; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -740); c.stroke(); });
/** Rameau de conifère, aiguilles serrées. */
export const rameau = (g = 5, h = 96, sat = 30, lum = 21) => feuille(512, 512, `hsl(${h} ${sat}% ${lum}%)`, (c) => { const r = hasard(g); c.translate(256, 508); c.lineCap = 'round';
  const brin = (x: number, y: number, a: number, L: number, n: number) => { const ex = x + Math.sin(a) * L, ey = y - Math.cos(a) * L; c.strokeStyle = `hsl(${h - 60} 28% 20%)`; c.lineWidth = 1 + n * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
    const m = Math.round(L / 3.2); for (let i = 0; i < m; i++) { const t = i / m, px = x + (ex - x) * t, py = y + (ey - y) * t; for (const s of [-1, 1]) { const b = a + s * (0.7 + r() * 0.5), l = (15 + r() * 13) * (1 - t * 0.3); c.strokeStyle = teinte(r(), h, sat, lum + 3, 16); c.lineWidth = 2.3; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(b) * l, py - Math.cos(b) * l); c.stroke(); } }
    if (n > 0) for (let i = 1; i < 8; i++) { const t = 0.12 + i * 0.115; for (const s of [-1, 1]) brin(x + (ex - x) * t, y + (ey - y) * t, a + s * (0.85 + r() * 0.25), L * 0.52 * (1 - t * 0.62), n - 1); } };
  brin(0, 0, 0, 470, 1); });
/** Palme de cycas : longues folioles étroites. */
export const palme = (g = 7, h = 92, sat = 38, lum = 24) => feuille(384, 768, `hsl(${h} ${sat}% ${lum}%)`, (c) => { const r = hasard(g); c.translate(192, 764); c.lineCap = 'round';
  for (let i = 0; i < 74; i++) { const t = i / 74, y = -40 - t * 700, L = 178 * Math.sin(Math.min(1, t * 1.3 + 0.18) * Math.PI) ** 0.55 * (1 - t * 0.3); for (const s of [-1, 1]) { const b = 0.35 + t * 0.55 + (r() - 0.5) * 0.12; c.fillStyle = teinte(r(), h, sat, lum); c.beginPath(); c.moveTo(0, y + 4); c.quadraticCurveTo(s * L * 0.5, y - L * b * 0.35 - 7, s * L, y - L * b); c.quadraticCurveTo(s * L * 0.5, y - L * b * 0.35 + 5, 0, y - 4); c.fill(); } }
  c.strokeStyle = `hsl(${h - 20} 30% ${lum + 6}%)`; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -745); c.stroke(); });
/** Feuillage : découpe nette, vent, lumière qui traverse. */
export function feuillage(t: THREE.Texture, uT: THREE.IUniform, o: { vent?: number; couleur?: number; seuil?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: o.seuil ?? 0.42, side: THREE.DoubleSide, roughness: 0.78, color: o.couleur ?? 0xffffff, alphaToCoverage: true }); const cle = 'feuillage' + JSON.stringify([o.vent, o.seuil]); m.customProgramCacheKey = () => cle;
  m.onBeforeCompile = (s) => { s.uniforms.uTv = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTv; attribute float bois; varying float vHaut;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vHaut = bois;
      { vec3 o = vec3(0.0);
      #ifdef USE_INSTANCING
        o = instanceMatrix[3].xyz;
      #endif
      float f = sin(uTv * 1.3 + o.x * 0.7 + o.z * 0.9 + position.x * 0.8) * 0.6 + sin(uTv * 2.9 + o.x * 1.7 + position.y * 2.3 + position.z * 1.9) * 0.4; transformed.x += f * ${(o.vent ?? 0.03).toFixed(4)} * bois; transformed.y += f * ${((o.vent ?? 0.03) * 0.5).toFixed(4)} * bois; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHaut;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.45));')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n { vec3 L = directionalLights[0].direction; float tr = pow(max(dot(-normalize(vViewPosition), -L) * -1.0, 0.0), 3.0) * 0.0 + max(dot(-normal, L), 0.0) * 0.55; reflectedLight.directDiffuse += tr * directionalLights[0].color * diffuseColor.rgb * vec3(1.0, 1.05, 0.45) * 0.5; }\n#endif`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.38 + 0.62 * smoothstep(0.0, 0.7, vHaut);'); };
  return m;
}
/** Assemble des lames courbes en une seule plante. larg : largeur ; chute : courbure vers le bas. */
export function touffe(lames: { base: V3; cap: number; montee: number; long: number; larg: number; chute: number; vrille?: number }[], seg = 6) {
  const P: number[] = [], N: number[] = [], U: number[] = [], B: number[] = [], I: number[] = [];
  for (const l of lames) { const b0 = P.length / 3, dx = Math.cos(l.cap), dz = Math.sin(l.cap), lx = -dz, lz = dx; let x = 0, y = 0;
    for (let i = 0; i <= seg; i++) { const t = i / seg, a = l.montee - l.chute * t; if (i) { x += Math.cos(a) * l.long / seg; y += Math.sin(a) * l.long / seg; } const nx = -Math.sin(a), ny = Math.cos(a), v = (l.vrille ?? 0) * t;
      for (const s of [-0.5, 0, 0.5]) { const creux = Math.abs(s) * l.larg * 0.28, cx = x + nx * creux, cy = y + ny * creux + s * l.larg * Math.sin(v); P.push(l.base[0] + dx * cx + lx * l.larg * s, l.base[1] + cy, l.base[2] + dz * cx + lz * l.larg * s); N.push(dx * nx, ny, dz * nx); U.push(s + 0.5, t); B.push(0.25 + 0.75 * t); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < 2; k++) { const q = b0 + i * 3 + k; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('bois', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); return g;
}
export const fougere = (g: number, n = 15, long = 0.95) => { const r = hasard(g); return touffe(Array.from({ length: n }, (_, i) => ({ base: [0, 0.02, 0] as V3, cap: (i / n) * 6.283 + r() * 0.5, montee: 0.75 + r() * 0.65, long: long * (0.7 + r() * 0.5), larg: long * 0.3, chute: 1.0 + r() * 0.8 })), 7); };
export const cycas = (g: number, tronc = 0.5, n = 22, long = 1.5) => { const r = hasard(g); return touffe(Array.from({ length: n }, (_, i) => ({ base: [0, tronc, 0] as V3, cap: i * 2.4, montee: 0.2 + (i / n) * 1.15, long: long * (0.8 + r() * 0.35), larg: long * 0.4, chute: 0.75 + r() * 0.5 })), 7); };
/** Houppier de conifère : étages de rameaux, de plus en plus courts vers la cime. */
export const houppier = (g: number, bas: number, haut: number, large: number, n = 90) => { const r = hasard(g); return touffe(Array.from({ length: n }, (_, i) => { const t = (i + r()) / n, L = large * (1 - t) ** 0.72 * (0.7 + r() * 0.5) + 0.35; return { base: [0, bas + (haut - bas) * t, 0] as V3, cap: i * 2.399 + r() * 0.4, montee: 0.15 + t * 0.9 - 0.2, long: L, larg: L * 0.85, chute: 0.65 + r() * 0.3, vrille: (r() - 0.5) * 0.9 }; }), 3); };
export function tronc(h: number, r0: number, g = 1, cotes = 12) { const r = hasard(g), a = r() * 6, geo = new THREE.CylinderGeometry(1, 1, h, cotes, 14, true); geo.translate(0, h / 2, 0); const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.min(1, y / h), k = Math.atan2(p.getZ(i), p.getX(i)), pied = Math.exp(-y / (r0 * 2.2)); const R = r0 * ((1 - t) ** 0.8 * 0.96 + 0.04 + pied * (0.75 + 0.45 * Math.sin(k * 4 + a))); p.setXYZ(i, Math.cos(k) * R + Math.sin(t * 3 + a) * r0 * 0.3 * t, y - 0.1, Math.sin(k) * R + Math.cos(t * 2.4 + a) * r0 * 0.25 * t); } geo.computeVertexNormals(); return geo; }
/** Pose de nombreux exemplaires d'une même forme. poser rend [x, y, z, cap, taille] ou rien. */
export function semer(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, poser: (i: number) => [number, number, number, number, number] | null, ombre = true) {
  const L: THREE.Matrix4[] = [], o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const q = poser(i); if (!q) continue; o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[3], 0); o.scale.setScalar(q[4]); o.updateMatrix(); L.push(o.matrix.clone()); }
  const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = ombre; m.receiveShadow = true; m.frustumCulled = false; return m;
}
/** Sol : grille plus fine près du centre, altitude donnée par h(x, z). */
export function terrain(h: (x: number, z: number) => number, taille = 160, n = 150) {
  const g = new THREE.PlaneGeometry(2, 2, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const f = (u: number) => Math.sign(u) * (Math.abs(u) * 0.22 + Math.abs(u) ** 3 * 0.78) * taille / 2, x = f(p.getX(i)), z = f(p.getZ(i)); p.setXYZ(i, x, h(x, z), z); } g.computeVertexNormals(); return g;
}
/** Bruit doux, pour les altitudes. */
export function onde(x: number, z: number) { return Math.sin(x * 0.31 + Math.sin(z * 0.23) * 1.7) * 0.5 + Math.sin(z * 0.37 + Math.sin(x * 0.19 + 2) * 2.1) * 0.35 + Math.sin((x + z) * 0.83 + Math.sin(z * 0.7) * 1.3) * 0.15; }
/** Poussières, pollen ou cendres qui dérivent dans une boîte. */
export function poussiere(n: number, boite: V3, centre: V3, taille: number, couleur: number, chute: number, uT: THREE.IUniform, opacite = 0.6) {
  const r = hasard(9), p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = r(); p[i * 3 + 1] = r(); p[i * 3 + 2] = r(); k[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1)); const u = { uT, uO: { value: opacite }, uC: { value: new THREE.Color(couleur) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `uniform float uT; attribute float k; varying float vK; void main(){ vK = k; vec3 q = position; q.y = fract(q.y - uT * ${chute.toFixed(4)} * (0.6 + 0.8 * k)); q.x = fract(q.x + 0.02 * sin(uT * 0.5 + k * 40.0) + uT * 0.004); vec4 v = modelViewMatrix * vec4((q - 0.5) * vec3(${boite.join(',')}) + vec3(${centre.join(',')}), 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(${taille.toFixed(3)} * (0.4 + k) * 900.0 / -v.z, 1.0, 26.0); }`,
    fragmentShader: 'uniform float uO; uniform vec3 uC; varying float vK; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC * (0.7 + 0.6 * vK), smoothstep(1.0, 0.1, d) * uO); }' }));
  m.frustumCulled = false; return Object.assign(m, { u });
}

/* ---------- Caméra ---------- */
export interface Vue { de: V3; vers: V3; champ?: number; /** Distance de netteté et force du flou (0 : tout est net). */ net?: number; flou?: number }
/** Caméra qui voyage : elle tourne autour de son sujet plutôt que de couper à travers. */
export class Voyage {
  readonly camera = new THREE.PerspectiveCamera(35, 600 / 640, 0.05, 900); private a: number[] = []; private b: number[] = []; net = 10; flou = 0;
  constructor(private tau = 0.85) {}
  private coder(v: Vue) { const d = [0, 1, 2].map((i) => v.de[i] - v.vers[i]), r = Math.hypot(...d); return [...v.vers, Math.log(r), Math.atan2(d[0], d[2]), Math.asin(d[1] / r), v.champ ?? 32, Math.log(v.net ?? r), v.flou ?? 0]; }
  aller(v: Vue, direct: boolean) { const b = this.coder(v); if (!this.a.length) direct = true; else { while (b[4] - this.a[4] > Math.PI) b[4] -= 2 * Math.PI; while (b[4] - this.a[4] < -Math.PI) b[4] += 2 * Math.PI; } this.b = b; if (direct) this.a = [...b]; }
  image(t: number, dt: number, s: { x: number; y: number }, ampleur = 0.05) {
    if (dt) this.a = this.a.map((x, i) => vers(x, this.b[i], dt, this.tau)); const [x, y, z, l, c, e, f, n, fl] = this.a, r = Math.exp(l), cap = c + s.x * ampleur + Math.sin(t * 0.13) * ampleur * 0.25, el = Math.max(-1.5, Math.min(1.5, e + s.y * ampleur * 0.5 + Math.sin(t * 0.17 + 1) * ampleur * 0.12));
    this.camera.position.set(x + r * Math.cos(el) * Math.sin(cap), y + r * Math.sin(el), z + r * Math.cos(el) * Math.cos(cap)); this.camera.fov = f; this.camera.updateProjectionMatrix(); this.camera.lookAt(x, y, z); this.net = Math.exp(n); this.flou = fl;
  }
}

/* ---------- Plusieurs lieux dans une planche, reliés par un fondu ---------- */
export interface Lieu { groupe: THREE.Object3D; ciel?: Ciel; brume?: number; densite?: number; ambiance?: THREE.Texture; clarte?: number; soleil?: { couleur: number; force: number; vise: V3; portee?: number } }
export class Lieux {
  private voile: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private ici = ''; private va = ''; private vue?: Vue; private k = 0; private sud: THREE.DirectionalLight;
  constructor(private scene: THREE.Scene, private voyage: Voyage, private L: Record<string, Lieu>, carte = 2048) {
    this.voile = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uK: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uK; void main(){ gl_FragColor = vec4(0.012, 0.010, 0.009, uK); }' }));
    this.voile.frustumCulled = false; this.voile.renderOrder = 100; scene.add(this.voile); scene.fog = new THREE.FogExp2(0x888888, 0.0001);
    const s = (this.sud = new THREE.DirectionalLight(0xffffff, 3)); s.castShadow = true; s.shadow.mapSize.set(carte, carte); s.shadow.camera.near = 5; s.shadow.camera.far = 140; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.025; s.shadow.radius = 2.5; scene.add(s, s.target); for (const l of Object.values(L)) scene.add(l.groupe);
  }
  get lieu() { return this.ici; }
  private poser(n: string) { this.ici = n; for (const [k, l] of Object.entries(this.L)) l.groupe.visible = k === n; const l = this.L[n], f = this.scene.fog as THREE.FogExp2; f.color.set(l.brume ?? 0); f.density = l.densite ?? 0.00001; if (l.ambiance) this.scene.environment = l.ambiance; this.scene.environmentIntensity = l.clarte ?? 0.6;
    const s = this.sud; if (l.soleil && l.ciel) { const p = l.soleil.portee ?? 9, d = v3(l.ciel.soleil).normalize(); s.color.set(l.soleil.couleur); s.intensity = l.soleil.force; s.target.position.set(...l.soleil.vise); s.position.copy(d).multiplyScalar(60).add(s.target.position); Object.assign(s.shadow.camera, { left: -p, right: p, top: p, bottom: -p }); s.shadow.camera.updateProjectionMatrix(); s.target.updateMatrixWorld(); } else s.intensity = 0; }
  aller(n: string, v: Vue, direct: boolean) { this.va = n; this.vue = v; if (direct || !this.ici) { this.poser(n); this.voyage.aller(v, true); this.k = 0; } else if (n === this.ici) this.voyage.aller(v, false); }
  image(dt: number) { if (this.va !== this.ici) { this.k = Math.min(1, this.k + dt / 0.38); if (this.k >= 1) { this.poser(this.va); this.voyage.aller(this.vue!, true); } } else this.k = Math.max(0, this.k - dt / 0.7); const k = this.k; this.voile.material.uniforms.uK.value = k * k * (3 - 2 * k); this.voile.visible = k > 0.001; }
}
/** Image pleine page calculée par pixel, placée derrière tout le reste. p : coordonnées du dessin (600 × 640, y vers le bas). */
export function toile(code: string, u: Record<string, THREE.IUniform>) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: u, vertexShader: plein, fragmentShader: code })); m.frustumCulled = false; m.renderOrder = -30; return m; }

/** Un vol d'oiseaux au loin : chaque aile bat dans le nuanceur. */
export function volee(n: number, uT: THREE.IUniform, centre: V3, couleur: number, o: { taille?: number; etendue?: V3; rythme?: number } = {}) {
  const g = new THREE.BufferGeometry(), P: number[] = [], A: number[] = []; const t = (a: number[], b: number[], c: number[], x: number[]) => { P.push(...a, ...b, ...c); A.push(...x); };
  t([-0.5, 0, 0], [0.35, 0, 0.07], [0.35, 0, -0.07], [0, 0, 0]); t([-0.3, 0, 0.05], [0.12, 0, 0.05], [0.02, 0, 0.5], [0, 0, 0.5]); t([0.12, 0, 0.05], [0.24, 0, 0.98], [0.02, 0, 0.5], [0, 1, 0.5]); t([-0.3, 0, -0.05], [0.02, 0, -0.5], [0.12, 0, -0.05], [0, 0.5, 0]); t([0.12, 0, -0.05], [0.02, 0, -0.5], [0.24, 0, -0.98], [0, 0.5, 1]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aile', new THREE.Float32BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT, uC: { value: new THREE.Color(couleur) } }, vertexShader: `attribute float aile; uniform float uT; void main(){ vec3 p = position; float k = instanceMatrix[3].x * 3.7 + instanceMatrix[3].y * 5.1; p.y += sin(uT * ${(o.rythme ?? 7).toFixed(1)} + k - aile * 0.7) * aile * 0.55; vec4 w = instanceMatrix * vec4(p, 1.0); w.x += sin(uT * 0.21 + k * 0.1) * 0.7; w.y += sin(uT * 0.6 + k) * 0.12; gl_Position = projectionMatrix * modelViewMatrix * w; }`, fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, 1.0); }' });
  const vol = new THREE.InstancedMesh(g, m, n), r = hasard(21), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < n; i++) { e.set(0.25 + r() * 0.3, 0.2 + r() * 0.3, 0); const s = (0.17 + r() * 0.1) * (o.taille ?? 1), E = o.etendue ?? [10, 2.6, 4]; M.compose(new THREE.Vector3(centre[0] + (r() - 0.5) * E[0], centre[1] + (r() - 0.5) * E[1], centre[2] + (r() - 0.5) * E[2]), q.setFromEuler(e), new THREE.Vector3(s, s, s)); vol.setMatrixAt(i, M); } vol.frustumCulled = false; return Object.assign(vol, { teinte: m.uniforms.uC.value as THREE.Color });
}
