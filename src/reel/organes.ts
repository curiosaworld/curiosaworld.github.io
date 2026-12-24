/* Pièces communes au corps et au microbiote : silhouette de verre, organes, bactéries. */
import * as THREE from 'three';
import { modele, type V3 } from './monde';
import { boule, bosse, essaim, globule, h1, parGenre, tuyau, type Aide, type Tissu } from './vivant';

export const ORGANES = { oesophage: 1, estomac: 2, foie: 3, vesicule: 4, pancreas: 5, grele: 6, colon: 7 } as const;
export type Organe = keyof typeof ORGANES;
/** Le corps de verre et ses organes. Chaque organe a sa propre lueur (0 à 1) et sa transparence. */
export async function corps({ tissu, M }: Aide, lesquels: Organe[] = Object.keys(ORGANES) as Organe[]) {
  const [mc, mo] = await Promise.all([modele('corps'), modele('organes')]), G = parGenre(mo.geo), g = new THREE.Group(), lueur = {} as Record<Organe, THREE.IUniform<number>>, pieces = {} as Record<Organe, THREE.Mesh>;
  const peau = tissu({ couleur: 0x6fb4d8, echelle: 0.5, relief: 0.02, nuance: 0.2, humide: 0.3, rug: 0.35, verre: [0.035, 0.62], liseré: 0x57b4e8, force: 0.75, retouche: 'alpha *= smoothstep(-3.6, -2.4, p.y); float y = fract(uT * 0.05) * 9.0 - 4.5; em += uLi * 0.10 * exp(-pow((p.y - y) / 0.10, 2.0)); col *= 0.5;' }), c = M(mc.geo, peau, [0, 0, 0], g); c.renderOrder = 6;
  for (const n of lesquels) { const u = (lueur[n] = { value: 0 }); pieces[n] = M(G[ORGANES[n]], tissu({ teintes: true, echelle: n === 'foie' ? 0.9 : 1.3, relief: 0.03, nuance: 0.4, humide: 0.85, rug: 0.4, sss: 0.3, liseré: 0xff7a50, force: 0.12, u: { uLu: u }, retouche: 'float ve = abs(b2.r - 0.5); col = mix(col, col * vec3(0.66, 0.30, 0.30), 0.55 * smoothstep(0.035, 0.0, ve)); em += (col * 0.55 + vec3(0.36, 0.13, 0.03) * pow(fr, 1.5)) * uLu * (0.85 + 0.15 * sin(uT * 2.0));' }), [0, 0, 0], g); }
  return { groupe: g, lueur, pieces, peau: c };
}

/* ---------- Bactéries ---------- */
export type Espece = 'bacille' | 'coque' | 'diplo' | 'spirille' | 'chaine' | 'vibrion';
/** Formes de bactéries, longueur voisine de 1. */
export const bacterie = (e: Espece, s = 1): THREE.BufferGeometry => { const n = Math.round(14 * s), rug = (g: THREE.BufferGeometry, k = 0.012) => bosse(g, (x, y, z) => k * (Math.sin(x * 41 + y * 17) * Math.sin(y * 37 + z * 23) + Math.sin(z * 53 + x * 29) * 0.6));
  if (e === 'coque') return rug(boule(0.30, n)); if (e === 'diplo') return rug(bosse(boule(0.30, n).scale(1.75, 1, 1), (x) => -0.13 * Math.exp(-((x / 0.10) ** 2)))); if (e === 'chaine') return rug(tuyau([[-1.3, 0, 0], [-0.6, 0.18, 0.1], [0.1, 0, 0], [0.7, -0.15, 0.1], [1.3, 0.05, 0]], (t) => 0.23 * Math.abs(Math.sin(Math.min(0.9999, t + 1e-4) * Math.PI * 6)) ** 0.42 + 0.002, 120, 14));
  if (e === 'spirille') return tuyau(Array.from({ length: 30 }, (_, i): V3 => { const a = i * 0.62; return [i * 0.062 - 0.9, 0.13 * Math.cos(a), 0.13 * Math.sin(a)]; }), (t) => 0.075 * Math.min(1, Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 5) ** 0.6 + 0.002, 110, 10); if (e === 'vibrion') return rug(tuyau([[-0.55, -0.12, 0], [-0.2, 0.1, 0], [0.2, 0.1, 0], [0.55, -0.12, 0]], (t) => 0.19 * Math.min(1, Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 3) ** 0.55 + 0.002, 50, 18));
  return rug(new THREE.CapsuleGeometry(0.21, 0.62, 8 + Math.round(4 * s), 22, 16).rotateZ(Math.PI / 2)); };
/** Longs flagelles ondulants, accrochés à l'arrière (x positif). */
export const flagelle = (n = 5, L = 1.8) => { const P: number[] = [], N: number[] = [], I: number[] = []; for (let k = 0; k < n; k++) { const a = (k / n) * 6.28, g = tuyau(Array.from({ length: 26 }, (_, i): V3 => { const t = i / 25; return [0.42 + t * L, 0.12 * Math.cos(a) * (1 + t * 2.4) + 0.11 * Math.sin(t * 13 + a), 0.12 * Math.sin(a) * (1 + t * 2.4) + 0.11 * Math.cos(t * 13 + a)]; }), (t) => 0.018 * (1 - 0.7 * t), 70, 6), b = P.length / 3; P.push(...(g.attributes.position.array as Float32Array)); N.push(...(g.attributes.normal.array as Float32Array)); for (let i = 0; i < g.index!.count; i++) I.push(g.index!.getX(i) + b); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setIndex(I); return o; };
export const ONDE_FLAGELLE = 'float f = max(position.x - 0.42, 0.0); transformed.y += 0.09 * f * sin(uT * 7.0 - position.x * 5.0 + vGr * 6.0); transformed.z += 0.09 * f * cos(uT * 7.0 - position.x * 5.0 + vGr * 6.0);';
/** Colonies : une matière et un groupe d'exemplaires par espèce. */
export function colonies({ tissu }: Aide, liste: { e: Espece; n: number; couleur: number; taille?: number }[], poser: (i: number, o: THREE.Object3D, r: () => number, k: number) => boolean | void, mat: Partial<Tissu> = {}) {
  const g = new THREE.Group(); liste.forEach(({ e, n, couleur, taille = 1 }, k) => { const m = essaim(bacterie(e, 0.6), tissu({ couleur, echelle: 1.3, relief: 0.045, nuance: 0.5, humide: 0.35, rug: 0.5, sss: 0.4, liseré: couleur, force: 0.35, sommet: 'transformed.y += 0.03 * sin(uT * 1.7 + position.x * 4.0 + vGr * 30.0);', ...mat }), n, (i, o, r) => { if (poser(i, o, r, k) === false) return false; o.scale.multiplyScalar(taille); }); g.add(m); }); return g;
}
export { globule, h1 };
