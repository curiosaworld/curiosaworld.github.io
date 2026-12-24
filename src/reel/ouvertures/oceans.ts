import * as THREE from 'three';
import type { Fabrique } from '../moteur';
import { ambiance, creature, ecailles, modele, peau, poussiere, soleil, Voyage, type Creature, type V3 } from '../monde';
import { banc, eau, meduse, nager, onduler, rayons } from '../mer';

/** Une baleine bleue et son petit passent sous la surface. Le soir, l'eau s'assombrit et les méduses s'allument. */
const S: V3 = [-0.35, 1, 0.45];
const HEURES = [{ e: { haut: 0xa4e6ec, milieu: 0x1f8fae, bas: 0x04364f, soleil: 1 }, brume: 0x1b7c99, dens: 0.0165, coul: 0xe2fbff, force: 4.6, amb: 1.5, ray: 0.5 }, { e: { haut: 0x2c6f9c, milieu: 0x0c3a5e, bas: 0x020f1e, soleil: 0.25 }, brume: 0x0a3150, dens: 0.0185, coul: 0x9fc8ee, force: 3.0, amb: 1.7, ray: 0.22 }];
const fabrique: Fabrique = ({ rendu, bruit, niveau, nuit }) => {
  const scene = new THREE.Scene(), voyage = new Voyage(), uT = { value: 0 }, brume = new THREE.FogExp2(0, 0.01), leger = niveau !== 'haut'; scene.fog = brume;
  const voutes = HEURES.map((h) => { const v = eau(bruit, { ...h.e, dir: S }); scene.add(v); return v; }), amb = voutes.map((v) => ambiance(rendu, v));
  const astre = soleil({ soleil: S, zenith: 0, horizon: 0, lueur: 0 }, 0xffffff, 1, 20, leger ? 1024 : 1536); astre.viser([0, 0, 0]); scene.add(astre, astre.target);
  const rais = HEURES.map((h) => { const r = rayons(bruit, uT, { taille: [120, 46], centre: [4, 4, -10], couleur: h.ray > 0.3 ? 0xbdf4fa : 0x4f9fd8, force: h.ray, nappes: 3, ecart: 9 }); scene.add(r); return r; });
  scene.add(poussiere(700, [60, 26, 40], [0, 0, 6], 0.035, 0xe8fbff, 0.004, uT, 0.5));
  const M = [[1.5, -3.6, 11, 0.9, 0x5ad8ff], [-6.5, -6.4, 9, 0.7, 0xb08cff], [6.5, 5.6, 2, 0.8, 0xff8fc0]].map(([x, y, z, k, c], i) => { const m = meduse(bruit, uT, { couleur: c, lueur: 1.6, phase: i * 2 }); m.position.set(x, y, z); m.scale.setScalar(k * 1.5); m.userData = { y, i }; scene.add(m); return m; });
  let heure = -1, portrait = false, mere: Creature, petit: Creature, bancs: THREE.Object3D[] = [];
  const poser = (h: number) => { heure = h; const q = HEURES[h]; voutes.forEach((v, i) => (v.visible = i === h)); rais.forEach((v, i) => (v.visible = i === h)); for (const m of M) m.visible = h === 1; scene.environment = amb[h]; scene.environmentIntensity = q.amb; brume.color.set(q.brume); brume.density = q.dens; astre.color.set(q.coul); astre.intensity = q.force; };
  const cadre = (direct: boolean) => voyage.aller(portrait ? { de: [-19, -5, 34], vers: [-1, 6.5, 0], champ: 54 } : { de: [-16, -5, 24], vers: [-7.0, 0.2, 0], champ: 50 }, direct);
  poser(nuit() ? 1 : 0); cadre(true);
  return {
    scene, camera: voyage.camera, post: true, ombres: true,
    charger: async () => {
      const ec = ecailles(rendu), [mb, mp] = await Promise.all([modele('baleine'), modele('poisson')]), deux = (m: THREE.Material) => { m.side = THREE.DoubleSide; return m; };
      const p = deux(peau(ec, bruit, { eau: uT, marbre: 0.16 })); mere = creature(mb, p); petit = creature(mb, p); petit.groupe.scale.setScalar(0.3); scene.add(mere.groupe, petit.groupe);
      const mf = onduler(peau(ec, bruit, { eau: uT }), uT, { force: 0.1, vitesse: 9, axe: 'z' }); bancs = [0, 1].map((k) => { const b = banc(mp.geo, mf, leger ? 150 : 210, (i, r) => { const a = r() * 6.283, d = Math.sqrt(r()); return [[Math.cos(a) * d * 7, Math.sin(a) * d * 1.7 + 0.5 * Math.sin(i), (r() - 0.5) * 5], (r() - 0.5) * 0.35, (r() - 0.5) * 0.15, 0.42 + r() * 0.25]; }); scene.add(b); return b; });
    },
    etape: () => {},
    cadrer: (l, h) => { const p = l / h < 1; voyage.camera.aspect = l / h; if (p !== portrait) { portrait = p; cadre(true); } },
    image: (t, dt, s) => {
      uT.value = t; const h = nuit() ? 1 : 0; if (h !== heure) poser(h); for (const v of voutes) v.u.uT.value = t; if (!mere) return;
      nager(mere, t, 1, 0.42); mere.groupe.position.set((portrait ? 2 : 8) + 0.6 * Math.sin(t * 0.11), 1.2 + 0.6 * Math.sin(t * 0.21), -2); mere.groupe.rotation.set(0.10 * Math.sin(t * 0.17), portrait ? 0.30 : 0.44, -0.05 + 0.03 * Math.sin(t * 0.21 + 1));
      nager(petit, t + 1.3, 1.15, 0.7); petit.groupe.position.set((portrait ? -0.5 : 2.2) + 0.8 * Math.sin(t * 0.16 + 1), -4.2 + 0.5 * Math.sin(t * 0.3), 5.0); petit.groupe.rotation.set(0.08 * Math.sin(t * 0.3), 0.26, 0.03 * Math.sin(t * 0.3 + 1));
      bancs.forEach((b, k) => { const L = 64, x = 22 - ((t * (k ? 0.9 : 1.2) + k * 25 + 6) % L); b.position.set(x, (k ? 7.4 : -7.6) + 0.5 * Math.sin(t * 0.3 + k), k ? -12 : -7); b.rotation.y = 0.15 * Math.sin(t * 0.2 + k); });
      for (const m of M) m.position.y = m.userData.y + 0.6 * Math.sin(t * 0.35 + m.userData.i * 2); voyage.image(t, dt, s, 0.05);
    },
  };
};
export default fabrique;
