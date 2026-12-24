/* Boîte à outils des chantiers et des ateliers : personnages au travail, foules, bois, cordes, métaux, papiers. */
import { feuilleVierge } from './toile';
import * as THREE from 'three';
import { creature, ecailles, modele, pbr, peau, photo, type Creature, type Pbr, type Photo, type V3 } from './monde';
import { tuyau, type Aide } from './vivant';

export type Os = Creature['os']; export type Geste = (t: number, o: Os) => void;
const PAIRE = [['G', 1], ['D', -1]] as const;
/* ---------- Gestes ---------- */
export const marche = (v = 4.8, ph = 0, k = 1): Geste => (t, o) => { const a = t * v + ph; for (const [n, s] of PAIRE) { o['cuisse' + n].rotation.z = 0.38 * k * s * Math.sin(a); o['tibia' + n].rotation.z = 0.32 * k + 0.30 * k * s * Math.sin(a - 1.2); o['bras' + n].rotation.z = -0.34 * k * s * Math.sin(a); o['avant' + n].rotation.z = -0.35; } };
/** Hale une corde, penché en avant, les mains devant la poitrine. */
export const hale = (v = 2.6, ph = 0): Geste => (t, o) => { marche(v, ph, 1.15)(t, o); const p = 0.42 + 0.05 * Math.sin((t * v + ph) * 2); o.torse.rotation.z = p; o.tete.rotation.z = -0.25; for (const [n, s] of PAIRE) { o['cuisse' + n].rotation.z += 0.12; o['bras' + n].rotation.z = -0.55 - p * 0.4; o['bras' + n].rotation.x = -0.12 * s; o['avant' + n].rotation.z = -1.35; o['avant' + n].rotation.y = 0.55 * s; } };
/** Porte une charge sur l'épaule. */
export const porte = (v = 4, ph = 0): Geste => (t, o) => { marche(v, ph)(t, o); o.brasG.rotation.z = -2.2; o.avantG.rotation.z = -1.5; o.torse.rotation.z = 0.06; };
/** Debout, travaille des deux mains à hauteur de poitrine. */
export const oeuvre = (v = 1.6, ph = 0, b = -0.75, a = -1.0, k = 0.12): Geste => (t, o) => { const q = Math.sin(t * v + ph), r = Math.sin(t * v * 0.7 + ph + 1); o.brasG.rotation.z = b + k * q; o.avantG.rotation.z = a - k * r; o.brasD.rotation.z = b - 0.05 + k * r; o.avantD.rotation.z = a + k * q; o.torse.rotation.z = 0.10; o.tete.rotation.z = 0.28 + 0.03 * r; o.tete.rotation.y = 0.06 * Math.sin(t * 0.5 + ph); };
/** Assis : cuisses à l'horizontale. */
export const assis = (o: Os) => { for (const [n, s] of PAIRE) { o['cuisse' + n].rotation.z = -1.45; o['cuisse' + n].rotation.x = -0.05 * s; o['tibia' + n].rotation.z = 1.45; } };
/** Avance d'un quadrupède ; k : ampleur ; galop. */
export const quatrePattes = (v = 3, ph = 0, k = 1, galop = false): Geste => (t, o) => { const a = t * v + ph, L: [string, number][] = galop ? [['avG', 0], ['avD', 0.7], ['arG', 3.0], ['arD', 3.6]] : [['avG', 0], ['arD', 0.5], ['avD', 3.14], ['arG', 3.64]]; for (const [n, d] of L) { const ar = n[1] === 'r', s = Math.sin(a + d), b = ar ? 'arb' + n[2] : 'avb' + n[2]; o[n].rotation.z = (galop ? 0.62 : 0.30) * k * s; o[b].rotation.z = (ar ? -1 : 1) * Math.max(0, Math.sin(a + d - 1.3)) * (galop ? 1.25 : 0.55) * k; } o.cou.rotation.z = (galop ? 0.16 : 0.05) * Math.sin(a * (galop ? 1 : 2)); o.tete.rotation.z = -(galop ? 0.10 : 0.03) * Math.sin(a * (galop ? 1 : 2)); o.queue.rotation.z = galop ? 0.8 + 0.2 * Math.sin(a) : 0.05; o.queue.rotation.x = 0.16 * Math.sin(t * 1.7 + ph); o.corps.rotation.z = galop ? 0.06 * Math.sin(a + 1.2) : 0; };

