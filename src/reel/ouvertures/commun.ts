/* Une planche devient l'ouverture d'un univers : le même décor, le jour et le soir, cadré en paysage et en portrait. */
import * as THREE from 'three';
import type { Fabrique } from '../moteur';
import type { Vue } from '../monde';
import { planche, type Aide, type Site } from '../vivant';

type Heure = Omit<Site, 'groupe'>;
export interface Decor { groupe: THREE.Object3D; jour: Heure; soir: Heure; image: (t: number, soir: boolean) => void }
/** vues : jour et soir en paysage, puis jour et soir en portrait. */
export const ouverture = (vues: [Vue, Vue, Vue, Vue], monter: (a: Aide) => Promise<Decor>, pixels?: number): Fabrique => (o) => {
  const { nuit } = o; let portrait = false, vu = -1;
  const p = planche(o, vues.map((v, i): [string, Vue] => [i % 2 ? 'soir' : 'jour', v]), async (a) => {
    const d = await monter(a), J = new THREE.Group(), S = new THREE.Group();
    return { jour: { ...d.jour, groupe: J, etape: (n) => { (n % 2 ? S : J).add(d.groupe); }, image: (t) => d.image(t, false) }, soir: { ...d.soir, groupe: S, image: (t) => d.image(t, true) } };
  }, { ampleur: 0.05 });
  const placer = () => { const n = (nuit() ? 1 : 0) + (portrait ? 2 : 0); if (n !== vu) p.etape((vu = n), true); };
  return { ...p, pixels, etape: placer, cadrer: (l, h) => { (p.camera as THREE.PerspectiveCamera).aspect = l / h; portrait = l < h; placer(); }, image: (t, dt, s) => { placer(); p.image(t, dt, s); } };
};
