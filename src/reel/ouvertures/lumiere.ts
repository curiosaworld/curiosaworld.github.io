import * as THREE from 'three';
import { ouverture } from './commun';
import type { V3 } from '../monde';
import { APRES, arc } from '../arc-en-ciel';
import { couchantMer, SOIR } from '../ciel-bleu';
import { campagne, rideauPluie } from '../nuages';
import { nuees } from '../volutes';
import { metiers } from '../metiers';
/** Le jour, un double arc-en-ciel après l'averse ; le soir, le Soleil se couche sur la mer. */
const S: V3 = [-0.42, 0.27, 1];
export default ouverture([
  { de: [0, 2.2, 12], vers: [1.5, 8.6, -14], champ: 62 }, { de: [-3, 3.2, 26], vers: [-13, 9.5, -20], champ: 44 },
  { de: [0, 2.2, 12], vers: [8, 12.5, -14], champ: 92 }, { de: [-3, 3.2, 26], vers: [3.5, 19, -20], champ: 60 },
], async (a) => {
  const { uT, M, niveau, bruit } = a, haut = niveau === 'haut', m = await metiers(a, [], ['withered_grass', 'pine_bark', 'damaged_plaster', 'clay_roof_tiles_02']), g = new THREE.Group(), pre = await campagne(m, uT, M, haut, { sombre: 0.95 }), mer = couchantMer(a);
  pre.add(nuees(uT, { forme: 'float n = V3(vec3(p.xz * 0.006, 0.3)).g; d = smoothstep(19.0 + 9.0 * n, 27.0 + 9.0 * n, p.y) * smoothstep(58.0, 46.0, p.y) * smoothstep(-10.0, -60.0, p.z + 0.25 * p.x);', bas: 18, haut: 56, portee: 300, soleil: S, lumiere: 0xd8d0c0, ciel: 0x4c5a6a, sol: 0x343c40, brume: 0x68757e, echelle: 0.028, mord: 0.8, densite: 0.14, ombres: 2, pas: haut ? 40 : 22, voile: 0.0040, force: 0.55 }), arc(uT, S, 1.2, 0.42), rideauPluie(uT, bruit, 0x6c7a84, 300, 40)); g.add(pre, mer);
  return { groupe: g, jour: { ciel: { ...APRES, soleil: S }, brume: 0x6c7a84, densite: 0.0065, clarte: 0.8, cle: [S, 0xffe6bc, 2.7], vise: [0, 0, -4], portee: 34 }, soir: { ciel: SOIR, brume: 0xc87848, densite: 0.0030, clarte: 0.6, cle: [SOIR.soleil, 0xff9a58, 2.0], vise: [0, 0, 0], portee: 40 }, image: (_t, soir) => { pre.visible = !soir; mer.visible = soir; } };
});
