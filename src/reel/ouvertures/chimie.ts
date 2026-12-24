import * as THREE from 'three';
import { ouverture } from './commun';
import type { V3 } from '../monde';
import { metiers } from '../metiers';
import { essaim, grains, h1 } from '../vivant';
import { rocher } from '../astres';
import { epi, miche, mie } from '../pain';
import { chandelle } from '../feu';
import { vacille } from '../flammes';
import { fumee } from '../fumee';
import { bouquet, villeNuit } from '../feux-artifice';
/** Le jour, la miche encore tiède à côté d'une bougie ; le soir, un feu d'artifice au-dessus de la ville. */
export default ouverture([
  { de: [-2.9, 2.6, 7.3], vers: [-1.35, 1.12, 0], champ: 36, net: 7.1, flou: 0.05 }, { de: [-4, 4.4, 26], vers: [-13, 15.5, -50], champ: 42 },
  { de: [0.2, 3.2, 9.8], vers: [0.1, 2.5, 0], champ: 46, net: 9.6, flou: 0.05 }, { de: [0, 4.4, 26], vers: [0, 27, -50], champ: 64 },
], async (a) => {
  const { uT, M, tissu, niveau, bruit } = a, haut = niveau === 'haut', m = await metiers(a, [], ['wood_table_worn', 'plastered_stone_wall', 'fine_grained_wood', 'concrete_floor_02', 'rough_linen']), g = new THREE.Group(), pain = new THREE.Group();
  M(new THREE.BoxGeometry(24, 0.3, 7), m.mat('wood_table_worn', { echelle: 0.16, relief: 1, retouche: 'col = pow(max(col, 0.0), vec3(0.8)) * vec3(1.55, 1.25, 0.95) * 1.2; float fa = smoothstep(0.55, 0.82, b.r * 0.6 + b2.g * 0.45); col = mix(col, vec3(0.80, 0.76, 0.68), fa * 0.4);' }), [0, -0.15, 0], pain); M(new THREE.PlaneGeometry(40, 20), m.mat('plastered_stone_wall', { echelle: 0.22, relief: 1.5, retouche: 'col = pow(max(col, 0.0), vec3(0.7)) * vec3(1.35, 1.10, 0.85) * 1.25;' }), [0, 5, -4.6], pain);
  const boisP = m.mat('fine_grained_wood', { echelle: 0.7, relief: 0.8, local: true, retouche: 'col = pow(max(col, 0.0), vec3(0.75)) * vec3(3.0, 2.3, 1.6);' }), pl = M(new THREE.CylinderGeometry(2.45, 2.45, 0.09, 90), boisP, [0.55, 0.045, 0.35], pain); pl.scale.z = 0.72;
  const mc = miche(a, { coupe: true, fin: haut ? 80 : 50 }), mi = mie(a, haut), pi = new THREE.Group(); M(mc.geo, mc.mat, [0, 0, 0], pi); M(mi.geo, mi.mat, [0, 0, 0], pi); pi.position.set(0.55, 0.10, 0); pi.rotation.y = -0.30; pain.add(pi); const m2 = miche(a, { fin: haut ? 40 : 28, lames: 2 }), q = M(m2.geo, m2.mat, [3.1, 0, -2.2], pain); q.rotation.y = 0.4;
  const bou = chandelle(a, 1.9, 0.34, 1.15); bou.position.set(-1.65, 1.9, -1.35); pain.add(bou); M(new THREE.CylinderGeometry(0.62, 0.70, 0.10, 60), m.metal(0xb08a48, 0.3), [-1.65, 0.05, -1.35], pain);
  for (let i = 0; i < 6; i++) { const w = new THREE.Group(); w.add(epi(a, 1.7)); w.position.set(-0.55 + i * 0.11, 0.07 + 0.05 * (i % 2), 2.05 + i * 0.09); w.rotation.set(0, 0.25 + i * 0.09, Math.PI / 2 - 0.02); pain.add(w); }
  pain.add(essaim(rocher(6, 7), tissu({ couleur: 0xd9b67c, rug: 0.8, echelle: 0.4, relief: 0.01, nuance: 0.5, sss: 0 }), 46, (i, w) => { const s = 0.012 + 0.032 * h1(i, 2) ** 2; w.position.set(0.5 + (h1(i) - 0.5) * 3.2, 0.095 + s * 0.4, 0.75 + 0.8 * h1(i, 1)); w.rotation.set(i, i, i); w.scale.setScalar(s); }), grains(uT, 110, 0xffe6bc, 0.006, (_i, r) => [(r() - 0.5) * 9, r() * 5, (r() - 0.5) * 4], 'q.x += 0.25 * sin(uT * 0.2 + k * 40.0); q.y += 0.2 * sin(uT * 0.16 + k * 60.0);', 0.5),
    fumee(bruit, uT, { n: 30, vitesse: 0.05, chemin: 'c = vec3(0.55 + 1.5 * (k - 0.5) + 0.12 * sin(a * 6.0 + uT * 0.5), 1.05 + 1.8 * a, -0.2 + 0.4 * (k2 - 0.5)); r = 0.10 + 0.40 * a;', soleil: [-0.7, 0.6, 0.3], lumiere: 0xfff0d8, ombre: 0x8a8078, matiere: 0xe0dad0, doux: true, relief: 0.4, teinte: 'op = 0.10 * smoothstep(0.0, 0.25, a) * smoothstep(1.0, 0.45, a);' }));
  const ville = villeNuit(a, m, haut), feux = bouquet(uT, ville, [{ p: [6, 24, -46], r: 11.5, c1: 0xff1c14, c2: 0xff5a30, coeur: 0xf4f0ff, n: 280, tour: 9, debut: 4.7, trait: 0.42 }, { p: [-8, 17, -46], r: 8, c1: 0x2cff48, coeur: 0xffb428, n: 190, tour: 9, debut: 7.6, trait: 0.34 }, { p: [17, 18, -48], r: 8.5, c1: 0x2c5cff, c2: 0x8a4cff, n: 200, tour: 9, debut: 5.0, trait: 0.36, force: 1.5 }, { p: [1, 27, -58], r: 11, c1: 0xffa040, c2: 0xff8a28, genre: 'saule', n: 180, tour: 9, debut: 2.2, trait: 1.5, chute: 0.085, duree: 4.6, force: 0.8 }, { p: [15, 27, -60], r: 9, c1: 0xffd070, c2: 0xffa040, genre: 'palme', n: 160, tour: 9, debut: 0.6, trait: 0.9, duree: 3.2 }], haut); g.add(pain, ville);
  const lb: [V3, number, number, number] = [[-1.65, 2.9, -0.95], 0xff9a48, 7, 12], lv: [V3, number, number, number] = [[4, 24, -30], 0xffb090, 0, 200];
  return { groupe: g, jour: { brume: 0x3a2c20, densite: 0.02, clarte: 0.36, cle: [[-0.75, 0.62, 0.45], 0xffdca8, 4.2], vise: [0.3, 0.6, 0], portee: 4.8, lampes: [lb] }, soir: { brume: 0x0b0f1c, densite: 0.0022, clarte: 0.10, cle: [[-0.4, 0.8, 0.5], 0x8098d0, 0.28], vise: [0, 0, 0], portee: 10, lampes: [lv] },
    image: (t, soir) => { pain.visible = !soir; ville.visible = soir; if (soir) lv[2] = 5200 * feux(t); else lb[2] = 7 * vacille(t); } };
});
