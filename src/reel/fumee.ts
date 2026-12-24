/* Fumées, cendres et vapeurs en volume : des centaines de bouffées en chou-fleur qui montent, roulent et grossissent. */
import * as THREE from 'three';
import { v3, type V3 } from './monde';
export interface Fumee {
  n: number;
  /** GLSL : à partir de a (âge 0-1), k, k2, k3 (hasards) et uT, calcule c (centre) et r (rayon). */
  chemin: string;
  /** Tours par seconde. */ vitesse: number;
  /** GLSL : modifie col (matière), em (lumière propre) et op ; lit a, n (relief 0-1), vP (position), k. */ teinte?: string;
  soleil: V3; lumiere: number; force?: number; ombre: number; brume?: number; densite?: number;
  relief?: number; grain?: number; /** 0 : relief dur ; 1 : poudre veloutée. */ velours?: number; /** Bords fondus (fumée légère) au lieu d'un nuage dense. */ doux?: boolean; detail?: number; uniformes?: Record<string, THREE.IUniform>; matiere?: number;
}
export function fumee(bruit: THREE.Texture, uT: THREE.IUniform, o: Fumee) {
  const g = new THREE.IcosahedronGeometry(1, o.detail ?? 9); const C = (n: number) => ({ value: new THREE.Color(n) }), U = o.uniformes ?? {};
  const u = { uT, uB: { value: bruit }, uS: { value: v3(o.soleil).normalize() }, uL: C(o.lumiere), uO: C(o.ombre), uM: C(o.matiere ?? 0x8c857d), uF: { value: o.force ?? 1 }, uBr: C(o.brume ?? 0), uD: { value: o.densite ?? 0 }, ...U }, dU = Object.keys(U).map((k) => `uniform float ${k};`).join(' ');
  const h = 'float hs(float n){ return fract(sin(n * 12.9898) * 43758.5453); }';
  const m = new THREE.ShaderMaterial({ transparent: !!o.doux, depthWrite: !o.doux, uniforms: u, vertexShader: /* glsl */ `uniform float uT; uniform sampler2D uB; ${dU} varying vec3 vN, vP, vO; varying float vA, vK, vR, vH; ${h}
    float bosse(vec3 p){ vec3 w = pow(abs(normalize(p)), vec3(4.0)); w /= w.x + w.y + w.z; vec2 d = vec2(vK * 3.7, uT * 0.004 + vK); return textureLod(uB, p.zy * 0.20 + d, 1.0).g * w.x + textureLod(uB, p.xz * 0.20 + d, 1.0).g * w.y + textureLod(uB, p.xy * 0.20 + d, 1.0).g * w.z; }
    void main(){ float i = float(gl_InstanceID), k = hs(i + 1.0), k2 = hs(i * 1.7 + 5.0), k3 = hs(i * 2.3 + 9.0); vK = k; float a = fract(uT * ${o.vitesse.toFixed(4)} + (i + k * 0.8) / ${o.n.toFixed(1)}); vA = a; vec3 c = vec3(0.0); float r = 1.0; { ${o.chemin} }
      float t = uT * 0.10 * (k2 - 0.5) + k3 * 6.28; mat2 q = mat2(cos(t), sin(t), -sin(t), cos(t)); vec3 p = position; p.xy = q * p.xy; p.xz = q * p.xz; float e = 0.09, f = ${(o.relief ?? 0.55).toFixed(2)}; vec3 n0 = normalize(p), x = normalize(cross(n0, vec3(0.31, 0.9, 0.23))), y = cross(n0, x); float h0 = bosse(n0), h1 = bosse(normalize(n0 + x * e)), h2 = bosse(normalize(n0 + y * e));
      vec3 n = normalize(n0 - (x * (h1 - h0) + y * (h2 - h0)) / e * f * 1.1); vH = h0; vN = n; vO = n0; vR = r; vec4 w = modelMatrix * vec4(c + n0 * r * (1.0 - f * 0.55 + h0 * f), 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform float uT, uF, uD; uniform sampler2D uB; uniform vec3 uS, uL, uO, uM, uBr; ${dU} varying vec3 vN, vP, vO; varying float vA, vK, vR, vH;
    void main(){ vec3 w = pow(abs(vO), vec3(4.0)); w /= w.x + w.y + w.z; float s = ${(o.grain ?? 0.62).toFixed(2)}; vec2 d = vec2(vK * 5.0, uT * 0.006); vec3 q = vO * s; vec4 bx = texture2D(uB, q.zy + d), by = texture2D(uB, q.xz + d), bz = texture2D(uB, q.xy + d); float n = bx.g * w.x + by.g * w.y + bz.g * w.z; vec3 g = vec3(0.0, dFdx(n), dFdy(n)); vec3 V = normalize(cameraPosition - vP), N = normalize(vN); vec3 dx = dFdx(vP), dy = dFdy(vP); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 gr = (dFdx(n) * r1 + dFdy(n) * r2) * sign(det) / max(abs(det), 1e-6); float lg = length(gr); gr *= min(1.0, 0.9 / max(lg * vR * 0.55, 1e-4)); N = normalize(N - gr * vR * ${(0.55 * (1 - 0.75 * (o.velours ?? 0))).toFixed(3)});
      float a = vA, k = vK, op = 1.0; vec3 col = uM, em = vec3(0.0); float cre = mix(smoothstep(0.35, 0.8, n) * smoothstep(0.30, 0.72, vH), 0.62, ${(o.velours ?? 0).toFixed(2)}); { ${o.teinte ?? ''} }
      float di = dot(N, uS), l = smoothstep(-0.25, 0.95, di); vec3 lu = uL * uF * l * (0.45 + 0.75 * cre) + uO * (0.62 + 0.38 * N.y) * (0.45 + 0.75 * cre); float bord = pow(1.0 - max(dot(normalize(vN), V), 0.0), 3.0); lu += uL * uF * bord * 0.35 * smoothstep(-0.4, 0.6, dot(-V, uS)); vec3 c = col * lu + em;
      ${o.doux ? 'op *= pow(max(dot(normalize(vN), V), 0.0), 1.4) * (0.35 + 0.8 * n);' : 'float gr2 = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); if (max(dot(normalize(vO), V), 0.0) * 2.6 * op < gr2) discard;'}
      gl_FragColor = vec4(mix(uBr, c, exp(-pow(length(cameraPosition - vP) * uD, 2.0))), op); }` });
  const f = new THREE.InstancedMesh(g, m, o.n), I = new THREE.Matrix4(); for (let i = 0; i < o.n; i++) f.setMatrixAt(i, I); f.frustumCulled = false; if (o.doux) f.renderOrder = 12; return f;
}
