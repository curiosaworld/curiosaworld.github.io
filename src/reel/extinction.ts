import { feuilleVierge } from './toile';
import * as THREE from 'three';
import { type Fabrique } from './moteur';
import { ambiance, ciel, creature, ecailles, feuillage, fougere, fronde, hasard, houppier, lisser, modele, pbr, peau, photo, poussiere, rameau, semer, terrain, toile, touffe, tronc, Lieux, Voyage, type Creature, type Lieu, type Modele, type V3, type Vue } from './monde';
import { foret } from './cretace';
import { ammonite } from './relief';
import { animerTrex } from './trex';
import { image, outils } from './peinture';

const VUES: [string, Vue][] = [
  ['falaise', { de: [0.2, 2.95, 12.2], vers: [0, 2.92, 0], champ: 28 }],
  ['falaise', { de: [-4.9, 1.5, 8.4], vers: [0.5, 2.75, 0], champ: 38, net: 9.4, flou: 0.25 }],
  ['foret', { de: [-6.2, 1.15, 10.2], vers: [0.0, 2.75, -1.5], champ: 41, net: 10, flou: 0.25 }],
  ['falaise', { de: [-0.7, 2.75, 3.5], vers: [0.0, 2.62, 0.6], champ: 27, net: 2.9, flou: 0.7 }],
  ['espace', { de: [0, 0, 5], vers: [0, 0, 0] }], ['cratere', { de: [0, 0, 5], vers: [0, 0, 0] }],
  ['nuit', { de: [-4.5, 1.5, 11], vers: [1, 3.6, -4], champ: 46, net: 11, flou: 0.2 }],
  ['aube', { de: [0.36, 0.13, 5.35], vers: [0.03, 0.105, 4.5], champ: 26, net: 0.82, flou: 0.6 }],
  ['jardin', { de: [-0.42, 1.52, 0.70], vers: [0.012, 1.615, 0], champ: 22, net: 0.8, flou: 0.7 }],
];
const KPG = 2.62;
/** Épaisseur de la falaise : gradins des bancs durs, creux des bancs tendres, ravines. */
const front = (x: number, y: number) => { const w = y + 0.05 * Math.sin(x * 0.8 + 1) + 0.03 * Math.sin(x * 2.3), dur = Math.sin(w * 7.3) * 0.5 + Math.sin(w * 17.1 + 2) * 0.28 + Math.sin(w * 41) * 0.12; const rav = Math.abs(Math.sin(x * 0.55 + 0.6 + Math.sin(y * 0.7) * 0.25)) ** 0.5; return (5.4 - y) * 0.2 + dur * 0.085 - (1 - rav) * 0.5 + 0.07 * Math.sin(x * 3.7 + y * 2.1) * Math.sin(x * 1.3 - y * 3.2) - 0.10 * Math.exp(-(((w - KPG) / 0.07) ** 2)); };

