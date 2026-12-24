/* Maisons, rues et mobilier romains ou créoles : murs enduits, toits de tuiles. */
import * as THREE from 'three';
import { hasard } from './monde';
export interface Maison { x: number; y: number; z: number; l: number; p: number; h: number; cap: number }
/** Prisme de toit à deux pans, avec débord. */
export const toit = (() => { let g: THREE.BufferGeometry | undefined; return () => { if (g) return g; const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0, 0.5); s.lineTo(0.5, 0); s.lineTo(0.5, -0.04); s.lineTo(-0.5, -0.04); g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); return g; }; })();
/** Beaucoup de maisons en deux tirages : murs (couleur par maison) et toits. */
export function maisons(L: Maison[], mur: THREE.Material, tuile: THREE.Material, teintes: number[], pente = 0.55) {
  const r = hasard(23), a = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mur, L.length), b = new THREE.InstancedMesh(toit(), tuile, L.length), o = new THREE.Object3D(), c = new THREE.Color();
  L.forEach((m, i) => { o.position.set(m.x, m.y, m.z); o.rotation.set(0, m.cap, 0); o.scale.set(m.l, m.h, m.p); o.updateMatrix(); a.setMatrixAt(i, o.matrix); a.setColorAt(i, c.set(teintes[Math.floor(r() * teintes.length)]).multiplyScalar(0.85 + 0.3 * r())); o.position.y += m.h * 0.995; o.scale.set(m.l * 1.08, m.p * pente * 1.1, m.p * 1.12); o.updateMatrix(); b.setMatrixAt(i, o.matrix); });
  for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } const g = new THREE.Group(); g.add(a, b); return g;
}