export type Metiers = Awaited<ReturnType<typeof metiers>>;
export async function metiers(a: Aide, noms: string[], photos: string[]) {
  const { rendu, bruit, M } = a, ec = ecailles(rendu), mPeau = peau(ec, bruit, { echelle: 3, relief: 0.1 }), vus: { c: Creature; f: Geste; site: THREE.Object3D }[] = [], foules: { site: THREE.Object3D; m: THREE.InstancedMesh[]; g: THREE.BufferGeometry[]; v: number }[] = [];
  const [lm, lp] = await Promise.all([Promise.all(noms.map(modele)), Promise.all(photos.map((p) => photo(rendu, p)))]), mod = Object.fromEntries(noms.map((n, i) => [n, lm[i]])), ph = Object.fromEntries(photos.map((n, i) => [n, lp[i]])) as Record<string, Photo>;
  const mat = (id: string, o: Partial<Pbr> = {}, base: THREE.MeshStandardMaterialParameters = {}) => pbr(ph[id], bruit, { echelle: 0.5, relief: 1, ...o }, base);
  const metal = (couleur: number, rug = 0.34, nuance = 0.35) => a.tissu({ couleur, rug, echelle: 1.7, relief: 0.004, nuance, sss: 0, retouche: 'rug += (b.g - 0.5) * 0.35;' }); const metalise = <T extends THREE.MeshPhysicalMaterial>(m: T, k = 1) => { m.metalness = k; m.envMapIntensity = 1.5; return m; };
  /** Un personnage ou un animal animé ; f reçoit le temps et les os. */
  const perso = (nom: string, site: THREE.Object3D, p: V3, ry: number, f: Geste, s = 1, parent: THREE.Object3D = site) => { const c = creature(mod[nom], mPeau); c.groupe.position.set(...p); c.groupe.rotation.y = ry; c.groupe.scale.setScalar(s); parent.add(c.groupe); vus.push({ c, f, site }); return c; };
  /** Une foule : quelques poses calculées d'avance, distribuées en décalé. poser rend [x, y, z, cap, taille]. */
  const foule = (nom: string, site: THREE.Object3D, n: number, f: Geste, periode: number, poser: (i: number) => [number, number, number, number, number], parent: THREE.Object3D = site) => { const K = 8, c = creature(mod[nom], mPeau), P = c.corps.geometry.attributes.position, v = new THREE.Vector3(), g = Array.from({ length: K }, (_, k) => { f((k / K) * periode, c.os); c.groupe.updateMatrixWorld(true); const q = c.corps.geometry.clone(), t = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); c.corps.applyBoneTransform(i, v); t.set([v.x, v.y, v.z], i * 3); } for (const x of ['skinIndex', 'skinWeight']) q.deleteAttribute(x); q.setAttribute('position', new THREE.BufferAttribute(t, 3)); q.deleteAttribute('normal'); q.computeVertexNormals(); return q; });
    const o = new THREE.Object3D(), m = g.map((q, k) => { const L: THREE.Matrix4[] = []; for (let i = k; i < n; i += K) { const [x, y, z, r, s] = poser(i); o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); L.push(o.matrix.clone()); } const im = new THREE.InstancedMesh(q, mPeau, Math.max(1, L.length)); im.count = L.length; L.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im; }); foules.push({ site, m, g, v: K / periode }); return m; };
  const image = (t: number) => { for (const x of vus) if (x.site.visible) x.f(t, x.c.os); for (const q of foules) if (q.site.visible) { const d = Math.floor(t * q.v); q.m.forEach((m, k) => (m.geometry = q.g[(((k * 3 + d) % 8) + 8) % 8])); } };
  /** Poutre de a à b, fil du bois dans la longueur ; chanfrein. */
  const poutre = (g: THREE.Object3D, m: THREE.Material, p: V3, q: V3, l: number, e = l, c = Math.min(l, e) * 0.08) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), h = A.distanceTo(B), o = M(pave(l, h, e, c), m, undefined, g); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
  /** Tige ronde de a à b. */
  const tige = (g: THREE.Object3D, m: THREE.Material, p: V3, q: V3, r: number, r2 = r, k = 14) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), h = A.distanceTo(B), o = M(new THREE.CylinderGeometry(r2, r, h, k), m, undefined, g); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
  const mCorde = a.tissu({ couleur: 0x9c7a4c, rug: 0.9, echelle: 3, nuance: 0.5, retouche: 'col *= 0.62 + 0.5 * abs(sin(p.x * 60.0 + p.y * 80.0 + p.z * 60.0));' });
  const corde = (g: THREE.Object3D, P: V3[], r = 0.02, m: THREE.Material = mCorde) => M(tuyau(P, () => r, P.length * 12, 7), m, undefined, g);
  return { mod, ph, mat, metal: (c: number, r?: number, n?: number) => metalise(metal(c, r, n)), perso, foule, image, poutre, tige, corde, mCorde, mPeau };
}
/** Bloc aux arêtes adoucies, centré. */
export function pave(l: number, h: number, p: number, c = Math.min(l, h, p) * 0.06) { const X = l / 2, Y = h / 2, Z = p / 2, P: number[] = [], N: number[] = [], V = (s: number[], ax: number): V3 => { const q: V3 = [s[0] * (X - c), s[1] * (Y - c), s[2] * (Z - c)]; q[ax] += s[ax] * c; return q; }, S = [-1, 1], tri = (A: V3, B: V3, C: V3, n: V3) => { const u = [0, 1, 2].map((i) => B[i] - A[i]), v = [0, 1, 2].map((i) => C[i] - A[i]), d = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; P.push(...A, ...(d > 0 ? B : C), ...(d > 0 ? C : B)); const l2 = Math.hypot(...n); for (let i = 0; i < 3; i++) N.push(n[0] / l2, n[1] / l2, n[2] / l2); }, quad = (A: V3, B: V3, C: V3, D: V3, n: V3) => { tri(A, B, C, n); tri(A, C, D, n); };
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3, s3 = (a: number, b: number, d: number) => { const s = [0, 0, 0]; s[ax] = a; s[u] = b; s[v] = d; return s; }; for (const a of S) { const n: V3 = [0, 0, 0]; n[ax] = a; quad(V(s3(a, -1, -1), ax), V(s3(a, 1, -1), ax), V(s3(a, 1, 1), ax), V(s3(a, -1, 1), ax), n); } for (const a of S) for (const b of S) { const n: V3 = [0, 0, 0]; n[ax] = a; n[u] = b; quad(V(s3(a, b, -1), ax), V(s3(a, b, 1), ax), V(s3(a, b, 1), u), V(s3(a, b, -1), u), n); } }
  for (const a of S) for (const b of S) for (const d of S) tri(V([a, b, d], 0), V([a, b, d], 1), V([a, b, d], 2), [a, b, d]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; }
/** Papier, écran ou tableau dessiné. */
export function dessin(l: number, h: number, f: (c: CanvasRenderingContext2D) => void) { const a = feuilleVierge(l, h); f(a.getContext('2d')!); const t = new THREE.CanvasTexture(a); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** Profil tourné autour de l'axe y : [rayon, hauteur]. */
export const tourne = (P: [number, number][], k = 40) => { const g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), k); g.computeVertexNormals(); return g; };
/** Silhouette extrudée, bords adoucis. */
export const decoupe = (P: [number, number][], e: number, b = 0.01, trous: [number, number][][] = []) => { const s = new THREE.Shape(P.map((p) => new THREE.Vector2(...p))); s.holes.push(...trous.map((t) => new THREE.Path(t.map((p) => new THREE.Vector2(...p))))); const g = new THREE.ExtrudeGeometry(s, { depth: e - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 24 }); g.translate(0, 0, -(e - 2 * b) / 2); return g; };
/** Place une foule ou des objets sur l'image : x et y du dessin (600 × 640) d'un point du monde. */
export const repere = (cam: THREE.Camera, p: V3): [number, number] => { const v = new THREE.Vector3(...p).project(cam); return [300 + v.x * 300, 320 - v.y * 320]; };