const espace = /* glsl */ `${outils} uniform sampler2D uJ, uMa; uniform float uAge;
vec3 roc(vec2 q, float r, vec3 S){ float a = atan(q.y, q.x); float R = r * (1.0 + 0.10 * sin(a * 3.0 + 1.0) + 0.06 * sin(a * 7.0)); float d = length(q) / R; if (d > 1.0) return vec3(-1.0); vec3 n = vec3(q.x / R, -q.y / R, sqrt(1.0 - d * d)); vec2 u = q / r * 0.16 + 0.3; float h = B(u).b, e = 0.012; n.xy -= (vec2(B(u + vec2(e, 0.0)).b, B(u - vec2(0.0, e)).b) - h) * 4.0; for (int i = 0; i < 6; i++) { vec2 c = vec2(h1(float(i) + 3.0), h1(float(i) + 11.0)) * 1.3 - 0.65; float k = length(q / r - c) / (0.12 + 0.17 * h1(float(i) + 29.0)); n.xy += normalize(q / r - c + 0.001) * vec2(1.0, -1.0) * smoothstep(1.0, 0.75, k) * k * 0.9; } n = normalize(n); return vec3(0.34, 0.30, 0.26) * (0.6 + 0.7 * h) * (max(dot(n, S), 0.0) * 2.4 + 0.015); }
void main(){ vec2 p = vec2(vUv.x * 600.0, (1.0 - vUv.y) * 640.0); vec3 S = normalize(vec3(-0.75, 0.42, 0.50)); vec3 c = etoiles(p * 0.9 + uM * 3.0) * 0.8;
  float T = uAge; vec2 cc = vec2(392.0, 700.0) - uM * 4.0; float R = 400.0; vec4 b = boule(p, cc, R); c += air(p, cc, R, S, 17.0) * 1.5;
  vec2 cible = vec2(320.0, 460.0) - uM * 4.0, dep = vec2(96.0, 92.0); float vol = clamp(T / 6.4, 0.0, 1.0), feu = max(T - 6.4, 0.0);
  if (b.w > 0.0) { vec3 g = globe(uJ, uMa, b.xyz, R, -0.30, -0.235 + uT * 0.00015, S, uT * 0.00012); if (feu > 0.0) { vec2 q = (p - cible) * vec2(1.0, 1.5); float d = length(q), o = feu * 46.0; float bruit = B(p * 0.012 + feu * 0.02).b; g += vec3(4.5, 1.6, 0.35) * exp(-abs(d - o) / (5.0 + feu * 3.0)) * exp(-feu * 0.55) * (0.4 + 1.2 * bruit) + vec3(6.0, 3.4, 1.4) * exp(-d / (18.0 + feu * 14.0)) * exp(-feu * 0.42); g = mix(g, vec3(0.16, 0.10, 0.07) * (0.6 + bruit), smoothstep(o, o * 0.4, d) * smoothstep(0.6, 3.0, feu) * 0.7); } g = g / (1.0 + 0.55 * max(g.r, max(g.g, g.b)) * step(feu, 0.0)); c = mix(c, g, b.w); }
  vec2 dir = normalize(cible - dep), a = mix(dep, cible, vol * vol * 0.35 + vol * 0.65); float r = mix(62.0, 6.0, pow(vol, 0.8));
  if (feu <= 0.0) { vec2 q = p - a; float l = dot(q, dir), t = abs(dot(q, vec2(-dir.y, dir.x))); float entre = smoothstep(0.62, 0.95, vol); float tr = exp(-t / (r * (0.55 + 0.25 * clamp(-l / 200.0, 0.0, 2.0)))) * smoothstep(r, -r, l) * exp(l / (70.0 + 200.0 * entre)); c += vec3(3.2, 1.25, 0.34) * tr * entre * (0.55 + 0.9 * B(vec2(l * 0.006 + uT * 1.4, t * 0.02)).r) + vec3(5.0, 3.0, 1.4) * entre * exp(-length(q - dir * r * 0.6) / (r * 0.8)); vec3 k = roc(tour(uT * 0.12) * q, r, S); if (k.x >= 0.0) c = mix(k, k + vec3(2.2, 0.8, 0.2) * smoothstep(-0.2, 1.0, l / r), entre); }
  gl_FragColor = vec4(c + vec3(1.0, 0.86, 0.66) * 2.6 * exp(-feu * 5.0) * step(0.0001, feu), 1.0); }`;
