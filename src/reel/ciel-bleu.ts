/* Pourquoi le ciel est bleu : l'air vu de l'espace, le mélange des couleurs, les molécules, l'azur, le couchant, le nuage blanc, Mars. */
import * as THREE from 'three';
import type { Site } from './vivant';
import type { Fabrique } from './moteur';
import { onde, volee, type Ciel, type V3, type Vue } from './monde';
import { metiers } from './metiers';
import { boule, essaim, h1, planche, type Aide } from './vivant';
import { image } from './peinture';
import { terrain } from './monde';
import { ocean } from './mer';
import { globeTerre, nuitEtoilee } from './globe';
import { lueur, rocher } from './astres';
import { campagne } from './nuages';
import { ecran, nuees, rayonsVifs } from './volutes';
import { fumee } from './fumee';
import { pt } from './loupe';
import { couleurSpectre } from './arc-en-ciel';

const VUES: [string, Vue][] = [
  ['schema', { de: [0, 0, 24.4], vers: [0, 0, 0], champ: 15 }],
  ['orbite', { de: [0, 1.4, 5.2], vers: [0, 1.62, 0], champ: 32 }],
  ['blanc', { de: [0.6, 0.6, 9.4], vers: [0, 0, 0], champ: 36 }],
  ['air', { de: [0, 0.2, 8.0], vers: [0, 0, 0], champ: 38, net: 8, flou: 0.05 }],
  ['azur', { de: [-6, 2.0, 24], vers: [1, 12.5, -10], champ: 54, net: 30, flou: 0.02 }],
  ['couchant', { de: [-3, 3.2, 26], vers: [1.5, 6.6, -20], champ: 44 }],
  ['cumulus', { de: [0, 14, 56], vers: [0, 24.5, 0], champ: 42 }],
  ['mars', { de: [-5, 2.3, 18], vers: [1, 4.0, -10], champ: 42, net: 22, flou: 0.02 }],
];
export const AZUR: Ciel = { soleil: [-0.62, 0.62, 0.32], zenith: 0x0e4aa8, horizon: 0xa8cce8, lueur: 0xfff4e0, nuages: 0, sol: 0x5f7040 }, SOIR: Ciel = { soleil: [0.06, 0.055, -1], zenith: 0x1c3868, horizon: 0xe88440, lueur: 0xff9a4c, nuages: 0.42, force: 0.9, sol: 0x2a1c1c }, MARS: Ciel = { soleil: [0.10, 0.13, -1], zenith: 0x6a4830, horizon: 0xb07c54, lueur: 0x000000, nuages: 0, force: 0.8, sol: 0x4a2818 };

/** Le Soleil qui se couche sur la mer, îles au loin et vol d'oiseaux. */
export function couchantMer({ uT, M, tissu, bruit }: Aide) { const cou = new THREE.Group(); cou.add(ocean(bruit, uT, { profond: 0x0c1a2c, clair: 0x3a3a44, zenith: 0x24406c, horizon: 0xe08848, lueur: 0xffa860, soleil: SOIR.soleil, houle: 0.16, ride: 0.55, taille: 640, densite: 0.0026 }), volee(6, uT, [-4, 8, -20], 0x140f14, { taille: 1.7, etendue: [12, 3, 5] })); { const t = terrain((x, z) => -3 + 13 * Math.exp(-(((x - 62) / 34) ** 2)) * (0.75 + 0.5 * onde(x * 0.10, z * 0.1)) + 7 * Math.exp(-(((x + 78) / 30) ** 2)) * (0.8 + 0.4 * onde(x * 0.12, 3)), 520, 200); M(t, tissu({ couleur: 0x2a2026, rug: 1, relief: 0.05, echelle: 0.1 }), [0, 0, -190], cou); } return cou; }

