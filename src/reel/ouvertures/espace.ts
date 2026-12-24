import * as THREE from 'three';
import { ouverture } from './commun';
import type { V3 } from '../monde';
import { animer, essaim, h1 } from '../vivant';
import { nuitEtoilee } from '../globe';
import { anneaux, lueur, planete, rocher } from '../astres';
import { gaz } from '../volutes';
/** Saturne et ses anneaux, frôlés par des glaces : le jour éclairée de face, le soir à contre-jour, dans une nébuleuse. */
export default ouverture([
  { de: [-3.2, 1.5, 11], vers: [-1.7, 0.1, 0], champ: 34 }, { de: [-3.2, 1.0, 11], vers: [-1.7, 0.1, 0], champ: 34 },
  { de: [1.6, 1.8, 15], vers: [1.9, 2.0, 0], champ: 40 }, { de: [1.6, 1.4, 15], vers: [1.9, 2.0, 0], champ: 40 },
], async ({ uT, bruit, tissu, niveau }) => {
  const haut = niveau === 'haut', g = new THREE.Group(), JOUR: V3 = [-0.70, 0.42, 0.62], SOIR: V3 = [0.88, 0.34, -0.33];
  const systeme = (S: V3) => { const q = new THREE.Group(), sat = planete(bruit, uT, 'saturne', 1.95, S), inc = new THREE.Group(); sat.scale.set(1, 0.92, 1); sat.add(anneaux(bruit, uT, 1.95, S)); inc.add(sat); inc.position.set(1.9, 0.0, 0); inc.rotation.set(0.24, 0, 0.30); q.add(inc);
    const lu = ([['mercure', 0.17, [-0.2, 1.9, 2.4]], ['pluton', 0.10, [4.4, 2.0, -1.5]], ['venus', 0.07, [3.9, -1.75, 2.0]]] as [string, number, V3][]).map(([n, r, p]) => { const l = planete(bruit, uT, n, r, S, p); q.add(l); return l; }); return { q, sat, lu }; };
  const j = systeme(JOUR), s = systeme(SOIR); g.add(nuitEtoilee(bruit, 300, 1.2), j.q, s.q);
  const nue = gaz(uT, { rayon: 14, centre: [7, 3, -24], pas: haut ? 38 : 26, code: 'vec2 n = V3(p * 0.045 + 0.2), f = V3(p * 0.13 + n.g * 0.4 + uT * 0.0006), h = V3(p * 0.36 + f.g * 0.3); float r = length(p / vec3(14.0, 9.0, 12.0)), d = smoothstep(0.42, 0.80, n.g * 0.6 + f.g * 0.55) * smoothstep(1.0, 0.35, r); g = mix(vec3(0.10, 0.20, 0.55), vec3(0.75, 0.14, 0.24), smoothstep(0.35, 0.65, n.r)) * d * (0.25 + 1.5 * pow(max(h.g, 0.0), 3.0)) * 0.085; k = d * smoothstep(0.5, 0.8, h.g) * 0.10;' }); g.add(nue);
  const so = lueur(0xffe2b8, 2.0, 7, [5.6, 2.9, -8]); g.add(so);
  const glace = tissu({ couleur: 0x9a8f82, rug: 0.8, echelle: 1.6, relief: 0.05, nuance: 0.7, sss: 0 }), R = [1, 2.6, 4.4].map((k) => essaim(rocher(k, haut ? 24 : 14), glace, haut ? 34 : 20, () => {})); g.add(...R);
  return { groupe: g, jour: { brume: 0, densite: 0.00001, clarte: 0.04, cle: [JOUR, 0xfff4e4, 3.4], vise: [1, 0, 2], portee: 6 }, soir: { brume: 0, densite: 0.00001, clarte: 0.03, cle: [SOIR, 0xffe0b8, 3.6], vise: [1, 0, 2], portee: 6 },
    image: (t, soir) => { j.q.visible = !soir; s.q.visible = soir; so.visible = soir; for (const q of [j, s]) { q.sat.rotation.y = t * 0.03; q.lu[0].position.set(-0.2 + 0.4 * Math.sin(t * 0.04), 1.9 + 0.1 * Math.cos(t * 0.04), 2.4); }
      R.forEach((e, k) => animer(e, (i, q) => { const x = (((h1(i, k * 3 + 1) * 15 + t * (0.04 + 0.05 * h1(i, k + 7))) % 15) + 15) % 15 - 7, z = 1.8 + 5.2 * h1(i, k + 2), c = 0.02 + 0.11 * h1(i, k + 4) ** 3; q.position.set(x, -1.1 + (x - 1.9) * 0.28 + (h1(i, k + 5) - 0.5) * 1.2, z); q.rotation.set(t * 0.2 * h1(i, 8) + i, t * 0.15 + i * 2, i); q.scale.set(c, c * 0.8, c * 1.2); })); } };
});
