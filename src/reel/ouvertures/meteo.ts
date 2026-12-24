import * as THREE from 'three';
import { ouverture } from './commun';
import type { V3 } from '../monde';
import type { Ciel } from '../monde';
import { campagne, cumulonimbus, rideauPluie } from '../nuages';
import { eclat, foudre } from '../orage';
import { metiers } from '../metiers';
/** Un cumulonimbus au-dessus des champs : doré le jour, traversé d'éclairs le soir. */
const JOUR: Ciel = { soleil: [-0.80, 0.34, 0.45], zenith: 0x1f4c8c, horizon: 0xc4cdd2, lueur: 0xffe0b0, nuages: 0.08, sol: 0x5f7040 }, NUIT: Ciel = { soleil: [-0.5, 0.5, 0.5], zenith: 0x0c1630, horizon: 0x38486a, lueur: 0x3c4c68, nuages: 0.1, force: 1, sol: 0x10161c };
export default ouverture([
  { de: [0, 6, 190], vers: [-46, 50, 0], champ: 40 }, { de: [0, 6, 190], vers: [-46, 50, 0], champ: 40 },
  { de: [0, 6, 190], vers: [6, 98, 0], champ: 66 }, { de: [0, 6, 190], vers: [6, 98, 0], champ: 66 },
], async (a) => {
  const { uT, M, niveau, bruit } = a, haut = niveau === 'haut', pas = haut ? 60 : 40, m = await metiers(a, [], ['withered_grass', 'pine_bark', 'damaged_plaster', 'clay_roof_tiles_02']), g = await campagne(m, uT, M, haut), uE = { value: 0 }, L: V3 = [26, 21, 12];
  const j = cumulonimbus(uT, pas, JOUR.soleil, { lumiere: 0xffe0b8, ciel: 0x88a4cc, sol: 0x5c5e62, brume: 0xc8ccd0 }), n = cumulonimbus(uT, pas, NUIT.soleil, { lumiere: 0x5c6c98, ciel: 0x2c3858, sol: 0x182030, brume: 0x30405e }, { force: 0.9, uniformes: { uE }, lueur: 'float q = length(p - vec3(22.0, 44.0, 2.0)), q2 = length(p - vec3(-18.0, 34.0, 6.0)); em += vec3(0.70, 0.68, 1.15) * (uE * 2.3 * exp(-q * 0.055) + max(uE - 0.25, 0.0) * 1.5 * exp(-q2 * 0.07));' });
  const f = foudre(12, L, [32, 1.5, 8], 0.32, uE), r = rideauPluie(uT, bruit, 0x8c9298, 60, 13); r.position.set(-2, 7, -10); g.add(j, n, f, r); const la: [V3, number, number, number] = [[32, 14, 40], 0xaab4ff, 0, 160];
  return { groupe: g, jour: { ciel: JOUR, brume: 0xc4c8c8, densite: 0.0026, clarte: 0.65, cle: [JOUR.soleil, 0xffdca8, 3.4], vise: [0, 0, 100], portee: 80 }, soir: { ciel: NUIT, brume: 0x2c3a54, densite: 0.0028, clarte: 1.3, cle: [NUIT.soleil, 0x8094c4, 0.9], vise: [0, 0, 100], portee: 80, lampes: [la] },
    image: (t, soir) => { uE.value = soir ? eclat(t) : 0; la[2] = uE.value * 9000; j.visible = !soir; n.visible = f.visible = soir; } };
});