const fabrique: Fabrique = (o) => planche(o, VUES, async (a) => {
  const { uT, M, tissu, niveau, bruit, rendu } = a, haut = niveau === 'haut', [m, terre, masques] = await Promise.all([metiers(a, ['savant'], ['withered_grass', 'pine_bark', 'damaged_plaster', 'clay_roof_tiles_02', 'rocky_terrain_02']), image(rendu, 'terre-2048', true), image(rendu, 'masques-2048')]);
  // Les ondes des couleurs : longues pour le rouge, courtes pour le violet
  const C7 = [0.06, 0.2, 0.34, 0.5, 0.66, 0.8, 0.94].map((t) => { const c = couleurSpectre(t); return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`; });

  // 1. La fine pellicule d'air, au bord de la Terre
  const orb = new THREE.Group(), S1: V3 = [-0.55, 0.72, -0.30], g1 = globeTerre(terre, masques, S1, 3.0, [0, -1.75, 0], -1.75, -0.62); orb.add(nuitEtoilee(bruit), g1.g, lueur(0xfff2dc, 2.2, 5, [-1.35, 3.05, -3]));

  // 0. Le schéma : l'air grossi vingt fois, le Soleil de midi et celui du soir
  const sg = new THREE.Group(), CT = pt(420, 560), S0: V3 = [-1, 0.10, 0.34], g0 = globeTerre(terre, masques, S0, 2.53, CT, -1.75, 0.35); { const v = (p: V3) => `vec3(${p.map((x) => x.toFixed(3)).join(', ')})`; sg.add(nuitEtoilee(bruit), g0.g); const so = new THREE.Mesh(boule(0.82, 40), new THREE.ShaderMaterial({ fog: false, uniforms: { uT, uB: { value: bruit } }, vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vN; uniform sampler2D uB; uniform float uT; void main(){ float m = max(vN.z, 0.0), g = texture2D(uB, vN.xy * 1.3 + uT * 0.002).b * 0.6 + texture2D(uB, vN.xy * 3.1 - uT * 0.003).r * 0.4; gl_FragColor = vec4(mix(vec3(2.6, 1.15, 0.25), vec3(4.6, 3.7, 2.2), pow(m, 0.6)) * (0.75 + 0.5 * g), 1.0); }' })); so.position.set(...pt(-10, 430, -0.5)); so.castShadow = false; sg.add(so, lueur(0xffc878, 1.2, 6.5, pt(-10, 430, -1.4)));
    const at = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 6.9), new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, uniforms: { uT, uB: { value: bruit } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D uB; uniform float uT; void main(){ float r = length(v), h = (r - 2.52) / 0.78; if (h > 1.0) discard; vec2 d = v / max(r, 0.001); float jour = smoothstep(-0.42, 0.30, -d.x + 0.12 * d.y), soir = exp(-pow((-d.x + 0.12 * d.y + 0.06) / 0.20, 2.0)), n = texture2D(uB, vec2(atan(d.y, d.x) * 0.35, h * 0.16 + uT * 0.0006)).r; vec3 bas = mix(vec3(0.42, 0.72, 1.0), vec3(1.0, 0.42, 0.12), soir), ha = mix(vec3(0.04, 0.16, 0.62), vec3(0.42, 0.14, 0.30), soir * 0.8); float k = clamp(h, 0.0, 1.0); vec3 c = mix(bas, ha, pow(k, 0.55)) * (0.9 + 0.25 * n); float al = h > 0.0 ? mix(0.95, 0.20, pow(k, 0.7)) * smoothstep(1.0, 0.90, h) : 0.30 * exp(h * 5.0); gl_FragColor = vec4(c * jour * 1.15, al * (0.25 + 0.75 * jour)); }' })); at.position.set(CT[0], CT[1], 0); at.renderOrder = 4; sg.add(at);
    const F = (n: number, A: V3, B: V3, c: V3, e: number, f = 1.9, w = 0.012, o2 = {}) => sg.add(rayonsVifs(uT, n, `A = ${v(A)} + vec3(0.0, (k - 0.5) * ${e.toFixed(3)}, 0.0); B = ${v(B)} + vec3(0.0, (k - 0.5) * ${(e * 0.8).toFixed(3)}, 0.0); C = ${v(c)};`, { vitesse: 0.16, long: 0.42, large: w, force: f, ...o2 })); F(34, pt(66, 552, 0.6), pt(146, 556, 0.6), [1, 0.93, 0.76], 0.20); F(34, pt(56, 330, 0.6), pt(212, 312, 0.6), [1, 0.93, 0.76], 0.20); F(48, pt(212, 312, 0.6), pt(404, 306, 0.6), [1.0, 0.36, 0.08], 0.18, 2.4);
    sg.add(rayonsVifs(uT, 60, `float an = k * 6.2832, u = floor(k2 * 9.0) / 9.0; A = mix(${v(pt(216, 312, 0.6))}, ${v(pt(330, 308, 0.6))}, u) + vec3(cos(an), sin(an), 0.0) * 0.05; B = A + vec3(cos(an), sin(an), 0.0) * 0.55; C = vec3(0.16, 0.42, 1.0);`, { vitesse: 0.30, long: 0.45, large: 0.007, force: 1.6 }), rayonsVifs(uT, 40, `float an = k * 6.2832; A = ${v(pt(118, 522, 0.6))} + vec3(cos(an), sin(an) * 1.0, 0.0) * 0.04 + vec3(0.0, 0.5 * (floor(k2 * 4.0) / 4.0) - 0.8 * step(0.5, k2), 0.0); B = A + vec3(cos(an), sin(an), 0.0) * 0.36; C = vec3(0.30, 0.60, 1.0);`, { vitesse: 0.30, long: 0.45, large: 0.007, force: 1.4 }));
    const hom = (p: V3, r: number) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.z = r; g.scale.setScalar(0.30); sg.add(g); m.perso('savant', g, [0, 0, 0], Math.PI, (t, q) => { q.brasD.rotation.z = -1.5 + 0.05 * Math.sin(t * 0.8 + r); q.avantD.rotation.z = -0.6; q.tete.rotation.z = -0.1; }); }; hom([CT[0] - 2.525, CT[1], 0.35], Math.PI / 2); hom([CT[0], CT[1] + 2.52, 0.35], 0);
    const cN = pt(214, 414, 0.5), nb0 = fumee(bruit, uT, { n: haut ? 90 : 60, vitesse: 0.0, chemin: `float u = k * 6.2832; c = ${v(cN)} + vec3(cos(u) * 0.32 * sqrt(k2), abs(sin(u)) * 0.24 * sqrt(k2) * (0.6 + 0.4 * sin(k * 40.0)) - 0.08, 0.12 * (k3 - 0.5)); r = 0.09 + 0.10 * k3;`, soleil: [-0.8, 0.35, 0.5], lumiere: 0xfffaf0, ombre: 0x7890b0, matiere: 0xffffff, doux: true, relief: 0.45, teinte: 'op = 0.55;' }); nb0.renderOrder = 6; nb0.frustumCulled = false; sg.add(nb0); }

  // 2. La lumière du Soleil, démêlée
  const bla = new THREE.Group(), g2 = globeTerre(terre, masques, [-1, 0.45, 0.45], 1.25, [1.75, -1.05, 0], -1.9, 0.2); bla.add(nuitEtoilee(bruit), g2.g, lueur(0xfff2dc, 3.2, 8, [-3.1, 1.85, -1.5])); C7.forEach((c, i) => { const d = (i - 3) * 0.17; bla.add(rayonsVifs(uT, 3, `float j = i / 3.0; k3 = j + ${(i * 0.037).toFixed(3)}; vec3 e = vec3(${(d * 0.55).toFixed(3)}, ${(d * 0.9).toFixed(3)}, 0.15); A = vec3(-2.9, 1.72, -1.2) + e * 0.25; B = vec3(0.86, -0.32, 0.75) + e; C = ${c};`, { vitesse: 0.10, long: 0.36, onde: 0.055, tours: 5 + i * 1.6, large: 0.017, force: 1.9 })); });

  // 3. L'air au microscope : le bleu ricoche partout, le rouge file
  const air = new THREE.Group(), N = tissu({ couleur: 0x4a72c4, rug: 0.28, humide: 0.9, relief: 0.001, nuance: 0.08, sss: 0.2 }), O = tissu({ couleur: 0xc4382c, rug: 0.28, humide: 0.9, relief: 0.001, nuance: 0.08, sss: 0.2 }), mo: THREE.Group[] = []; { const f = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uB: { value: bruit }, uT }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vD; uniform sampler2D uB; uniform float uT; void main(){ vec3 d = normalize(vD); float n = texture2D(uB, d.xy * 0.5 + uT * 0.0015).r; gl_FragColor = vec4(mix(vec3(0.012, 0.030, 0.075), vec3(0.055, 0.150, 0.330), smoothstep(-0.6, 0.6, d.y + (n - 0.5) * 0.8)), 1.0); }' })); f.renderOrder = -8; air.add(f); for (let i = 0; i < 26; i++) { const g = new THREE.Group(), ox = i % 5 === 3, q = ox ? O : N, r = 0.27; for (const s of [-1, 1]) M(boule(r, 18), q, [s * 0.19, 0, 0], g); const z = i < 1 ? 0 : -1.0 - 5.5 * h1(i, 3), k = 1 + -z * 0.13; g.position.set(i < 1 ? 0.15 : (h1(i, 1) - 0.5) * 6.2 * k, i < 1 ? 0.0 : (h1(i, 2) - 0.5) * 6.2 * k, z); if (i > 0 && Math.abs(g.position.y) < 0.6) g.position.y += 1.1; g.userData.i = i; air.add(g); mo.push(g); } air.add(rayonsVifs(uT, 5, `k3 = i / 5.0; A = vec3(-4.6, 0.55, 0.3); B = vec3(4.8, 0.55, 0.3); C = ${C7[0]};`, { vitesse: 0.16, long: 0.22, onde: 0.11, tours: 3, large: 0.026, force: 2.2 }), rayonsVifs(uT, 5, `k3 = i / 5.0 + 0.1; A = vec3(-4.6, -0.55, 0.3); B = vec3(4.8, -0.55, 0.3); C = ${C7[2]};`, { vitesse: 0.16, long: 0.20, onde: 0.10, tours: 3.6, large: 0.024, force: 1.5 }), rayonsVifs(uT, 6, `k3 = i / 6.0; A = vec3(-4.6, 0.0, 0.3); B = vec3(-0.12, 0.0, 0.3); C = ${C7[5]} * 0.6 + ${C7[4]} * 0.6;`, { vitesse: 0.30, long: 0.42, onde: 0.09, tours: 5.5, large: 0.024, force: 2.2 }), rayonsVifs(uT, 26, `float an = (i + 0.5) / 26.0 * 6.2832; k3 = k; vec3 d = vec3(cos(an), sin(an), 0.25 * (k2 - 0.5)); A = vec3(0.15, 0.0, 0.2) + d * 0.45; B = A + d * 3.4; C = ${C7[5]} * 0.6 + ${C7[4]} * 0.6;`, { vitesse: 0.26, long: 0.34, onde: 0.07, tours: 5.5, large: 0.018, force: 1.8 }), lueur(0x5a9cff, 0.9, 3.0, [0.15, 0, 0.3])); }

  // 4. L'azur, au-dessus des champs
  const azur = await campagne(m, uT, M, haut); azur.add(volee(6, uT, [6, 9, -10], 0x20242a, { taille: 1.3, etendue: [10, 3, 5] }));

  // 5. Le couchant sur la mer
  const cou = couchantMer(a);

  // 6. Le nuage blanc
  const cum = await campagne(m, uT, M, haut); cum.add(nuees(uT, { forme: 'float k = 9.0; k = min(k, length((p - vec3(-7.0, 20.0, 0.0)) / vec3(9.0, 7.0, 8.0))); k = min(k, length((p - vec3(3.0, 23.0, -1.0)) / vec3(11.0, 10.0, 9.5))); k = min(k, length((p - vec3(0.0, 30.0, -2.0)) / vec3(7.5, 7.0, 7.0))); k = min(k, length((p - vec3(12.0, 19.5, 1.0)) / vec3(8.0, 6.5, 7.5))); k = min(k, length((p - vec3(-15.0, 18.0, 1.0)) / vec3(6.0, 4.5, 6.0))); d = (1.28 - k) * smoothstep(13.6, 15.4, p.y); d = max(d, (1.28 - length((p - vec3(-58.0, 21.0, -80.0)) / vec3(16.0, 7.0, 10.0))) * smoothstep(14.0, 16.0, p.y)); d = max(d, (1.28 - length((p - vec3(52.0, 24.0, -95.0)) / vec3(20.0, 8.0, 10.0))) * smoothstep(14.0, 16.0, p.y));', bas: 13, haut: 40, portee: 190, soleil: AZUR.soleil, lumiere: 0xfff8ee, ciel: 0x94b0d4, sol: 0x66726a, brume: 0xa8cce8, voile: 0.0032, echelle: 0.055, mord: 0.74, densite: 0.6, pas: haut ? 72 : 50, force: 1.6, vent: [0.0015, 0.003, 0] }));

  // 7. Mars : ciel caramel, couchant bleu
  const mars = new THREE.Group(); { const H = (x: number, z: number) => 0.35 * onde(x * 0.28, z * 0.28) + 0.10 * onde(x * 1.1, z * 1.1) + 7 * Math.exp(-(((z + 105) / 26) ** 2)) * (0.45 + 0.9 * Math.abs(onde(x * 0.030 + 2, 1))) + 3.2 * Math.exp(-(((z + 58) / 12) ** 2)) * Math.max(0, onde(x * 0.06, 5)); const mt = m.mat('rocky_terrain_02', { echelle: 0.22, teinte: 0xd8845a, relief: 0.9, retouche: 'float gr = dot(col, vec3(0.34)); col = mix(vec3(0.20, 0.085, 0.045), vec3(0.62, 0.30, 0.165), clamp(gr * 1.7, 0.0, 1.0)) * (0.8 + 0.4 * b2.r);' }); M(terrain(H, 420, haut ? 200 : 130), mt, [0, 0, 0], mars); const ro = m.mat('rocky_terrain_02', { local: true, echelle: 0.7, retouche: 'float gr = dot(col, vec3(0.34)); col = mix(vec3(0.13, 0.055, 0.032), vec3(0.50, 0.23, 0.13), clamp(gr * 1.7, 0.0, 1.0));' }); [1.3, 4.1, 7.7].forEach((g, k) => mars.add(essaim(rocher(g, 14), ro, haut ? 90 : 50, (i, q) => { const z = 13 - 52 * h1(i, k + 1) ** 1.4, x = (h1(i, k + 4) - 0.5) * (18 + (13 - z) * 1.6), s = 0.06 + 0.75 * h1(i, k + 7) ** 4; q.position.set(x, H(x, z) + s * 0.25, z); q.rotation.set(h1(i, 9) * 3, i, h1(i, 3) * 3); q.scale.set(s * 1.2, s * 0.8, s); })));
    const d = new THREE.Vector3(...MARS.soleil).normalize(); mars.add(ecran('uniform vec3 uD; void main(){ vec3 r = normalize(vR); float s = acos(clamp(dot(r, uD), -1.0, 1.0)); float n = V3(r * vec3(0.8, 2.6, 0.8) + vec3(uT * 0.0008, 0.0, 0.0)).g; vec3 c = vec3(0.26, 0.46, 0.78) * exp(-s * 6.5) * (0.75 + 0.5 * n) + vec3(0.65, 0.85, 1.15) * exp(-s * 26.0) + vec3(4.0, 4.2, 4.6) * smoothstep(0.0125, 0.0105, s); float a = clamp(exp(-s * 5.0) * 0.85, 0.0, 1.0) * smoothstep(-0.01, 0.03, r.y); gl_FragColor = vec4(c * smoothstep(-0.01, 0.01, r.y), a); }', { uT, uS: { value: new THREE.Vector3() }, uD: { value: d } })); }

  const vide = { brume: 0, densite: 0.00001, clarte: 0.1 }, cle: [V3, number, number] = [AZUR.soleil, 0xfff0d8, 3.4];
  return {
    schema: { groupe: sg, ...vide, clarte: 0.35, cle: [[-0.75, 0.35, 0.7], 0xfff2dc, 3.0], vise: [0, 0, 0], portee: 4, image: (t) => { m.image(t); g0.T.rotation.y = -1.75 + t * 0.010; g0.uDerive.value = t * 0.0005; } },
    orbite: { groupe: orb, ...vide, image: (t) => { g1.T.rotation.y = -1.75 + t * 0.010; g1.uDerive.value = t * 0.0005; } },
    blanc: { groupe: bla, ...vide, image: (t) => { g2.T.rotation.y = -1.9 + t * 0.012; g2.uDerive.value = t * 0.0005; } },
    air: { groupe: air, brume: 0x0c2450, densite: 0.05, clarte: 0.6, cle: [[-0.5, 0.8, 0.6], 0xffffff, 2.8], vise: [0, 0, 0], portee: 5, image: (t) => { for (const g of mo) { const i = g.userData.i; g.rotation.set(0.5 * Math.sin(t * 0.3 + i), t * 0.2 + i, i * 1.7 + 0.4 * Math.sin(t * 0.23 + i)); } } },
    azur: { groupe: azur, ciel: AZUR, brume: 0xa8cce8, densite: 0.0042, clarte: 0.75, cle, vise: [0, 0, -8], portee: 34 },
    couchant: { groupe: cou, ciel: SOIR, brume: 0xc87848, densite: 0.0030, clarte: 0.6, cle: [SOIR.soleil, 0xff9a58, 2.0], vise: [0, 0, 0], portee: 40 },
    cumulus: { groupe: cum, ciel: AZUR, brume: 0xa8cce8, densite: 0.0038, clarte: 0.75, cle, vise: [0, 0, 10], portee: 60 },
    mars: { groupe: mars, ciel: MARS, brume: 0x9a6a48, densite: 0.0075, clarte: 0.95, cle: [MARS.soleil, 0xcfe0ff, 1.5], vise: [0, 0, 0], portee: 26 },
  } as Record<string, Site>;
}, { ampleur: 0.045 });
export default fabrique;
