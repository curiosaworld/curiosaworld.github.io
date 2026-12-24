import * as THREE from 'three';

export const plein = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** Une seule image de bruit, sans raccord visible, nourrit toutes les matières :
 *  R relief doux · V volutes (fumée, nuages) · B crêtes (roche, fibres) · A grain fin. */
export function matiere(rendu: THREE.WebGLRenderer, taille = 512) {
  const cible = new THREE.WebGLRenderTarget(taille, taille, {
    type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false,
  });
  const mat = new THREE.ShaderMaterial({ vertexShader: plein, fragmentShader: /* glsl */ `
    varying vec2 vUv;
    vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float val(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
      #define H(o) h2(mod(i + o, n) + n * 1.7).x
      return mix(mix(H(vec2(0, 0)), H(vec2(1, 0)), f.x), mix(H(vec2(0, 1)), H(vec2(1, 1)), f.x), f.y); }
    float bulle(vec2 p, float n){ vec2 i = floor(p), f = fract(p); float d = 1.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); d = min(d, length(o + h2(mod(i + o, n) + n * 3.1) - f)); } return 1.0 - d; }
    void main(){
      float r = 0.0, g = 0.0, b = 0.0, a = 0.0, k = 0.5, n = 4.0;
      for (int i = 0; i < 6; i++) { float v = val(vUv * n, n); r += v * k; b += (1.0 - abs(2.0 * v - 1.0)) * k; n *= 2.0; k *= 0.5; }
      k = 0.55; n = 5.0; for (int i = 0; i < 5; i++) { g += bulle(vUv * n, n) * k; n *= 2.0; k *= 0.45; }
      k = 0.5; n = 40.0; for (int i = 0; i < 3; i++) { a += val(vUv * n, n) * k; n *= 2.0; k *= 0.55; }
      gl_FragColor = vec4(r, g, b, a);
    }` });
  passe(rendu, mat, cible);
  mat.dispose();
  cible.texture.anisotropy = 4;
  return cible.texture;
}

const triangle = new THREE.PlaneGeometry(2, 2);
export function passe(rendu: THREE.WebGLRenderer, mat: THREE.Material, cible: THREE.WebGLRenderTarget | null) {
  const s = new THREE.Scene(); const m = new THREE.Mesh(triangle, mat); m.frustumCulled = false; s.add(m);
  const avant = rendu.getRenderTarget();
  rendu.setRenderTarget(cible); rendu.render(s, new THREE.Camera()); rendu.setRenderTarget(avant);
}

/** Un studio photo : grandes boîtes à lumière, pour des reflets crédibles sur les matières humides ou polies. */
export function studio(rendu: THREE.WebGLRenderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x2a2624);
  const boite = (c: number, f: number, x: number, y: number, z: number, l: number, h: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  boite(0xfff4e4, 9, -6, 7, 6, 6, 4); boite(0xdfeaff, 3.2, 8, 2, 4, 3, 7); boite(0xffd9b8, 2.4, 0, -8, 3, 9, 3); boite(0xffffff, 5, 2, 6, -7, 8, 2);
  const g = new THREE.PMREMGenerator(rendu); const env = g.fromScene(s, 0.03).texture; g.dispose();
  return env;
}

/** Ajoute à un matériau three.js un relief et des nuances tirés de la matière commune (projection sur trois axes). */
export function texturer(mat: THREE.MeshStandardMaterial, bruit: THREE.Texture, o: { echelle: number; relief: number; nuance: number; etire?: number }, sommet = '', uniformes: Record<string, THREE.IUniform> = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBruit: { value: bruit }, ...uniformes });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vObj, vNo; varying float vMu; ${Object.keys(uniformes).map((u) => `uniform float ${u};`).join(' ')} attribute float bat;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = position; vNo = normal; vMu = bat; ${sommet}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vObj, vNo; varying float vMu; uniform sampler2D uBruit;
      float haut(vec3 p, vec3 w){ vec3 q = p * ${o.echelle.toFixed(5)}; vec2 e = vec2(1.0, ${(o.etire ?? 1).toFixed(2)});
        vec2 a = mat2(0.82, 0.57, -0.57, 0.82) * q.xy;
        vec4 x = texture2D(uBruit, q.zy * e), y = texture2D(uBruit, q.xz), z = texture2D(uBruit, a * e);
        vec4 t = x * w.x + y * w.y + z * w.z; vec4 f = texture2D(uBruit, a * 3.1 + 0.37);
        return t.b * 0.6 + t.r * 0.25 + f.b * 0.22 * w.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wT = pow(abs(normalize(vNo)), vec3(4.0)); wT /= wT.x + wT.y + wT.z; float hT = mix(0.55, haut(vObj, wT), 0.22 + 0.78 * vMu);
        diffuseColor.rgb *= 1.0 + (hT - 0.55) * ${o.nuance.toFixed(2)};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float hx = dFdx(hT) * ${o.relief.toFixed(2)}, hy = dFdy(hT) * ${o.relief.toFixed(2)};
          vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2)); }`);
  };
}
