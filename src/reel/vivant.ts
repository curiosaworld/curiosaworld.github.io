/* Le corps de l'intérieur : chairs humides, verre anatomique, vues au microscope électronique, tunnels et globules. */
import * as THREE from 'three';
import { studio } from './matiere';
import type { Outils, Plan, Souris } from './moteur';
import { ambiance, ciel, hasard, Lieux, Voyage, type Ciel, type Lieu, type V3, type Vue } from './monde';

/* ---------- Matières ---------- */
export interface Tissu {
  couleur?: number; /** Couleurs du modèle. */ teintes?: boolean; echelle?: number; relief?: number; nuance?: number; etire?: number; rug?: number; /** Vernis humide, de 0 à 1. */ humide?: number;
  /** Lumière qui traverse les bords fins. */ liseré?: number; force?: number; /** Diffusion sous la surface. */ sss?: number;
  /** Verre : opacité de face, puis de profil. */ verre?: [number, number]; double?: boolean; envers?: boolean; /** Vue au microscope électronique. */ meb?: number;
  /** GLSL : modifie col, em, rug, alpha ; lit p, n, b, b2, fr, uT. */ retouche?: string; /** GLSL : modifie transformed ; lit position, normal, uT. */ sommet?: string; u?: Record<string, THREE.IUniform>; tete?: string;
}
export type Tisseur = (o: Tissu) => THREE.MeshPhysicalMaterial;
export const tisseur = (bruit: THREE.Texture, uT: THREE.IUniform): Tisseur => (o) => {
  const m = new THREE.MeshPhysicalMaterial({ color: o.couleur ?? 0xffffff, vertexColors: !!o.teintes, roughness: o.rug ?? 0.5, clearcoat: o.humide ?? 0, clearcoatRoughness: 0.22, transparent: !!o.verre, depthWrite: !o.verre, side: o.envers ? THREE.BackSide : o.double ? THREE.DoubleSide : THREE.FrontSide });
  const u = { ...(o.u ?? {}) }, f = (x: number) => x.toFixed(4), cle = 'tissu' + JSON.stringify({ ...o, u: Object.keys(u), couleur: 0, liseré: 0, force: 0, meb: !!o.meb }); m.customProgramCacheKey = () => cle;
  m.onBeforeCompile = (s) => {
    const decl = Object.keys(u).map((k) => `uniform ${(u[k].value as { isColor?: boolean })?.isColor ? 'vec3' : (u[k].value as { isVector4?: boolean })?.isVector4 ? 'vec4' : 'float'} ${k};`).join(' ');
    Object.assign(s.uniforms, { uBr: { value: bruit }, uT, uLi: { value: new THREE.Color(o.liseré ?? 0) }, uFo: { value: o.force ?? 1 }, uMe: { value: o.meb ?? 0 }, ...u });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj, vNb; varying float vGr; uniform float uT; ${decl} ${o.tete ?? ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vObj = position; vNb = normal; vGr = 0.0;
      #ifdef USE_INSTANCING
        vGr = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
      #endif
      { ${o.sommet ?? ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj, vNb; varying float vGr; uniform float uT, uFo, uMe; uniform vec3 uLi; uniform sampler2D uBr; ${decl} ${o.tete ?? ''} vec3 gEm; float gRug, gH, gFr;
        vec4 tri(vec3 q, vec3 w){ return texture2D(uBr, q.zy) * w.x + texture2D(uBr, q.xz) * w.y + texture2D(uBr, q.xy) * w.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = vObj, n = normalize(vNb), w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; ${o.teintes ? 'diffuseColor.rgb *= pow(max(vColor.rgb, 0.0), vec3(1.2));' : ''}
          vec4 b = tri(p * ${f(o.echelle ?? 0.5)} * vec3(1.0, ${f(o.etire ?? 1)}, 1.0) + vGr * 3.7, w), b2 = tri(p * ${f((o.echelle ?? 0.5) * 4.3)} + 0.37, w); float fr = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); gFr = fr;
          gH = b.b * 0.55 + b.r * 0.25 + b2.b * 0.24; vec3 col = diffuseColor.rgb * (1.0 + (gH - 0.6) * ${f(o.nuance ?? 0.5)}), em = uLi * uFo * (0.12 + 0.88 * pow(fr, 2.4)); float rug = roughness + (b2.a - 0.4) * 0.25, alpha = ${o.verre ? `mix(${f(o.verre[0])}, ${f(o.verre[1])}, pow(fr, 1.8))` : '1.0'};
          { ${o.retouche ?? ''} } diffuseColor.rgb = max(col, 0.0); diffuseColor.a *= clamp(alpha, 0.0, 1.0); gEm = em; gRug = clamp(rug, 0.06, 1.0); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRug;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += gEm;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float hx = dFdx(gH) * ${f(o.relief ?? 0.05)}, hy = dFdy(gH) * ${f(o.relief ?? 0.05)}; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 q = abs(det) * normal - sign(det) * (hx * r1 + hy * r2); float l = dot(q, q); if (l > 1e-20) normal = q / sqrt(l); }`)
      .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\n vec3 clearcoatNormal = normalize(mix(nonPerturbedNormal, normal, 0.6));\n#endif')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n { float l = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += directionalLights[0].color * (max(l + 0.55, 0.0) / 1.55 - max(l, 0.0)) * diffuseColor.rgb * vec3(1.0, 0.42, 0.34) * ${f(o.sss ?? 0.18)}; }\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if (!(dot(outgoingLight, vec3(1.0)) < 1e5)) outgoingLight = vec3(0.0);\n#include <opaque_fragment>');
    if (o.meb) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float e = 1.0 - abs(dot(normal, normalize(vViewPosition))); outgoingLight = diffuseColor.rgb * uMe * (0.10 + 0.95 * pow(e, 1.5) + 0.42 * max(dot(normal, normalize(vec3(-0.5, 0.75, 0.35))), 0.0)) * (0.75 + 0.5 * gH) + gEm; }\n#include <opaque_fragment>`);
  };
  return m;
};

/** Fond d'un milieu vivant : dégradé profond, halo de lumière, taches floues en suspension. */
export function milieu(bruit: THREE.Texture, uT: THREE.IUniform, o: { haut: number; bas: number; halo: number; dir?: V3; force?: number; bulles?: number }) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uB: { value: bruit }, uT, uH: { value: new THREE.Color(o.haut) }, uK: { value: new THREE.Color(o.bas) }, uL: { value: new THREE.Color(o.halo) }, uD: { value: new THREE.Vector3(...(o.dir ?? [-0.4, 0.5, -0.8])).normalize() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 q = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = q.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uB; uniform vec3 uH, uK, uL, uD; uniform float uT; void main(){ vec3 d = normalize(vD); float s = max(dot(d, uD), 0.0); vec2 q = vec2(atan(d.x, -d.z) * 0.6, d.y); vec4 b = texture2D(uB, q * 0.24 + uT * 0.0012), e = texture2D(uB, q * 0.6 - uT * 0.0016 + 0.3); vec3 c = mix(uK, uH, smoothstep(-0.7, 0.8, d.y + (b.r - 0.5) * 0.9)); c *= 0.72 + 0.6 * e.r; c += uL * (pow(s, 3.0) * 0.45 + pow(s, 14.0) * 0.5) * ${(o.force ?? 1).toFixed(2)};
      for (int i = 0; i < ${o.bulles ?? 14}; i++) { float I = float(i); vec2 z = vec2(fract(sin(I * 91.7) * 453.5) * 3.0 - 1.5, fract(sin(I * 47.3) * 917.1) * 2.2 - 1.1 + 0.05 * sin(uT * 0.12 + I)); float r = 0.05 + 0.10 * fract(I * 0.618), l = length((q - z) * vec2(1.0, 1.05)); c += uL * smoothstep(r, r * 0.72, l) * (0.55 + 0.45 * smoothstep(r * 0.5, r, l)) * 0.055; } gl_FragColor = vec4(c, 1.0); }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}

/* ---------- Formes ---------- */
/** Déplace une surface le long de ses normales, puis les recalcule. */
export function bosse<T extends THREE.BufferGeometry>(g: T, f: (x: number, y: number, z: number) => number): T { const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = f(x, y, z); p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d); } g.computeVertexNormals(); return g; }
/** Boule lisse sans couture ni pôles (icosaèdre soudé). */
const boules = new Map<string, THREE.BufferGeometry>();
/** Sphère régulière, sommets partagés. Chaque taille n'est calculée qu'une fois ; on en rend une copie. */
export function boule(r: number, detail = 24) { const nom = `${r}/${detail}`, deja = boules.get(nom); if (deja) return deja.clone(); const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position as THREE.BufferAttribute, M = new Map<number, number>(), P: number[] = [], I: number[] = [], e = 1e4 / r; for (let i = 0; i < p.count; i++) { const k = ((Math.round(p.getX(i) * e) + 1e4) * 20001 + Math.round(p.getY(i) * e) + 1e4) * 20001 + Math.round(p.getZ(i) * e) + 1e4; let j = M.get(k); if (j === undefined) { j = P.length / 3; M.set(k, j); P.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(j); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((v) => v / r), 3)); o.setIndex(I); boules.set(nom, o); return o.clone(); }
export const courbe = (P: V3[]) => new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
/** Tube dont le rayon varie : r(t le long, angle). */
export function tuyau(P: V3[] | THREE.Curve<THREE.Vector3>, r: (t: number, a: number) => number, n = 120, k = 24) { const c = Array.isArray(P) ? courbe(P) : P; c.arcLengthDivisions = Math.min(200, Math.max(40, n * 3)); const g = new THREE.TubeGeometry(c, n, 1, k), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, v); for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j, R = r(i / n, (j / k) * 2 * Math.PI); p.setXYZ(q, v.x + (p.getX(q) - v.x) * R, v.y + (p.getY(q) - v.y) * R, v.z + (p.getZ(q) - v.z) * R); } } g.computeVertexNormals(); const N = g.attributes.normal as THREE.BufferAttribute, a = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const q = i * (k + 1), z = q + k; a.set(N.getX(q) + N.getX(z), N.getY(q) + N.getY(z), N.getZ(q) + N.getZ(z)).normalize(); N.setXYZ(q, a.x, a.y, a.z); N.setXYZ(z, a.x, a.y, a.z); } return g; }
/** Un globule rouge : disque creusé des deux côtés, diamètre 2. */
export function globule(seg = 28) { const P: THREE.Vector2[] = [], h = (r: number) => 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.27 + 1.55 * r * r - 0.95 * r ** 4), n = 12; for (let i = 0; i <= n; i++) { const r = Math.sin((i / n) * Math.PI / 2); P.push(new THREE.Vector2(r, -h(r))); } for (let i = n - 1; i >= 0; i--) { const r = Math.sin((i / n) * Math.PI / 2); P.push(new THREE.Vector2(r, h(r))); } const g = new THREE.LatheGeometry(P, seg); g.computeVertexNormals(); return g; }
let graine = 0;
/** Pose des exemplaires ; poser règle o (position, rotation, taille) et rend false pour en sauter un. */
export function essaim(geo: THREE.BufferGeometry, mat: THREE.Material, n: number, poser: (i: number, o: THREE.Object3D, r: () => number) => boolean | void, ombre = true) { const r = hasard(n * 7 + 3 + 101 * graine++), o = new THREE.Object3D(), L: THREE.Matrix4[] = []; for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); if (poser(i, o, r) === false) continue; o.updateMatrix(); L.push(o.matrix.clone()); } const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; m.castShadow = m.receiveShadow = ombre; return m; }
/** Repose les exemplaires à chaque image. */
export function animer(m: THREE.InstancedMesh, poser: (i: number, o: THREE.Object3D) => void) { const o = new THREE.Object3D(); for (let i = 0; i < m.count; i++) { o.scale.setScalar(1); o.rotation.set(0, 0, 0); poser(i, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }
/** Hasard stable par numéro. */
export const h1 = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 1.3) * 43758.5453; return v - Math.floor(v); };
/** Sépare un modèle selon son attribut « genre » ; les sommets restent partagés. */
export function parGenre(g: THREE.BufferGeometry) { const a = g.attributes.genre as THREE.InterleavedBufferAttribute, I = g.index!, L: Record<number, number[]> = {}; for (let i = 0; i < I.count; i += 3) { const k = Math.round(a.getX(I.getX(i))); (L[k] ??= []).push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); } return Object.fromEntries(Object.entries(L).map(([k, l]) => { const o = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) o.setAttribute(n, g.attributes[n]); o.setIndex(l); return [k, o]; })) as Record<number, THREE.BufferGeometry>; }
/** Points lumineux en suspension, animés dans le nuanceur. bouge : GLSL qui modifie q ; lit k (hasard) et uT. */
export function grains(uT: THREE.IUniform, n: number, couleur: number, taille: number, poser: (i: number, r: () => number) => V3, bouge = '', opacite = 0.9) { const r = hasard(n + 11), P = new Float32Array(n * 3), K = new Float32Array(n); for (let i = 0; i < n; i++) { P.set(poser(i, r), i * 3); K[i] = r(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('k', new THREE.BufferAttribute(K, 1)); const u = { uT, uC: { value: new THREE.Color(couleur) }, uO: { value: opacite } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `uniform float uT; attribute float k; varying float vK; void main(){ vec3 q = position; vK = 1.0; ${bouge} vec4 v = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(${taille.toFixed(4)} * (0.6 + 0.8 * k) * 1100.0 / -v.z, 1.5, 60.0); }`, fragmentShader: 'uniform vec3 uC; uniform float uO; varying float vK; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC * (0.8 + 2.2 * smoothstep(0.4, 0.0, d)), pow(max(1.0 - d, 0.0), 1.6) * uO * vK); }' })); m.frustumCulled = false; return Object.assign(m, { u }); }

