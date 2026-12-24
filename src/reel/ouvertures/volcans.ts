import * as THREE from 'three';
import type { Fabrique } from '../moteur';
import { ambiance, ciel, photo, soleil, Voyage, type V3 } from '../monde';
import { riviere } from '../volcan';

/** Une rivière de lave descend du volcan. Lumière dorée le jour, braise et étincelles la nuit. */
const S: V3 = [-0.75, 0.34, 0.35];
const HEURES = [
  { c: { soleil: S, zenith: 0x3e6a96, horizon: 0xe0b58c, lueur: 0xffc07a, nuages: 0.55, sol: 0x4a382e }, brume: 0xb28f76, dens: 0.0095, coul: 0xffd09a, force: 5.0, amb: 1.0, lampe: 7 },
  { c: { soleil: S, zenith: 0x0c1428, horizon: 0x4a2a2a, lueur: 0xff8a50, nuages: 0.6, force: 0.6, sol: 0x140d0c }, brume: 0x38211f, dens: 0.013, coul: 0x8fa8d8, force: 1.5, amb: 1.7, lampe: 14 },
];
const fabrique: Fabrique = ({ rendu, bruit, niveau, nuit }) => {
  const scene = new THREE.Scene(), voyage = new Voyage(), uT = { value: 0 }, brume = new THREE.FogExp2(0, 0.01); scene.fog = brume;
  const voutes = HEURES.map((h) => { const v = ciel(bruit, h.c); scene.add(v); return v; }), amb = voutes.map((v) => ambiance(rendu, v));
  const astre = soleil(HEURES[0].c, 0xffffff, 1, 16, niveau === 'haut' ? 1536 : 1024); astre.viser([0, 0, -2]); scene.add(astre, astre.target); const lampe = new THREE.PointLight(0xff6a20, 7, 16, 1.6); lampe.position.set(0.7, 1.1, 1.5); scene.add(lampe);
  let heure = -1, portrait = false; const poser = (h: number) => { heure = h; const q = HEURES[h]; voutes.forEach((v, i) => (v.visible = i === h)); scene.environment = amb[h]; scene.environmentIntensity = q.amb; brume.color.set(q.brume); brume.density = q.dens; astre.color.set(q.coul); astre.intensity = q.force; };
  const cadre = (direct: boolean) => voyage.aller(portrait ? { de: [-1.4, 2.3, 10.5], vers: [0.6, 5.0, -4], champ: 58 } : { de: [-3.6, 2.2, 9.4], vers: [-2.5, 2.9, -2], champ: 44 }, direct);
  poser(nuit() ? 1 : 0); cadre(true);
  return {
    scene, camera: voyage.camera, post: true, ombres: true,
    charger: async () => { scene.add(riviere({ rendu, bruit, uT, brule: await photo(rendu, 'burned_ground_01'), c: HEURES[0].c, leger: true })); },
    etape: () => {},
    cadrer: (l, h) => { const p = l / h < 1; voyage.camera.aspect = l / h; if (p !== portrait) { portrait = p; cadre(true); } },
    image: (t, dt, s) => { uT.value = t; const h = nuit() ? 1 : 0; if (h !== heure) poser(h); for (const v of voutes) v.u.uT.value = t; lampe.intensity = HEURES[h].lampe * (1 + 0.15 * Math.sin(t * 5) * Math.sin(t * 3.1)); voyage.image(t, dt, s, 0.05); },
  };
};
export default fabrique;