const cratere = /* glsl */ `${outils}
float alt(vec2 q){ float r = length(q), a = atan(q.y, q.x); vec4 b = B(q * 0.10), d = B(q * 0.37 + 0.3); float w = r + (b.r - 0.5) * 0.75 + 0.10 * sin(a * 5.0); float h = 0.0; h += 0.62 * exp(-pow((w - 3.55) / 0.42, 2.0)) * (0.65 + 0.7 * d.r); h -= 0.50 * smoothstep(3.3, 2.75, w); h += 0.52 * exp(-pow((w - 1.55) / 0.26, 2.0)) * (0.35 + 1.1 * d.r); float ter = w * 5.0; h += 0.09 * (smoothstep(0.2, 0.8, fract(ter)) - fract(ter)) * smoothstep(2.4, 2.9, w) * smoothstep(3.6, 3.2, w); h += 0.30 * smoothstep(3.6, 4.4, w) * exp(-(w - 3.7) * 0.55) * (0.55 + 0.35 * B(vec2(a * 0.6, r * 0.12)).g + 0.3 * d.r); h += (d.r - 0.5) * 0.12 + (B(q * 1.3).r - 0.5) * 0.05; return h; }
void main(){ vec2 s = (vUv - 0.5) * vec2(0.9375, 1.0); float g = -0.35 + uT * 0.008 + uM.x * 0.06; vec3 ro = vec3(sin(g) * 9.2, 5.9 + uM.y * 0.3, cos(g) * 9.2), f = normalize(vec3(0.0, -0.35, 0.0) - ro), u = normalize(cross(f, vec3(0.0, 1.0, 0.0))), v = cross(u, f), d = normalize(f * 1.32 + u * s.x + v * s.y); vec3 S = normalize(vec3(-0.75, 0.30, -0.35));
  vec3 fond = mix(vec3(0.50, 0.24, 0.12), vec3(0.09, 0.075, 0.085), smoothstep(-0.05, 0.35, d.y)) * (0.7 + 0.6 * B(vec2(atan(d.x, d.z) * 0.5, d.y * 1.1) + uT * 0.002).g); vec3 c = fond;
  float t = (ro.y - 1.1) / max(-d.y, 0.02), pr = t; bool ok = false; if (d.y < -0.01) for (int i = 0; i < 110; i++) { vec3 p = ro + d * t; float h = p.y - alt(p.xz); if (h < 0.004 * t * 0.2) { ok = true; break; } pr = t; t += max(h * 0.42, 0.012); if (t > 34.0) break; }
  if (ok) { vec3 p = ro + d * t; float e = 0.012 + t * 0.0012, h = alt(p.xz); vec3 n = normalize(vec3(h - alt(p.xz + vec2(e, 0.0)), e, h - alt(p.xz + vec2(0.0, e)))); float r = length(p.xz); float o = 1.0; for (int i = 1; i < 9; i++) { float k = float(i) * 0.11; o = min(o, 1.0 - clamp((alt(p.xz + S.xz * k) - h - S.y * k) * 6.0, 0.0, 1.0)); }
    vec4 b = B(p.xz * 0.22), b2 = B(p.xz * 1.9); vec3 m = mix(vec3(0.20, 0.155, 0.13), vec3(0.42, 0.34, 0.27), b.r * 0.8 + b2.a * 0.4) * (0.7 + 0.6 * b2.r); m = mix(m, vec3(0.10, 0.085, 0.08), smoothstep(0.75, 0.55, n.y)); vec3 l = m * (max(dot(n, S), 0.0) * o * vec3(3.0, 1.75, 1.0) + vec3(0.30, 0.25, 0.26) * (0.4 + 0.6 * n.y) * smoothstep(-0.6, 0.2, h + 0.3));
    float bas = smoothstep(-0.36, -0.52, h) * smoothstep(3.3, 2.6, r); vec2 q = p.xz * 0.5 + uT * 0.002; float cr = B(q).b, cr2 = B(q * 2.7 + 0.2).b; float chaud = bas * (0.25 + 0.85 * smoothstep(0.52, 0.86, cr * 0.65 + cr2 * 0.42)) * (0.75 + 0.35 * smoothstep(2.6, 0.0, r)); l = mix(l, vec3(0.05, 0.03, 0.028), bas * 0.8); l += lave(chaud * 0.98) * 2.3 * bas; l += vec3(1.1, 0.30, 0.06) * exp(-abs(r - 1.55) * 2.5) * max(-n.y * 0.0 + (1.0 - n.y), 0.0) * 0.45;
    float fis = smoothstep(0.80, 0.90, B(p.xz * 0.33 + 0.6).b) * smoothstep(5.8, 3.0, r); l += lave(0.4) * fis * 0.0; c = mix(l, fond * 1.05, 1.0 - exp(-t * t * 0.0026)); }
  // Vapeurs éclairées par la roche fondue
  for (int i = 0; i < 5; i++) { float y = -0.1 + float(i) * 0.38, k = (ro.y - y) / max(-d.y, 0.02); if (k < 0.0 || k > t) continue; vec3 p = ro + d * k; float r = length(p.xz); float n = B(p.xz * 0.13 + vec2(uT * 0.006, float(i) * 0.27)).g * 0.6 + B(p.xz * 0.36 - uT * 0.008 + y).g * 0.4; float w = smoothstep(0.50, 0.80, n) * smoothstep(3.8, 1.4, r) * 0.42; c = mix(c, mix(vec3(0.85, 0.42, 0.20), vec3(0.42, 0.33, 0.30), float(i) / 4.0) * (0.6 + 0.8 * n), w); }
  gl_FragColor = vec4(c, 1.0); }`;

