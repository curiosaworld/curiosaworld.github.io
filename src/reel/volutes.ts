/* Nuages et gaz en volume : pour chaque pixel, un rayon traverse la matière et ramasse la lumière en chemin. */
import * as THREE from 'three';
import { v3, type V3 } from './monde';
import type { Fabrique, Outils } from './moteur';
import type { Site } from './vivant';
import { attentes } from './attente';
import { COTE, calculer } from './bruit3';

let grain3: THREE.Data3DTexture | undefined;
/** Bruit en trois dimensions, sans raccord : R volutes en chou-fleur, V filaments doux. */
export function bruit3(): THREE.Data3DTexture {
  if (grain3) return grain3; const N = COTE, tex = (grain3 = new THREE.Data3DTexture(new Uint8Array(N * N * N * 2), N, N, N)), poser = (D: Uint8Array<ArrayBuffer>) => { tex.image.data = D; tex.needsUpdate = true; };
  attentes.push(new Promise<void>((fini) => {
    const ici = () => { poser(calculer()); fini(); };
    try { const w = new Worker(new URL('./bruit3.travail.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<Uint8Array<ArrayBuffer>>) => { poser(e.data); w.terminate(); fini(); }; w.onerror = () => { w.terminate(); ici(); }; } catch { ici(); }
  }));
  grain3.format = THREE.RGFormat; grain3.minFilter = grain3.magFilter = THREE.LinearFilter; grain3.wrapS = grain3.wrapT = grain3.wrapR = THREE.RepeatWrapping; grain3.unpackAlignment = 1; grain3.needsUpdate = true; return grain3;
}
const camera = /* glsl */ `uniform mat4 uCam, uInv; varying vec3 vR; void main(){ vec4 q = uInv * vec4(position.xy, 1.0, 1.0); vR = (uCam * vec4(q.xyz / q.w, 0.0)).xyz; gl_Position = vec4(position.xy, 0.99999, 1.0); }`;
const entete = /* glsl */ `precision highp sampler3D; varying vec3 vR; uniform sampler3D uV; uniform float uT; uniform vec3 uS;
  vec2 V3(vec3 q){ return texture(uV, q).rg; } float grain(){ return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }
  float lis(float a, float b, float x){ return smoothstep(a, b, x); } mat2 tour(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }`;
/** Dessin préparé avant l'image : le moteur l'appelle pour chaque écran « réduit » visible. */
export interface Avant { scene: THREE.Scene; cible: THREE.WebGLRenderTarget; dessiner(rendu: THREE.WebGLRenderer, c: THREE.Camera, l: number, h: number, part: number): void }
/** Écran calculé par pixel, derrière les objets solides et devant le ciel. vR : direction du regard. */
export function ecran(fragment: string, uniforms: Record<string, THREE.IUniform>, o: { fusion?: THREE.Blending; ordre?: number; devant?: boolean; /** Calculé à part, en plus petit, puis agrandi en douceur. */ reduit?: boolean; /** Une copie en miniature : centre, échelle, inclinaison. */ place?: { c: V3; s: number; x?: number; z?: number } } = {}) {
  const u: Record<string, THREE.IUniform> = { uV: { value: bruit3() }, uCam: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uO: { value: new THREE.Vector3() }, ...uniforms };
  const plein = `${entete} uniform vec3 uO; ${fragment}`, suivre = (c: THREE.Camera) => { u.uCam.value.copy(c.matrixWorld); u.uInv.value.copy((c as THREE.PerspectiveCamera).projectionMatrixInverse); (u.uO.value as THREE.Vector3).setFromMatrixPosition(c.matrixWorld); if (o.place) { const p = o.place, R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.x ?? 0, 0, p.z ?? 0)); (u.uO.value as THREE.Vector3).sub(v3(p.c)).divideScalar(p.s).applyMatrix4(R); (u.uCam.value as THREE.Matrix4).premultiply(R); } }, w = { uBas: { value: null as THREE.Texture | null }, uPlein: { value: new THREE.Vector2(1, 1) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: null, transparent: true, depthWrite: false, depthTest: !o.devant, fog: false, uniforms: o.reduit ? w : u, vertexShader: o.reduit ? 'void main(){ gl_Position = vec4(position.xy, 0.99999, 1.0); }' : camera, fragmentShader: o.reduit ? 'uniform sampler2D uBas; uniform vec2 uPlein; void main(){ vec4 c = texture2D(uBas, gl_FragCoord.xy / uPlein); if (c.a < 0.003) discard; gl_FragColor = c; }' : plein, blending: o.fusion ?? THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
  m.frustumCulled = false; m.renderOrder = o.ordre ?? -3; if (!o.reduit) m.onBeforeRender = (_r, _s, c) => suivre(c);
  else { const scene = new THREE.Scene(), q = new THREE.Mesh(m.geometry, new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, fog: false, blending: THREE.NoBlending, uniforms: u, vertexShader: camera, fragmentShader: plein })), cible = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }), fond = new THREE.Color(); q.frustumCulled = false; scene.add(q); w.uBas.value = cible.texture;
    m.userData.avant = { scene, cible, dessiner(rendu: THREE.WebGLRenderer, c: THREE.Camera, l: number, h: number, part: number) { suivre(c); w.uPlein.value.set(l, h); const L = Math.max(1, Math.round(l * part)), H = Math.max(1, Math.round(h * part)); if (cible.width !== L || cible.height !== H) cible.setSize(L, H); const a = rendu.getClearAlpha(); rendu.getClearColor(fond); rendu.setClearColor(0, 0); rendu.setRenderTarget(cible); rendu.clear(); rendu.render(scene, c); rendu.setClearColor(fond, a); } } satisfies Avant; }
  m.userData.source = { fragment, uniforms, o };
  return Object.assign(m, { u });
}
/** La même image calculée, en plus petit et ailleurs : le programme est déjà prêt. */
export const copie = (m: THREE.Object3D, c: V3, s: number, x = 0, z = 0) => { const q = m.userData.source as { fragment: string; uniforms: Record<string, THREE.IUniform>; o: Parameters<typeof ecran>[2] }; return ecran(q.fragment, { ...q.uniforms }, { ...q.o, place: { c, s, x, z } }); };
export interface Nuees { /** GLSL : à partir de p, rend d (1 au cœur, 0 au bord, négatif dehors). */ forme: string; bas: number; haut: number; /** Pas de l'ombre portée dans le nuage (4 par défaut). */ ombres?: number; portee: number; soleil: V3; lumiere: number; force?: number; ciel: number; sol: number; brume: number; voile?: number; echelle?: number; mord?: number; densite?: number; pas?: number; vent?: V3; tete?: string; uniformes?: Record<string, THREE.IUniform>; /** GLSL : ajoute à em (lumière propre). */ lueur?: string; doux?: number; eclat?: number }
/** Un ciel de nuages, éclairés en épaisseur : ombre propre, liseré d'argent, brume au loin. */
export function nuees(uT: THREE.IUniform, o: Nuees) {
  const C = (n: number) => ({ value: new THREE.Color(n) }), U = o.uniformes ?? {}, f = (x: number) => x.toFixed(5), e = o.echelle ?? 0.1, N = o.pas ?? 56;
  return ecran(/* glsl */ `uniform vec3 uL, uZ, uG, uB; ${Object.entries(U).map(([k, x]) => `uniform ${(x.value as { isVector3?: boolean })?.isVector3 ? 'vec3' : 'float'} ${k};`).join(' ')} ${o.tete ?? ''}
    float forme(vec3 p){ float d = 0.0; { ${o.forme} } return d; }
    float dens(vec3 p, bool fin){ float d = forme(p); if (d <= -0.05) return 0.0; vec3 q = p * ${f(e)} - vec3(${(o.vent ?? [0.004, 0.0015, 0]).map(f).join(', ')}) * uT; vec2 n = V3(q); d = d - (1.0 - n.r * 0.82 - n.g * 0.24) * ${f(o.mord ?? 0.9)}; if (d <= 0.0) return 0.0; if (fin) d -= (1.0 - V3(q * 3.7 + 0.3).r) * 0.20 * (1.0 - min(d * 2.0, 1.0)); return clamp(d * ${f(1 / (o.doux ?? 0.22))}, 0.0, 1.0); }
    void main(){ vec3 r = normalize(vR); float a = (${f(o.bas)} - uO.y) / r.y, b = (${f(o.haut)} - uO.y) / r.y, t0 = max(min(a, b), 0.0), t1 = min(max(a, b), ${f(o.portee)}); if (abs(r.y) < 1e-4) { t0 = 0.0; t1 = uO.y > ${f(o.bas)} && uO.y < ${f(o.haut)} ? ${f(o.portee)} : 0.0; } if (t1 <= t0) discard;
      float mu = dot(r, uS), ph = 0.55 + 1.9 * pow(max(mu, 0.0), 10.0) + 0.5 * pow(max(mu, 0.0), 3.0) + 0.15 * mu * mu, pas = (t1 - t0) / ${N}.0, t = t0 + pas * grain(), T = 1.0, loin = 0.0, pw = 0.0; vec3 c = vec3(0.0); float vide = 0.0;
      for (int i = 0; i < ${N}; i++) { if (t > t1 || T < 0.015) break; vec3 p = uO + r * t; float d = dens(p, true); if (d > 0.004) { float om = 0.0, l = ${f((o.haut - o.bas) * 0.03)}; for (int k = 0; k < ${o.ombres ?? 4}; k++) { om += dens(p + uS * l * (float(k) + 0.6), false) * l; l *= 1.75; }
          float k = ${f(o.densite ?? 1)}, h = clamp((p.y - ${f(o.bas)}) / ${f(o.haut - o.bas)}, 0.0, 1.0), so = exp(-om * k * 1.1) + 0.28 * exp(-om * k * 0.24); vec3 em = vec3(0.0); { ${o.lueur ?? ''} } vec3 lu = uL * so * ph * (1.0 - 0.55 * exp(-d * 5.0)) * ${f(o.force ?? 1)} + mix(uG, uZ, 0.25 + 0.75 * h) * (0.55 + 0.45 * d) + em; float al = 1.0 - exp(-d * k * pas); c += lu * al * T; loin += t * al * T; pw += al * T; T *= 1.0 - al; }
        t += pas; }
      float A = 1.0 - T; if (A < 0.004) discard; float v = 1.0 - exp(-pow(loin / max(pw, 1e-4) * ${f(o.voile ?? 0)}, 1.4)); gl_FragColor = vec4(mix(c, uB * A, v) * ${f(o.eclat ?? 1)}, A); }`,
  { uT, uS: { value: v3(o.soleil).normalize() }, uL: C(o.lumiere), uZ: C(o.ciel), uG: C(o.sol), uB: C(o.brume), ...U }, { reduit: true });
}
/** Gaz lumineux : le rayon additionne la lumière. code : à partir de p, remplit g (couleur émise) et k (poussière qui absorbe). */
export function gaz(uT: THREE.IUniform, o: { rayon: number; centre?: V3; code: string; pas?: number; tete?: string; uniformes?: Record<string, THREE.IUniform> }) { const U = o.uniformes ?? {}, N = o.pas ?? 56, R = o.rayon.toFixed(3), c = o.centre ?? [0, 0, 0];
  return ecran(/* glsl */ `${Object.keys(U).map((k) => `uniform float ${k};`).join(' ')} ${o.tete ?? ''}
    void main(){ vec3 r = normalize(vR), o = uO - vec3(${c.map((x) => x.toFixed(4)).join(', ')}); float b = dot(o, r), q = dot(o, o) - ${R} * ${R}, D = b * b - q; if (D < 0.0) discard; D = sqrt(D); float t0 = max(-b - D, 0.0), t1 = -b + D; if (t1 < 0.0) discard; float pas = (t1 - t0) / ${N}.0, t = t0 + pas * grain(), T = 1.0; vec3 c = vec3(0.0);
      for (int i = 0; i < ${N}; i++) { vec3 p = o + r * t; float bord = smoothstep(1.0, 0.72, length(p) / ${R}); vec3 g = vec3(0.0); float k = 0.0; { ${o.code} } T *= exp(-k * bord * pas); c += g * bord * T * pas; t += pas; if (T < 0.01) break; }
      gl_FragColor = vec4(c, 1.0 - T); }`, { uT, uS: { value: new THREE.Vector3(0, 1, 0) }, ...U }); }
