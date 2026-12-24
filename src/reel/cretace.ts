/* La forêt de la fin du Crétacé : un sentier bordé de conifères, de cycas et de fougères. Tout se répète tous les 40 m : on peut y marcher sans fin. */
import * as THREE from 'three';
import { cycas, feuillage, fougere, fronde, hasard, houppier, lisser, palme, pbr, photo, rameau, semer, terrain, tronc, type V3 } from './monde';
export const PERIODE = 40; const W = (2 * Math.PI) / PERIODE;
export const relief = (x: number, z: number) => { const o = Math.sin(x * W * 2 + Math.sin(z * 0.23) * 1.7) * 0.5 + Math.sin(z * 0.37 + Math.sin(x * W + 2) * 2.1) * 0.35, a = Math.abs(z + 0.5); return o * 0.55 * lisser(2.2, 9, a) + lisser(5, 26, a) * 0.9 + lisser(38, 78, -z) * (9 + 7 * Math.sin(x * W * 1.0 + 1) + 3 * Math.sin(x * W * 3) + 1.3 * Math.sin(x * W * 7 + z * 0.2) + 0.8 * Math.sin(x * W * 13 + z * 0.31) + 0.4 * Math.sin(x * W * 23 - z * 0.5)) + 0.02 * Math.sin(x * W * 9 + z * 2.1); };
export interface OptionsForet { rendu: THREE.WebGLRenderer; bruit: THREE.Texture; uT: THREE.IUniform; mort?: boolean; leger?: boolean; /** Zone laissée libre. */ libre?: (x: number, z: number) => boolean }
export async function foret(o: OptionsForet) {
  const g = new THREE.Group(), r = hasard(11), mort = !!o.mort, k = o.leger ? 0.6 : 1;
  const [terre, mousse, ecorce, roche] = await Promise.all([photo(o.rendu, mort ? 'burned_ground_01' : 'forest_ground_04'), photo(o.rendu, mort ? 'forest_ground_04' : 'brown_mud_leaves_01'), photo(o.rendu, 'pine_bark'), photo(o.rendu, 'rock_face_03')]);
  // Sentier de terre au milieu, tapis de feuilles et de mousse sur les bords
  const sol = new THREE.Mesh(terrain(relief, 170, 130), pbr(terre, o.bruit, { local: true, echelle: 0.4, relief: 1.1, teinte: mort ? 0x9a948e : 0xc9b394, autre: { photo: mousse, echelle: 0.3, teinte: mort ? 0x6d6760 : 0xb8bd92, masque: 'smoothstep(1.4, 4.2, abs(p.z + 0.5 + (b.r - 0.5) * 5.0)) * 0.9 + (b2.r - 0.5) * 0.7' } })); sol.receiveShadow = true; g.add(sol);
  const partout = (n: number, ou: (r: () => number) => [number, number, number] | null) => { const L: [number, number, number, number, number][] = []; for (let i = 0; i < n; i++) { const q = ou(r); if (!q || o.libre?.(q[0], q[1])) continue; const cap = r() * 6.28; for (let j = -2; j <= 2; j++) { const x = q[0] + j * PERIODE; if (Math.abs(x) < 82) L.push([x, relief(q[0], q[1]) - 0.03, q[1], cap, q[2]]); } } return L; };
  const derriere = (f: (r: () => number) => [number, number, number]) => (r: () => number): [number, number, number] => { const q = f(r); return [q[0], -Math.abs(q[1]), q[2]]; };
  const poser = (L: [number, number, number, number, number][]) => [L.length, (i: number) => L[i]] as const;
  const mEcorce = pbr(ecorce, o.bruit, { echelle: 0.5, relief: 1.5, teinte: mort ? 0x4a4643 : 0xc9b59c, autre: mort ? undefined : { photo: mousse, echelle: 0.5, teinte: 0x8fa060, masque: 'smoothstep(1.6, 0.0, p.y) * 0.8 + (b2.r - 0.62) * 0.9' } });
  // Arbres : grands au loin comme au près, avec des troncs qui montent hors du cadre
  const especes = [[17, 0.5, 6.5, 4.6], [24, 0.72, 10, 5.2], [12, 0.32, 3.2, 3.6]] as const, tRam = rameau(5, 98, 28, mort ? 12 : 20), mRam = feuillage(tRam, o.uT, { vent: 0.05, couleur: mort ? 0x5a4c40 : 0xffffff });
  especes.forEach(([h, d, bas, large], e) => { const L = partout(e === 2 ? 15 : 12, (r) => { const loin = r(); const z = r() < 0.8 ? -(7.5 + loin * 48) : 15 + loin * 16; return [r() * PERIODE, z, 0.75 + r() * 0.5]; });
    g.add(semer(tronc(h, d, e + 3), mEcorce, ...poser(L))); if (!mort || e === 2) g.add(semer(houppier(e + 9, mort ? h * 0.5 : bas, h, mort ? large * 0.5 : large, Math.round((mort ? 26 : 92) * k)), mRam, ...poser(L))); });
  const bord = (min: number, max: number, t: number) => (r: () => number): [number, number, number] => { const s = r() < 0.72 ? -1 : 1; return [r() * PERIODE, s * (min + r() ** 1.6 * max) - 0.5, t * (0.6 + r() * 0.8)]; };
  const mF = feuillage(fronde(3, 88, mort ? 16 : 42, mort ? 13 : 29), o.uT, { vent: 0.04 }), mP = feuillage(palme(7, 92, mort ? 14 : 36, mort ? 14 : 23), o.uT, { vent: 0.03 });
  if (!mort) { g.add(semer(fougere(2, o.leger ? 11 : 15), mF, ...poser(partout(Math.round(120 * k), derriere(bord(3.2, 17, 1.15))))), semer(fougere(6, o.leger ? 9 : 13, 0.7), mF, ...poser(partout(Math.round(120 * k), bord(2.5, 8, 0.75))))); g.add(semer(cycas(4), mP, ...poser(partout(22, derriere(bord(4.4, 15, 1.3)))))); g.add(semer(tronc(0.6, 0.17, 5, 8), mEcorce, ...poser([]))); }
  else g.add(semer(fougere(2, 7, 0.7), mF, ...poser(partout(34, bord(3.3, 14, 0.8))), false));
  // Rochers et troncs couchés
  const boule = new THREE.IcosahedronGeometry(1, 5), p = boule.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + 0.22 * Math.sin(v.x * 3.1 + v.y * 2.3 + 1) * Math.sin(v.z * 2.7 - v.y) + 0.10 * Math.sin(v.x * 7 + v.z * 6); p.setXYZ(i, v.x * f * 1.25, v.y * f * 0.7, v.z * f); } boule.computeVertexNormals();
  const mRoche = pbr(roche, o.bruit, { echelle: 0.5, relief: 1.2, teinte: mort ? 0x6f6a66 : 0xc4bdb0, autre: mort ? undefined : { photo: mousse, echelle: 0.6, teinte: 0x9aac6a, masque: 'smoothstep(0.35, 0.9, n.y) * 0.95 + (b2.r - 0.55) * 0.6' } }); g.add(semer(boule, mRoche, ...poser(partout(14, derriere(bord(3.6, 14, 0.55))))));
  const couche = tronc(8, 0.36, 8); couche.rotateZ(Math.PI / 2); couche.rotateX(0.4); couche.translate(0, 0.28, 0); const LC = partout(3, (r) => [r() * PERIODE, -(6 + r() * 7), 1]); g.add(semer(couche, mEcorce, ...poser(LC)));
  return { groupe: g, relief };
}
export const SOLEIL: V3 = [-0.62, 0.62, 0.55];