const fabrique: Fabrique = ({ rendu, bruit, niveau }) => {
  const scene = new THREE.Scene(), voyage = new Voyage(), uT = { value: 0 }, uAge = { value: 0 }, leger = niveau !== 'haut'; rendu.localClippingEnabled = true;
  const G = () => new THREE.Group(), L: Record<string, Lieu> = {}; let lieux: Lieux | undefined, vise: [number, boolean] | null = null, etape = 1, tE = 0;
  const uM = { value: new THREE.Vector2() }, commun = { uB: { value: bruit }, uT, uNuit: { value: 0 }, uM, uAge, uJ: { value: null as THREE.Texture | null }, uMa: { value: null as THREE.Texture | null } };
  let trex: Creature, mT: Modele, tri: Creature, merle: Creature, bestiole: Creature, homme: Creature; const voutes: ReturnType<typeof ciel>[] = [];
  return {
    scene, camera: voyage.camera, post: true, ombres: true, net: () => ({ net: voyage.net, flou: voyage.flou }),
    charger: async () => {
      const ec = ecailles(rendu), M = (n: string) => modele(n), P = (n: string) => photo(rendu, n), libre = (x: number, z: number) => z > -12 && z < 2.2 && Math.abs(((x + 60) % 40) - 20) < 7.5;
      const [mc3, vive, morte, m1, m2, m3, m4, m5, roc, herbe, ecorce, terre, jour, masques] = await Promise.all([M('triceratops-crane'), foret({ rendu, bruit, uT, leger: true, libre }), foret({ rendu, bruit, uT, mort: true, leger: true }), M('trex'), M('triceratops'), M('merle'), M('mammifere'), M('humain'), P('cliff_side'), P('rocky_terrain_02'), P('pine_bark'), P('sandstone_cracks'), image(rendu, 'terre-2048', true), image(rendu, 'masques-2048')]);
      commun.uJ.value = jour; commun.uMa.value = masques; mT = m1;
      const voute = (g: THREE.Object3D, c: Parameters<typeof ciel>[1]) => { const v = ciel(bruit, c); g.add(v); voutes.push(v); return ambiance(rendu, v); };
      // 1. La falaise
      { const g = G(), c = { soleil: [-0.62, 0.66, 0.62] as V3, zenith: 0x2f6aa8, horizon: 0xbcd0da, lueur: 0xffe6bc, nuages: 0.5, sol: 0xb09a78 };
        const w = new THREE.PlaneGeometry(22, 5.6, 420, 230), p = w.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 2.6; p.setXYZ(i, x, y, front(x, y)); } w.computeVertexNormals();
        const strates = `float y = p.y + 0.05 * sin(p.x * 0.8 + 1.0) + 0.03 * sin(p.x * 2.3) + (b2.r - 0.5) * 0.035; float gr = dot(col, vec3(0.34)); col = mix(vec3(gr), col, 0.35) * 1.55;
          vec3 pal = mix(vec3(0.86, 0.70, 0.48), vec3(0.72, 0.55, 0.38), step(0.5, fract(y * 1.9 + 0.2))); vec3 cre = mix(vec3(0.52, 0.50, 0.46), vec3(0.70, 0.64, 0.54), smoothstep(0.35, 0.6, fract(y * 1.45))); cre = mix(cre, vec3(0.38, 0.37, 0.37), smoothstep(0.82, 0.5, y));
          col *= mix(cre, pal, step(${KPG.toFixed(2)}, y)); float k = y - ${KPG.toFixed(2)}; float arg = smoothstep(0.012, 0.0, abs(k) - 0.034), rou = smoothstep(0.010, 0.0, abs(k - 0.048) - 0.010), cha = smoothstep(0.012, 0.0, abs(k - 0.092) - 0.022); vec3 cl = vec3(0.40, 0.37, 0.35) * (0.75 + 0.5 * b2.a); col = mix(col, cl * (0.8 + 0.5 * gr), arg); col = mix(col, vec3(0.50, 0.20, 0.075) * (0.7 + 0.6 * b2.a), rou); col = mix(col, vec3(0.055, 0.05, 0.05), cha * 0.92);`;
        const mur = new THREE.Mesh(w, pbr(roc, bruit, { echelle: 0.42, relief: 1.5, retouche: strates })); mur.castShadow = mur.receiveShadow = true; g.add(mur);
        const haut = new THREE.PlaneGeometry(22, 14, 90, 50); haut.rotateX(-Math.PI / 2); { const q = haut.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i) - 7; q.setXYZ(i, x, 5.38 + 0.05 * Math.sin(x * 2.1 + z) + 0.04 * Math.sin(x * 5) - lisser(-0.35, 0.05, z) * 0.18, z + front(x, 5.4) * lisser(-1.4, 0, z) + 0.06); } haut.computeVertexNormals(); }
        const pre = new THREE.Mesh(haut, pbr(herbe, bruit, { echelle: 0.5, relief: 1, teinte: 0xc8c08a })); pre.receiveShadow = true; g.add(pre);
        const bas = new THREE.Mesh(terrain((x, z) => 0.25 * Math.exp(-Math.max(0, z - 1) * 1.1) + 0.05 * Math.sin(x * 1.7 + z) - lisser(20, 60, z) * 4, 90, 110), pbr(terre, bruit, { echelle: 0.4, relief: 1.1, teinte: 0xffffff, retouche: 'col = mix(vec3(dot(col, vec3(0.34))), col, 0.25) * vec3(1.05, 0.96, 0.84);' })); bas.receiveShadow = true; g.add(bas);
        const gal = new THREE.IcosahedronGeometry(1, 3); { const q = gal.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), f = 1 + 0.25 * Math.sin(x * 4 + y * 3) * Math.sin(z * 4 - x); q.setXYZ(i, x * f * 1.2, y * f * 0.75, z * f); } gal.computeVertexNormals(); }
        const r = hasard(5); g.add(semer(gal, pbr(roc, bruit, { echelle: 1.1, relief: 1.2, retouche: 'col = mix(vec3(dot(col, vec3(0.34))), col, 0.45) * 1.2;' }), 130, () => { const s = 0.04 + r() ** 4 * 0.32; return [(r() - 0.5) * 16, 0.14 + s * 0.2, 1.4 + r() ** 2 * 4.5, r() * 6, s]; }));
        // Crâne de tricératops et ammonite pris dans la roche
        const os = creature(mc3, peau(ec, bruit, { fossile: 0x9c7f58 })); os.groupe.scale.setScalar(0.88); os.groupe.position.set(3.75, -0.42, 0.0); os.groupe.rotation.set(0.1, 0.12, -0.06); g.add(os.groupe);
        const am = new THREE.Mesh(ammonite(), pbr(terre, bruit, { local: true, echelle: 3, relief: 0.4, retouche: 'col = mix(vec3(dot(col, vec3(0.34))), col, 0.3) * vec3(1.35, 1.18, 0.98);' }, { roughness: 0.75 })); am.position.set(-1.75, 0.78, front(-1.75, 0.78) + 0.03); am.rotation.set(-0.2, 0, 0.6); am.scale.setScalar(0.92); am.castShadow = am.receiveShadow = true; g.add(am);
        const fer = feuillage(fronde(3, 88, 40, 27), uT, { vent: 0.02 }); g.add(semer(fougere(3, 13, 0.75), fer, 11, (i) => [-2.9 + i * 0.52 + r() * 0.3, 5.3, -0.05 - r() * 0.7, r() * 6, 0.6 + r() * 0.45]));
        const pm = peau(ec, bruit, { plume: 7 }); for (const [x, z, s, cap] of [[1.15, 0.02, 3.4, 0.5], [2.0, -0.12, 3.0, 2.6]]) { const o = creature(m3, pm); o.groupe.position.set(x, 5.34, z); o.groupe.scale.setScalar(s); o.groupe.rotation.y = cap; g.add(o.groupe); }
        const b = creature(m4, peau(ec, bruit, { plume: 9 })); b.groupe.scale.setScalar(4.6); b.groupe.position.set(-1.15, 4.0, front(-1.2, 4.05) + 0.1); g.add(b.groupe);
        homme = creature(m5, peau(ec, bruit, { relief: 0.1 })); homme.groupe.position.set(-1.95, 0.08, 3.0); homme.groupe.rotation.y = -1.95; homme.os.brasG.rotation.z = -1.35; homme.os.avantG.rotation.z = -0.4; homme.os.brasD.rotation.z = -0.2; homme.os.tete.rotation.z = -0.25; g.add(homme.groupe);
        L.falaise = { groupe: g, ciel: c, brume: 0xb9c6ca, densite: 0.004, ambiance: voute(g, c), clarte: 0.62, soleil: { couleur: 0xffe3bc, force: 5.4, vise: [0, 2.2, 1], portee: 7 } }; }
      // 2. Avant : la forêt vivante
      { const g = G(), c = { soleil: [-0.55, 0.6, 0.6] as V3, zenith: 0x3f7fb4, horizon: 0xd6d3b8, lueur: 0xffdca8, nuages: 0.5, sol: 0x8a8566 }; g.add(vive.groupe);
        const pe = peau(ec, bruit, { echelle: 1.15, relief: 1.2 }); tri = creature(m2, peau(ec, bruit, { echelle: 0.95, relief: 1.5 })); tri.groupe.position.set(1.0, 0, 0.6); tri.groupe.rotation.y = 0.35; trex = creature(m1, pe); trex.groupe.position.set(1.8, 0.35, -9.6); trex.groupe.rotation.y = 0.28; g.add(tri.groupe, trex.groupe);
        g.add(poussiere(160, [24, 7, 14], [0, 3.5, 2], 0.011, 0xffe9b8, 0.012, uT, 0.5)); L.foret = { groupe: g, ciel: c, brume: 0xc9c9ac, densite: 0.012, ambiance: voute(g, c), clarte: 0.7, soleil: { couleur: 0xffdca4, force: 6, vise: [0, 1.5, -1.5], portee: 11 } }; }
      // 3. L'espace et le cratère
      for (const [n, code] of [['espace', espace], ['cratere', cratere]]) { const g = G(); g.add(toile(code, commun)); L[n] = { groupe: g }; }
      // 4. La longue nuit, puis les fougères : la même forêt morte
      { const g = G(), c = { soleil: [0.2, 0.22, -0.9] as V3, zenith: 0x14100f, horizon: 0x5a3322, lueur: 0x6e2f12, nuages: 1.15, sol: 0x120d0b, force: 0.75 }; g.add(morte.groupe); g.add(poussiere(900, [24, 11, 18], [0, 5, 4], 0.02, 0x8b8480, 0.055, uT, 0.75), poussiere(90, [20, 7, 16], [0, 3, 0], 0.013, 0xff6a1e, -0.03, uT, 1)); L.nuit = { groupe: g, ciel: c, brume: 0x35211a, densite: 0.03, ambiance: voute(g, c), clarte: 0.75, soleil: { couleur: 0xff8a4c, force: 1.1, vise: [0, 2, 0], portee: 12 } }; }
      { const g = G(), c = { soleil: [-0.5, 0.5, -0.45] as V3, zenith: 0x62788c, horizon: 0xc7c2b4, lueur: 0xffdfae, nuages: 0.85, sol: 0x4a443e }; const r = hasard(8), fer = feuillage(fronde(3, 92, 52, 34), uT, { vent: 0.006 }), sol = new THREE.Mesh(terrain((x, z) => 0.012 * Math.sin(x * 5) + 0.02 * Math.sin(z * 3 + x) + lisser(3.6, -6, z) * 0.5, 60, 120), pbr(await P('burned_ground_01'), bruit, { echelle: 0.9, relief: 1.3, teinte: 0xb5aba0 })); sol.receiveShadow = true; g.add(sol);
        g.add(semer(fougere(4, 11, 0.2), fer, 30, (i) => { const a = i * 2.4, d = 0.22 + i * 0.05; const x = Math.cos(a) * d * 1.3, z = 4.35 + Math.sin(a) * d * 0.8; return z > 4.62 && x > -0.35 && x < 0.75 ? null : [x, 0.0, z, r() * 6, 0.65 + r() * 0.75]; }));
        // Crosses : les jeunes frondes encore enroulées
        const cro = (h: number) => { const q: THREE.Vector3[] = []; for (let i = 0; i <= 46; i++) { const t = i / 46; if (t < 0.55) q.push(new THREE.Vector3(0.012 * Math.sin(t * 4), (t / 0.55) * h, 0)); else { const a = (t - 0.55) / 0.45, A = a * 9.5, R = h * 0.15 * (1 - a * 0.85); q.push(new THREE.Vector3(h * 0.15 - Math.cos(A) * R + 0.01, h + Math.sin(A) * R, a * 0.006)); } } const c3 = new THREE.CatmullRomCurve3(q), t = new THREE.TubeGeometry(c3, 90, h * 0.032, 9); return t; };
        const mc = new THREE.MeshStandardMaterial({ color: 0x6f8f35, roughness: 0.55 }); g.add(semer(cro(0.15), mc, 7, (i) => [-0.19 + i * 0.09 - (i % 3) * 0.1, 0, 4.42 - (i % 2) * 0.1, i * 1.3, 0.7 + r() * 0.5]));
        const t2 = pbr(ecorce, bruit, { echelle: 0.5, relief: 1.4, teinte: 0x54504c }); g.add(semer(tronc(11, 0.4, 3), t2, 34, () => [(r() - 0.5) * 34, 0, -3 - r() * 24, r() * 6, 0.6 + r() * 0.7]));
        bestiole = creature(m4, peau(ec, bruit, { plume: 9 })); bestiole.groupe.position.set(0.05, 0.009, 4.6); bestiole.groupe.rotation.y = 0.75; g.add(bestiole.groupe); L.aube = { groupe: g, ciel: c, brume: 0xaaa69b, densite: 0.06, ambiance: voute(g, c), clarte: 1.0, soleil: { couleur: 0xffd9a0, force: 4.6, vise: [0, 0.1, 4.5], portee: 1.6 } }; }
      // 5. Aujourd'hui : un merle au jardin
      { const g = G(), c = { soleil: [-0.6, 0.55, 0.5] as V3, zenith: 0x3d86cc, horizon: 0xd4e4ea, lueur: 0xfff0cc, nuages: 0.4, sol: 0x6e8a4a }, r = hasard(3); const pre = new THREE.Mesh(terrain(() => 0, 60, 20), pbr(herbe, bruit, { echelle: 0.5, teinte: 0xd8f0a0 })); g.add(pre);
        const br = tronc(1.9, 0.03, 4, 14); br.rotateZ(-Math.PI / 2 + 0.1); br.translate(-0.62, 1.49, 0); const b = new THREE.Mesh(br, pbr(ecorce, bruit, { echelle: 5, relief: 1.2, teinte: 0xa89a88 })); b.castShadow = b.receiveShadow = true; g.add(b);
        const feu = feuillePommier(), mf = feuillage(feu, uT, { vent: 0.004, seuil: 0.5 }); g.add(new THREE.Mesh(touffe(Array.from({ length: 26 }, (_, i) => { const x = -0.6 + r() * 1.5; return { base: [x, 1.49 - (x + 0.62) * -0.1, 0] as V3, cap: r() * 6.28, montee: 0.2 + r() * 1.1, long: 0.075 + r() * 0.035, larg: 0.05, chute: 0.6 + r() * 0.7 }; }).filter((l) => Math.abs(l.base[0]) > 0.09), 5), mf));
        const ha = feuillage(rameau(4, 96, 44, 30), uT); g.add(semer(houppier(5, 0, 5, 3, 90), ha, 26, (i) => [(i - 13) * 1.15 + r(), -1.2 + r() * 1.4, -4.5 - r() * 7, r() * 6, 0.45 + r() * 0.4], false));
        merle = creature(m3, peau(ec, bruit, { plume: 7 })); merle.groupe.position.set(0, 1.553, 0.004); merle.groupe.rotation.y = -0.35; g.add(merle.groupe); L.jardin = { groupe: g, ciel: c, brume: 0xcfe0d6, densite: 0.012, ambiance: voute(g, c), clarte: 0.95, soleil: { couleur: 0xfff0d0, force: 5, vise: [0, 1.55, 0], portee: 0.7 } }; }
      lieux = new Lieux(scene, voyage, L, leger ? 1536 : 2048); const [n] = vise ?? [1]; lieux.aller(...VUES[n], true); etape = n;
    },
    etape: (n, direct) => { if (n !== etape || direct) tE = direct ? 4.9 : 0; etape = n; vise = [n, direct]; lieux?.aller(...VUES[n], direct); },
    image: (t, dt, s) => {
      uT.value = t; tE += dt; uAge.value = dt ? (tE - 0.6) % 13 : 4.9; uM.value.set(s.x, s.y); for (const v of voutes) v.u.uT.value = t; if (!lieux) return; lieux.image(dt); const ici = lieux.lieu;
      if (ici === 'foret') { animerTrex(trex, mT, t, { marche: 0, gueule: 0.2, regard: 0.25 * Math.sin(t * 0.3), lever: 0 }); const o = tri.os, b = Math.sin(t * 1.1); o.poitrine.scale.set(1, 1 + 0.008 * b, 1 + 0.014 * b); o.tete.rotation.set(0.05 * Math.sin(t * 0.7), 0.16 * Math.sin(t * 0.37), 0.06 * Math.sin(t * 0.5)); o.cou.rotation.y = 0.08 * Math.sin(t * 0.37 - 0.5); o.queue1.rotation.y = 0.12 * Math.sin(t * 0.8); o.queue2.rotation.y = 0.2 * Math.sin(t * 0.8 - 0.7); }
      // Petits animaux : gestes vifs, séparés par des pauses
      const vif = (k: number) => { const i = Math.floor(t / k), f = lisser(0, 0.12, (t / k) % 1), h = (n: number) => Math.sin(n * 127.1) * 43758.5 % 1; return h(i - 1) + (h(i) - h(i - 1)) * f; };
      if (ici === 'jardin') { merle.os.tete.rotation.set(vif(1.9) * 0.25, vif(1.3) * 0.55, vif(2.3) * 0.15); merle.os.queue.rotation.z = 0.05 * Math.sin(t * 1.3) - 0.12 * Math.max(0, Math.sin(t * 9)) * Math.max(0, Math.sin(t * 0.7) - 0.8) * 5; merle.os.corps.scale.setScalar(1 + 0.008 * Math.sin(t * 5)); }
      if (ici === 'aube') { bestiole.os.tete.rotation.set(0, vif(1.1) * 0.4, 0.12 + vif(1.7) * 0.2 + 0.02 * Math.sin(t * 24)); bestiole.os.corps.scale.set(1, 1 + 0.02 * Math.sin(t * 9), 1 + 0.02 * Math.sin(t * 9)); }
      if (ici === 'falaise') homme.groupe.visible = etape === 1; voyage.image(t, dt, s, ici === 'aube' || ici === 'jardin' ? 0.08 : 0.05);
    },
  };
};
/** Feuille de pommier, nervures claires. */
function feuillePommier() { const a = feuilleVierge(128, 192); const c = a.getContext('2d')!; c.fillStyle = '#5c8a34'; c.beginPath(); c.moveTo(64, 190); c.bezierCurveTo(4, 150, 10, 60, 64, 4); c.bezierCurveTo(118, 60, 124, 150, 64, 190); c.fill(); c.strokeStyle = '#a3c06c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(64, 190); c.lineTo(64, 10); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { c.moveTo(64, 170 - i * 22); c.quadraticCurveTo(64 + s * 24, 152 - i * 22, 64 + s * 46, 126 - i * 20); } c.globalCompositeOperation = 'source-atop'; c.stroke(); const t = new THREE.CanvasTexture(a); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export default fabrique;
