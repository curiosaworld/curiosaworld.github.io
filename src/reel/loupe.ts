/* Les schémas en volume : repères du dessin (600 × 640) et loupe de laiton où l'on glisse un gros plan. */
import * as THREE from 'three';
import type { Aide } from './vivant';
import type { V3 } from './monde';
import { tourne, type Metiers } from './metiers';

/** Un point du dessin, en unités de scène : la caméra des schémas est de face, à 24,4 unités, champ 15°. */
export const pt = (x: number, y: number, z = 0): V3 => { const k = (24.4 - z) / 24.4 / 99.6; return [(x - 300) * k, (320 - y) * k, z]; };
/** Une loupe : verre bombé, cercle de laiton, manche de bois ; le gros plan se pose dans le groupe rendu. */
export function loupe(a: Aide, m: Metiers, x: number, y: number, r: number, fond: { centre: number; bord: number }, o: { manche?: number; z?: number; /** Loupe mince, pour les champs larges. */ mince?: boolean } = {}) {
  const z = o.z ?? 1.2, e = o.mince ? 0.3 : 0.9, g = new THREE.Group(), R = (r / 99.6) * ((24.4 - z) / 24.4), lai = m.metal(0xc8a050, 0.24); g.position.set(...pt(x, y, z));
  const F = new THREE.Mesh(new THREE.CircleGeometry(R * 1.02, 72), new THREE.ShaderMaterial({ fog: false, uniforms: { c: { value: new THREE.Color(fond.centre) }, b: { value: new THREE.Color(fond.bord) } }, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform vec3 c, b; void main(){ float d = length(v - vec2(-0.2, 0.25)); gl_FragColor = vec4(mix(c, b, smoothstep(0.0, 1.15, d)), 1.0); }' })); F.position.z = -R * e; F.scale.setScalar(1.06); g.add(F);
  const c = a.M(tourne([[R * 1.0, -R * (e + 0.05)], [R * 1.09, -R * (e + 0.05)], [R * 1.12, -0.03], [R * 1.13, 0.06], [R * 1.08, 0.11], [R * 1.02, 0.09], [R * 1.0, 0.03], [R * 1.0, -R * (e + 0.05)]], 96), lai, [0, 0, o.mince ? R * 0.1 : R * 0.7], g); c.rotation.x = Math.PI / 2;
  const v = a.M(new THREE.SphereGeometry(R * 2.2, 60, 20, 0, Math.PI * 2, 0, Math.asin(1 / 2.2)), a.tissu({ couleur: 0xe8f4f8, verre: [0.015, 0.30], rug: 0.02, humide: 1, relief: 0, nuance: 0, sss: 0 }), [0, 0, (o.mince ? R * 0.1 : R * 0.7) - R * 2.2 * Math.cos(Math.asin(1 / 2.2)) + 0.02], g); v.rotation.x = Math.PI / 2; v.renderOrder = 14;
  if (o.manche !== undefined) { const q = new THREE.Group(); q.rotation.z = o.manche; q.position.z = o.mince ? 0 : R * 0.55; a.M(tourne([[0, R * 1.05], [0.05, R * 1.05], [0.05, R * 1.32], [0.075, R * 1.34], [0.075, R * 1.42], [0, R * 1.42]], 30), lai, [0, 0, 0], q); a.M(tourne([[0, R * 1.42], [0.062, R * 1.42], [0.085, R * 1.8], [0.075, R * 2.3], [0.095, R * 2.9], [0.07, R * 3.02], [0, R * 3.05]], 36), a.tissu({ couleur: 0x4a2412, rug: 0.35, humide: 0.6, echelle: 1.2, etire: 6, relief: 0.004, nuance: 0.4, sss: 0 }), [0, 0, 0], q); g.add(q); }
  g.traverse((q) => { q.castShadow = false; });
  const contenu = new THREE.Group(); if (o.mince) contenu.scale.z = 0.35; g.add(contenu);
  return Object.assign(g, { R, contenu });
}
/** Fixe un groupe devant la caméra, dans les repères du dessin, quel que soit le champ. */
export function devant(g: THREE.Object3D, c: THREE.PerspectiveCamera) { const d = 3.212 / Math.tan((c.fov * Math.PI) / 360); g.quaternion.copy(c.quaternion); g.position.set(0, 0, -d).applyQuaternion(c.quaternion).add(c.position); }
