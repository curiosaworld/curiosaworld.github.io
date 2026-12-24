import * as THREE from 'three';
import { type Fabrique } from './moteur';
import { vers } from './moteur';
import { ambiance, ciel, creature, ecailles, lisser, modele, peau, poussiere, Lieux, Voyage, type Creature, type Lieu, type V3, type Vue } from './monde';
import { banc, bulles, eau, nager, ocean, onduler, palmer, rayons } from './mer';

const VUES: [string, Vue][] = [
  ['large', { de: [0.3, 0.2, 56], vers: [0.3, 0.2, 0], champ: 33 }],
  ['large', { de: [-29, -4.6, 33], vers: [-1.6, -0.6, 0], champ: 35, net: 40, flou: 0.15 }],
  ['large', { de: [-11.5, 0.2, 13.5], vers: [-4.6, -0.4, 0], champ: 32, net: 13, flou: 0.2 }],
  ['large', { de: [-18.6, -0.9, 4.4], vers: [-10.6, 0.3, 0.3], champ: 44, net: 2.4, flou: 0.28 }],
  ['large', { de: [-25, -3.4, 15], vers: [-7.4, -0.7, 0], champ: 37, net: 19, flou: 0.25 }],
  ['large', { de: [24, 15, 41], vers: [-3, -1, 0], champ: 41 }],
  ['large', { de: [-15.5, -3.6, 25], vers: [-1.8, -1.5, 2], champ: 36, net: 24, flou: 0.2 }],
  ['surface', { de: [-21, 2.9, 21], vers: [-4.4, 3.9, 0], champ: 40, net: 28, flou: 0.12 }],
];
const PLONGEUR: Record<number, [V3, number]> = { 0: [[7.6, -4.6, 6], 0.15], 1: [[-9.5, -5.2, 12], 0.2], 2: [[-6.9, -2.5, 3.6], 3.0] };

