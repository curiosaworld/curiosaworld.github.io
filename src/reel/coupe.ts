/* Une coupe peinte (image fixe) ranimée : la courbe de tons est compensée, puis un code GLSL y ajoute lumières et mouvements. */
import * as THREE from 'three';
import { toile } from './monde';
import { affiche, outils } from './peinture';
export async function coupe(bruit: THREE.Texture, uT: THREE.IUniform, image: string, code = '', u: Record<string, THREE.IUniform> = {}) {
  const im = await affiche(image);
  return toile(`${outils}\nuniform sampler2D uI; ${Object.keys(u).map((k) => `uniform float ${k};`).join(' ')} void main(){ vec2 p = vec2(vUv.x * 600.0, (1.0 - vUv.y) * 640.0); vec3 c = texture2D(uI, vUv).rgb; c = c * (0.62 + 0.95 * c * c); ${code} gl_FragColor = vec4(max(c, 0.0), 1.0); }`, { uB: { value: bruit }, uT, uM: { value: new THREE.Vector2() }, uNuit: { value: 0 }, uI: { value: im }, ...u });
}