/* ---------- La planche : plusieurs sites, une caméra ---------- */
export interface Site { groupe: THREE.Object3D; /** Ciel de plein air : il éclaire la scène. */ ciel?: Ciel; brume?: number; densite?: number; clarte?: number; /** Direction, couleur et force de la lumière principale. */ cle?: [V3, number, number]; vise?: V3; portee?: number; lampes?: [V3, number, number, number][]; etape?: (n: number, direct: boolean) => void; image?: (t: number, dt: number, s: Souris) => void }
export interface Aide extends Outils { scene: THREE.Scene; camera: THREE.PerspectiveCamera; uT: THREE.IUniform<number>; tissu: Tisseur; M: (g: THREE.BufferGeometry, m: THREE.Material, p?: V3, parent?: THREE.Object3D) => THREE.Mesh; fond: (o: Parameters<typeof milieu>[2]) => THREE.Mesh }
export function planche(o: Outils, vues: [string, Vue][], monter: (a: Aide) => Promise<Record<string, Site>>, r: { tau?: number; ampleur?: number } = {}): Plan {
  const scene = new THREE.Scene(), voyage = new Voyage(r.tau ?? 1.1), uT = { value: 0 }; let S: Record<string, Site> = {}, lieux: Lieux | undefined, but: [number, boolean] = [1, true], ici = ''; const voutes: THREE.IUniform[] = []; scene.environment = studio(o.rendu); o.rendu.localClippingEnabled = true;
  const lampes = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 20, 1.6); scene.add(l); return l; });
  const aller = (n: number, d: boolean) => { const v = vues[n] ?? vues[1]; lieux!.aller(v[0], v[1], d); for (const s of Object.values(S)) s.etape?.(n, d); };
  const M: Aide['M'] = (g, m, p = [0, 0, 0], parent) => { const q = new THREE.Mesh(g, m); q.position.set(...p); q.castShadow = q.receiveShadow = !(m as THREE.Material).transparent; parent?.add(q); return q; };
  return {
    scene, camera: voyage.camera, post: true, ombres: true, net: () => ({ net: voyage.net, flou: voyage.flou }),
    charger: async () => {
      S = await monter({ ...o, scene, camera: voyage.camera, uT, tissu: tisseur(o.bruit, uT), M, fond: (q) => milieu(o.bruit, uT, q) }); const env = scene.environment!, amb: Record<string, THREE.Texture> = {}; for (const [k, s] of Object.entries(S)) if (s.ciel) { const v = ciel(o.bruit, s.ciel); s.groupe.add(v); voutes.push(v.u.uT); amb[k] = ambiance(o.rendu, v); }
      lieux = new Lieux(scene, voyage, Object.fromEntries(Object.entries(S).map(([k, s]): [string, Lieu] => { const c = s.cle ?? [[-0.5, 0.8, 0.6], 0xfff1e2, 3]; return [k, { groupe: s.groupe, ciel: s.ciel ?? { soleil: c[0], zenith: 0, horizon: 0, lueur: 0 }, brume: s.brume ?? s.ciel?.horizon, densite: s.densite, ambiance: amb[k] ?? env, clarte: s.clarte ?? 0.5, soleil: { couleur: c[1], force: c[2], vise: s.vise ?? [0, 0, 0], portee: s.portee ?? 5 } }]; })), o.niveau === 'haut' ? 1536 : 1024); aller(...but);
    },
    etape: (n, d) => { but = [n, d]; if (lieux) aller(n, d); },
    image: (t, dt, s) => { uT.value = t; for (const v of voutes) v.value = t; if (!lieux) return; lieux.image(dt); if (lieux.lieu !== ici) { ici = lieux.lieu; lampes.forEach((l, i) => { const q = S[ici].lampes?.[i]; l.intensity = q ? q[2] : 0; if (q) { l.position.set(...q[0]); l.color.set(q[1]); l.distance = q[3]; } }); } voyage.image(t, dt, s, r.ampleur ?? 0.09); S[ici].image?.(t, dt, s); S[ici].lampes?.forEach((q, i) => (lampes[i].intensity = q[2])); },
  };
}
