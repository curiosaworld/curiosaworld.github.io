import * as THREE from 'three';
import { ouverture } from './commun';
import type { V3 } from '../monde';
import { metiers } from '../metiers';
import { image } from '../peinture';
import { globeTerre, nuitEtoilee } from '../globe';
import { lueur } from '../astres';
import { solLunaire } from '../mer-tranquille';
import { derniereLumiere } from '../lune-disparue';
/** Le jour, la Terre vue du sol lunaire ; le soir, la pleine lune s'éteint au-dessus de la mer. */
const S: V3 = [-0.80, 0.30, 0.42], P: V3 = [6.5, 11.5, -34];
export default ouverture([
  { de: [-2, 1.7, 9], vers: [-5.8, 6.0, -30], champ: 40 }, { de: [-1.2, 2.5, 10], vers: [-5.4, 6.5, -10], champ: 46 },
  { de: [2.5, 1.8, 11], vers: [5.6, 18.0, -30], champ: 60 }, { de: [0.6, 2.5, 11.5], vers: [0.4, 9.4, -10], champ: 62 },
], async (a) => {
  const { uT, bruit, rendu, niveau } = a, haut = niveau === 'haut', [m, terre, masques, lune, relief, voie] = await Promise.all([metiers(a, ['informaticien'], ['moon_dusted_01', 'old_planks_02', 'medieval_wood']), image(rendu, haut ? 'terre-4096' : 'terre-2048', true), image(rendu, 'masques-2048'), image(rendu, 'lune-2048', true), image(rendu, 'lune-relief-2048'), image(rendu, 'voie-lactee', true)]), g = new THREE.Group(), sol = new THREE.Group(), T = globeTerre(terre, masques, S, 6.2, P, -1.5, 0.4);
  sol.add(nuitEtoilee(bruit, 300, 1.0), T.g, lueur(0x5a9cff, 0.16, 26, [P[0], P[1], P[2] - 6])); solLunaire(a, m, haut, sol); const d = derniereLumiere(a, m, lune, relief, voie, m.mat('old_planks_02', { echelle: 0.5, relief: 1.2, retouche: 'col *= 1.3;' })); g.add(sol, d.groupe); void uT;
  return { groupe: g, jour: { brume: 0, densite: 0.00001, clarte: 0.13, cle: [S, 0xfffaf0, 4.6], vise: [0, 0, 0], portee: 12 }, soir: { brume: 0x0c1420, densite: 0.004, clarte: 0.10, cle: [[-0.2, 0.5, -0.8], 0xa8c4f4, 0.12], vise: [1.5, 1, 2], portee: 8, lampes: d.lampes },
    image: (t, soir) => { sol.visible = !soir; d.groupe.visible = soir; if (soir) { m.image(t); d.image(t); } else { T.T.rotation.y = -1.5 + t * 0.014; T.uDerive.value = t * 0.0003; } } };
});
