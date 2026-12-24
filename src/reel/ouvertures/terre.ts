import * as THREE from 'three';
import { vers, type Fabrique } from '../moteur';
import { ambiance, ciel, creature, ecailles, modele, peau, poussiere, soleil, volee, Voyage, type Creature, type Modele, type V3 } from '../monde';
import { foret, PERIODE } from '../cretace';
import { animerTrex, CADENCE, FOULEE } from '../trex';

/** Un T. rex et son petit traversent la forêt ; la caméra marche avec eux. Soleil bas le jour, clair de lune la nuit. */
const S: V3 = [-0.7, 0.42, 0.42];
const HEURES = [
  { c: { soleil: S, zenith: 0x4f7ea6, horizon: 0xe2c9a0, lueur: 0xffc880, nuages: 0.6, sol: 0x8a7a56 }, brume: 0xd3bd94, dens: 0.0125, coul: 0xffcf90, force: 7, amb: 0.75, vol: 0x3a3a34 },
  { c: { soleil: S, zenith: 0x12233f, horizon: 0x4a6a8a, lueur: 0xa8c4e8, nuages: 0.5, sol: 0x10181d }, brume: 0x35526c, dens: 0.0145, coul: 0xb4cff5, force: 5.2, amb: 1.25, vol: 0x070b10 },
];
const fabrique: Fabrique = ({ rendu, bruit, niveau, nuit }) => {
  const scene = new THREE.Scene(), voyage = new Voyage(), uT = { value: 0 }, brume = new THREE.FogExp2(0, 0.01); scene.fog = brume;
  const voutes = HEURES.map((h) => { const v = ciel(bruit, h.c); scene.add(v); return v; }), amb = voutes.map((v) => ambiance(rendu, v));
  const astre = soleil(HEURES[0].c, 0xffffff, 1, 10, niveau === 'haut' ? 1536 : 1024); astre.viser([0.5, 1.5, 0]); scene.add(astre, astre.target);
  const vol = volee(7, uT, [-6, 19, -46], 0x3a3a34, { taille: 11, etendue: [46, 9, 14], rythme: 2.2 }); scene.add(vol, poussiere(300, [34, 8, 18], [0, 3.8, 2], 0.012, 0xffe9b8, 0.012, uT, 0.5));
  let regard = 0, heure = -1, bois: THREE.Group, grand: Creature, petit: Creature, m: Modele, avance = 0, portrait = false;
  const poser = (h: number) => { heure = h; const q = HEURES[h]; voutes.forEach((v, i) => (v.visible = i === h)); scene.environment = amb[h]; scene.environmentIntensity = q.amb; brume.color.set(q.brume); brume.density = q.dens; astre.color.set(q.coul); astre.intensity = q.force; vol.teinte.set(q.vol); };
  const cadre = (direct: boolean) => voyage.aller(portrait ? { de: [-9.8, 1.5, 18.5], vers: [-0.5, 6.9, 0], champ: 52, net: 18.5, flou: 0.2 } : { de: [-12.3, 1.5, 14.0], vers: [-5.7, 4.0, 0], champ: 35, net: 14.5, flou: 0.25 }, direct);
  poser(nuit() ? 1 : 0); cadre(true);
  return {
    scene, camera: voyage.camera, post: true, ombres: true, /* pas de flou de profondeur : plein écran, il coûterait un tiers de la fluidité */
    charger: async () => {
      const ec = ecailles(rendu); const [f, corps] = await Promise.all([foret({ rendu, bruit, uT, leger: true }), modele('trex')]); m = corps; bois = f.groupe; scene.add(bois);
      const p = peau(ec, bruit, { echelle: 1.15, relief: 1.25 }); grand = creature(corps, p); petit = creature(corps, p); petit.groupe.scale.setScalar(0.42); petit.groupe.position.set(3.7, 0.0, 3.1); scene.add(grand.groupe, petit.groupe);
    },
    etape: () => {},
    cadrer: (l, h) => { const p = l / h < 1; voyage.camera.aspect = l / h; if (p !== portrait) { portrait = p; cadre(true); } },
    image: (t, dt, s) => {
      uT.value = t; const h = nuit() ? 1 : 0; if (h !== heure) poser(h); for (const v of voutes) v.u.uT.value = t; if (!bois) return;
      avance += dt * (FOULEE / CADENCE); bois.position.x = ((avance + PERIODE / 2) % PERIODE) - PERIODE / 2; regard = dt ? vers(regard, s.x * 0.25, dt, 0.7) : 0;
      animerTrex(grand, m, t, { marche: 1, gueule: 0.15 + 0.5 * Math.max(0, Math.sin(t * 0.35)) ** 8, regard, lever: 0 }); animerTrex(petit, m, t * 2.35 + 0.9, { marche: 1, gueule: 0.2, regard: 0.3 * Math.sin(t * 0.6), lever: 0.1 }); voyage.image(t, dt, s, 0.04);
    },
  };
};
export default fabrique;