const fabrique: Fabrique = ({ rendu, bruit, niveau }) => {
  const scene = new THREE.Scene(), voyage = new Voyage(1.1), uT = { value: 0 }, fondu = { value: 0 }, L: Record<string, Lieu> = {}; let lieux: Lieux | undefined, vise: [number, boolean] | null = null, etape = 1;
  let b: Creature, petit: Creature, dos: Creature, homme: Creature, air: THREE.Points, coeur: THREE.Mesh, essaim: THREE.InstancedMesh, nuee: ReturnType<typeof poussiere>, ondes: THREE.Mesh[] = [], souffle: THREE.InstancedMesh, voutes: { u: { uT: THREE.IUniform } }[] = [];
  const e = { gueule: 0, gorge: 0, lance: 0, petit: 0, chant: 0, coeur: 0, krill: 0 }, but = { ...e }; let prise = 0;
  const viser = (n: number, direct: boolean) => { Object.assign(but, { petit: +(n === 6 || n === 0), chant: +(n === 5), coeur: n === 2 ? 0.8 : 0, krill: +(n === 3 || n === 4) }); if (direct) Object.assign(e, but); prise = 0; };
  return {
    scene, camera: voyage.camera, post: true, ombres: true, net: () => ({ net: voyage.net, flou: voyage.flou }),
    charger: async () => {
      const ec = ecailles(rendu), [mb, mc, mk, mp] = await Promise.all(['baleine', 'coeur-baleine', 'krill', 'plongeur'].map(modele));
      { const g = new THREE.Group(), v = eau(bruit, { haut: 0x6fd0e8, milieu: 0x1673a0, bas: 0x032642, soleil: 0.8, dir: [-0.25, 1, -0.35] }); g.add(v); voutes.push(v); const am = ambiance(rendu, v);
        const deux = <T extends THREE.Material>(m: T) => { m.side = THREE.DoubleSide; return m; }; b = creature(mb, deux(peau(ec, bruit, { eau: uT, marbre: 0.16, fondu }))); petit = creature(mb, deux(peau(ec, bruit, { eau: uT, marbre: 0.16 }))); petit.groupe.scale.setScalar(0.255); g.add(b.groupe, petit.groupe);
        coeur = new THREE.Mesh(mc.geo, peau(ec, bruit)); coeur.position.set(-4.3, -0.55, 0.5); g.add(coeur);
        homme = creature(mp, peau(ec, bruit, { relief: 0.1 })); g.add(homme.groupe); air = bulles(uT, 46, 5, 0.05); g.add(air);
        const mK = onduler(peau(ec, bruit, { marbre: 1.4 }), uT, { force: 0.06, vitesse: 14, axe: 'y' }); essaim = banc(mk.geo, mK, niveau === 'haut' ? 420 : 300, (i, r) => { const pres = i < 60, d = pres ? 0.6 + r() * 1.2 : 1.5 + r() * 6; const a = r() * 6.28, w = Math.sqrt(r()) * d * 0.62; const dir = new THREE.Vector3(8, 1.2, -4.1).normalize(), u = new THREE.Vector3(0.46, 0, 0.89), y = new THREE.Vector3(0, 1, 0), q = new THREE.Vector3(-18.6, -0.9, 4.4).addScaledVector(dir, d).addScaledVector(u, Math.cos(a) * w).addScaledVector(y, Math.sin(a) * w); if (pres && Math.hypot(Math.cos(a) * w, Math.sin(a) * w - 0.1) < d * 0.13) return null; return [[q.x, q.y, q.z], r() * 6.28, (r() - 0.5) * 0.9, 0.055 + r() * 0.025]; }); g.add(essaim);
        nuee = poussiere(1500, [15, 6.5, 8], [-17, -0.9, 1], 0.09, 0xf08a68, 0.004, uT, 0.85); g.add(nuee, poussiere(260, [50, 24, 30], [0, 0, 12], 0.035, 0xcdeef5, 0.002, uT, 0.35));
        g.add(rayons(bruit, uT, { taille: [110, 46], centre: [-4, 9, 2], couleur: 0x7fdcee, force: 0.42, nappes: 3, ecart: 15, grain: 0.8 }));
        for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec3 vN, vV; void main(){ vec4 w = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }', fragmentShader: 'uniform float uK; varying vec3 vN, vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.35, 0.85, 1.0) * (pow(f, 9.0) * 0.9 + pow(f, 3.0) * 0.06) * uK, 1.0); }' })); m.position.set(-8, 0, 0); m.renderOrder = 25; ondes.push(m); g.add(m); }
        L.large = { groupe: g, brume: 0x115f88, densite: 0.0135, ambiance: am, clarte: 1.15, ciel: { soleil: [-0.25, 1, 0.3], zenith: 0, horizon: 0, lueur: 0 }, soleil: { couleur: 0xc4f2ff, force: 4.4, vise: [-2, 0, 0], portee: 17 } }; }
      { const c = { soleil: [0.42, 0.15, -0.9] as V3, zenith: 0x47708f, horizon: 0xf0c69a, lueur: 0xffb066, nuages: 0.55, sol: 0x2f4c5c }, g = new THREE.Group(), v = ciel(bruit, c); g.add(v); voutes.push(v);
        g.add(ocean(bruit, uT, { profond: 0x05202e, clair: 0x1b6272, zenith: c.zenith, horizon: c.horizon, lueur: c.lueur, soleil: c.soleil, brume: 0xe3bd98, densite: 0.0045, houle: 0.55 }));
        dos = creature(mb, peau(ec, bruit, { marbre: 0.16 })); dos.groupe.position.set(1, -0.55, 0); dos.groupe.rotation.set(0, -0.12, -0.05); g.add(dos.groupe);
        // Le souffle : une gerbe de fines gouttes, haute d'une dizaine de mètres
        const boule = new THREE.PlaneGeometry(2, 2), ms = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uB: { value: bruit } }, vertexShader: 'uniform float uT; varying vec2 vU; varying float vA, vI; void main(){ float i = float(gl_InstanceID), h = fract(sin(i * 12.9898) * 43758.5453), h2 = fract(sin(i * 78.233) * 12543.123); float c = mod(uT + 4.0, 8.0), a = clamp((c - h * 0.9) / 3.6, 0.0, 1.0); vA = a * step(0.001, c - h * 0.9); vI = h; vU = uv * 2.0 - 1.0; float e = 1.0 - pow(1.0 - a, 3.0); vec3 p = vec3((h2 - 0.5) * (0.25 + 3.4 * h * h) * e + a * a * 2.6 * h, 0.1 + e * (0.6 + h * 9.4) - a * a * 2.0 * h, (h2 - 0.5) * h * e); float r = 0.16 + e * (0.22 + h * 1.15) * (0.6 + 0.7 * h2); vec4 v = modelViewMatrix * vec4(p, 1.0); v.xy += position.xy * r; gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform sampler2D uB; varying vec2 vU; varying float vA, vI; void main(){ float d = length(vU), n = texture2D(uB, vU * 0.22 + vI * 3.0).g, g = texture2D(uB, vU * 1.3 + vI).a; float k = smoothstep(1.0, 0.1, d + (n - 0.5) * 0.7) * (0.55 + 0.7 * g) * sin(min(vA * 3.2, 1.0) * 1.5708) * pow(1.0 - vA, 1.2); gl_FragColor = vec4(mix(vec3(0.95, 0.86, 0.78), vec3(1.5, 1.12, 0.8), n), k * 0.5); }' });
        souffle = new THREE.InstancedMesh(boule, ms, 150); for (let i = 0; i < 150; i++) souffle.setMatrixAt(i, new THREE.Matrix4()); souffle.frustumCulled = false; souffle.position.set(-5.9, 0.6, 0); g.add(souffle);
        L.surface = { groupe: g, ciel: c, brume: 0xe3bd98, densite: 0.004, ambiance: ambiance(rendu, v), clarte: 0.8, soleil: { couleur: 0xffc48a, force: 4, vise: [0, 0, 0], portee: 17 } }; }
      lieux = new Lieux(scene, voyage, L, niveau === 'haut' ? 2048 : 1536); const [n, d] = vise ?? [1, true]; etape = n; viser(n, true); void d; lieux.aller(...VUES[n], true);
    },
    etape: (n, direct) => { etape = n; vise = [n, direct]; viser(n, direct); lieux?.aller(...VUES[n], direct); },
    image: (t, dt, s) => {
      uT.value = t; for (const v of voutes) v.u.uT.value = t; if (!lieux) return; lieux.image(dt); prise += dt; for (const k of ['petit', 'chant', 'coeur', 'krill'] as const) e[k] = dt ? vers(e[k], but[k], dt, 0.6) : but[k];
      if (lieux.lieu === 'large') {
        // La grande bouchée : ouvrir, gonfler, refermer, vider — un cycle de 9 s
        const c = dt ? (prise + 1.0) % 9 : 3.1, ouvre = etape === 4 ? lisser(0.4, 2.0, c) * (1 - lisser(3.9, 5.2, c)) : etape === 3 ? 0.3 : 0, gonfle = etape === 4 ? lisser(1.4, 3.4, c) * (1 - lisser(5.4, 8.6, c)) : 0; e.gueule = dt ? vers(e.gueule, ouvre, dt, 0.16) : ouvre; e.gorge = dt ? vers(e.gorge, gonfle, dt, 0.2) : gonfle;
        nager(b, t, 1 - 0.5 * e.gorge); b.os.machoire.rotation.z = e.gueule * 0.82; b.os.gorge.scale.set(1 + 0.05 * e.gorge, 1 + 1.05 * e.gorge, 1 + 0.5 * e.gorge); b.os.gorge.rotation.z = e.gueule * 0.10; b.groupe.rotation.set(0.04 * Math.sin(t * 0.3), 0, etape === 4 ? -0.10 : 0); b.groupe.position.y = 0.25 * Math.sin(t * 0.23);
        fondu.value = e.coeur * 0.92; coeur.visible = e.coeur > 0.02; const bat = Math.max(0, Math.sin(t * 1.5)) ** 6 * 0.07; coeur.scale.set(1 + bat, 1 - bat * 0.5, 1 + bat); coeur.position.y = -0.55 + b.groupe.position.y; coeur.rotation.y = 0.5;
        petit.groupe.visible = e.petit > 0.02; nager(petit, t + 0.7, 1.4, 1.5); petit.groupe.position.set(etape === 0 ? -5.5 : -1.5 + 5 * (1 - e.petit), (etape === 0 ? -5.6 : -3.3) + 0.3 * Math.sin(t * 0.5), etape === 0 ? 6 : 6.4); petit.groupe.rotation.z = 0.05 * Math.sin(t * 0.7);
        const q = PLONGEUR[etape]; homme.groupe.visible = air.visible = !!q; if (q) { palmer(homme, t); const [p, cap] = q; homme.groupe.rotation.set(0, cap, 1.35, 'YZX'); homme.groupe.position.set(p[0], p[1] + 0.12 * Math.sin(t * 0.9), p[2]); air.position.set(p[0] - Math.cos(cap) * 1.65, p[1] + 0.3, p[2] + Math.sin(cap) * 1.65); }
        essaim.visible = etape === 3 || (etape === 4 && e.krill < 0.9); essaim.rotation.y = 0; nuee.visible = etape === 3 || etape === 4 || etape === 0; nuee.u.uO.value = 0.85 * (etape === 0 ? 0.5 : e.krill);
        ondes.forEach((m, i) => { const a = (t * 0.16 + i / 4) % 1; m.visible = e.chant > 0.02; m.scale.setScalar(2 + a * 34); (m.material as THREE.ShaderMaterial).uniforms.uK.value = e.chant * Math.sin(Math.min(1, a * 6) * 1.57) * (1 - a) ** 1.3; });
      } else { nager(dos, t, 0.7, 0.45); dos.groupe.position.y = -0.55 + 0.2 * Math.sin(t * 0.8); }
      voyage.image(t, dt, s, 0.07);
    },
  };
};
export default fabrique;