/** Le schéma peint de l'étape 0, posé comme un décor parmi les autres. */
export async function tableau(o: Outils, f: Fabrique): Promise<Site> { const p = f(o); await p.charger(); p.etape(0, true); return { groupe: p.scene, brume: 0, densite: 0.00001, cle: [[0, 1, 0], 0, 0], image: (t, dt, s) => p.image(t, dt, s) }; }
/** Des ondes ou des traits lumineux qui voyagent de A à B. code (GLSL) : à partir de k, k2, k3 (hasards) et i, remplit A, B, C (couleur). */
export function rayonsVifs(uT: THREE.IUniform, n: number, code: string, o: { vitesse?: number; long?: number; onde?: number; tours?: number; large?: number; force?: number; uniformes?: Record<string, THREE.IUniform>; devant?: boolean } = {}) { const S = 28, g = new THREE.InstancedBufferGeometry(), P: number[] = [], I: number[] = [], U = o.uniformes ?? {}; for (let i = 0; i <= S; i++) { P.push(i / S, -1, 0, i / S, 1, 0); if (i < S) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.instanceCount = n; const f = (x: number) => x.toFixed(4);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !o.devant, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT, ...U }, vertexShader: `uniform float uT; ${Object.keys(U).map((k) => `uniform float ${k};`).join(' ')} varying vec2 vQ; varying vec3 vC; float hs(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
    void main(){ float i = float(gl_InstanceID), k = hs(i + 1.0), k2 = hs(i * 1.7 + 5.0), k3 = hs(i * 2.3 + 9.0), L = ${f(o.long ?? 0.2)}; vec3 A = vec3(0.0), B = vec3(1.0), C = vec3(1.0); { ${code} } float a = fract(uT * ${f(o.vitesse ?? 0.15)} + k3) * (1.0 + L) - L, x = position.x, s = clamp(a + x * L, 0.0, 1.0); vec4 q = viewMatrix * modelMatrix * vec4(mix(A, B, s), 1.0); vec2 d = normalize((viewMatrix * modelMatrix * vec4(B - A, 0.0)).xy + 1e-5), e = vec2(-d.y, d.x); float w = ${f(o.large ?? 0.03)} * max(1.0, -q.z * 0.03); q.xy += e * (position.y * w + sin(x * 6.2832 * ${f(o.tours ?? 3)}) * ${f(o.onde ?? 0)} * sin(x * 3.14159)); vQ = vec2(x, position.y); vC = C * smoothstep(0.0, 0.08, a + x * L + 0.001) * smoothstep(1.0, 0.92, a + x * L); gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec2 vQ; varying vec3 vC; void main(){ float b = 1.0 - vQ.y * vQ.y; gl_FragColor = vec4(vC * b * b * smoothstep(0.0, ${(o.onde ?? 0) > 0 ? '0.3' : '0.95'}, vQ.x) * smoothstep(1.0, ${(o.onde ?? 0) > 0 ? '0.7' : '0.98'}, vQ.x) * ${f(o.force ?? 1.5)}, 1.0); }` })); m.frustumCulled = false; m.renderOrder = 9; return m; }
