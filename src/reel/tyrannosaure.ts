import * as THREE from 'three';
import { vers, type Fabrique } from './moteur';
import { ambiance, ciel, creature, ecailles, lisser, modele, peau, poussiere, soleil, Voyage, type Creature, type Modele, type Vue } from './monde';
import { foret, PERIODE, SOLEIL } from './cretace';
import { animerTrex, FOULEE, CADENCE } from './trex';

const VUES: Vue[] = [
  { de: [0.9, 2.9, 19.5], vers: [0.65, 3.0, 0], champ: 38 },
  { de: [-9.8, 1.3, 10.2], vers: [0.1, 2.9, 0], champ: 42, net: 12, flou: 0.35 },
  { de: [-4.6, 2.3, 18.5], vers: [0.4, 2.85, 0], champ: 41 },
  { de: [-7.7, 3.75, 3.0], vers: [-4.15, 3.98, 0.1], champ: 34, net: 3.9, flou: 0.9 },
  { de: [-4.5, 2.25, 3.1], vers: [-2.15, 2.6, 0.35], champ: 31, net: 3.7, flou: 0.9 },
  { de: [-5.4, 1.0, 13.2], vers: [0.1, 2.75, 0], champ: 45 },
  { de: [-9.2, 3.7, 1.75], vers: [-4.05, 4.0, 0.05], champ: 25, net: 4.7, flou: 0.8 },
  { de: [-7.7, 3.75, 3.0], vers: [-4.15, 3.98, 0.1], champ: 34, net: 3.9, flou: 0 },
];
/** Tranche d'os vue au microscope : cavité spongieuse, vaisseaux, et un cerne sombre par année. */
const coupeOs = (bruit: THREE.Texture) => { const u = { uB: { value: bruit }, uA: { value: 0 }, uT: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: /* glsl */ `varying vec2 vUv; uniform sampler2D uB; uniform float uA, uT;
    vec4 B(vec2 q){ return texture2D(uB, q); } vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    void main(){ vec2 p = (vUv - vec2(1.12, -0.16)) * vec2(1.0, 1.0667); float z = 1.0 + 0.03 * sin(uT * 0.2); p *= z; float a = atan(p.y, -p.x), r = length(p) * (1.0 + 0.035 * sin(a * 3.0 + 1.0)) + (B(p * 0.5).r - 0.5) * 0.045;
      // Tissu : lames ondulées et ostéones allongés suivant les cernes
      vec2 q = vec2(a * 9.0, r * 62.0); float lame = B(vec2(a * 0.7, r * 7.0)).b, fin = B(vec2(a * 2.2, r * 19.0)).r; vec3 c = mix(vec3(0.62, 0.33, 0.12), vec3(0.97, 0.76, 0.42), lame * 0.7 + fin * 0.45); c *= 0.72 + 0.5 * B(p * 5.0).a;
      vec2 i = floor(vec2(a * 34.0, r * 46.0)), f = fract(vec2(a * 34.0, r * 46.0)), o = h2(i); float d = length((f - 0.3 - o * 0.4) * vec2(0.75, 1.0)); float pre = step(0.42, o.x); c *= mix(1.0, smoothstep(0.05, 0.13, d), pre * 0.92); c = mix(c, vec3(1.0, 0.86, 0.58), pre * smoothstep(0.30, 0.2, d) * smoothstep(0.1, 0.18, d) * 0.4);
      // Cernes : espacés pendant la jeunesse, serrés au bord
      float cer = 0.0; for (int k = 0; k < 19; k++) { float K = float(k), R = 0.42 + 0.72 * (1.0 - pow(1.0 - K / 18.0, 1.75)); float e = abs(r - R - (B(vec2(a * 0.35, K * 0.13)).r - 0.5) * 0.006); cer = max(cer, smoothstep(0.0042, 0.0008, e)); } c = mix(c, vec3(0.13, 0.05, 0.02), cer * 0.88);
      // Cœur spongieux et bord extérieur
      float sp = smoothstep(0.40, 0.30, r); float tr = smoothstep(0.50, 0.66, B(p * 1.7).g); c = mix(c, mix(vec3(0.09, 0.05, 0.05), vec3(0.85, 0.62, 0.36), tr), sp); float ext = smoothstep(1.155, 1.165, r); c = mix(c, vec3(0.045, 0.04, 0.045) + 0.05 * B(p * 2.0).a, ext);
      c *= 1.0 - 0.5 * dot(vUv - 0.5, vUv - 0.5); c *= 0.92 + 0.16 * sin(a * 4.0 + uT * 0.25); gl_FragColor = vec4(c * c * 1.15, uA); }` }));
  m.frustumCulled = false; m.renderOrder = 50; return Object.assign(m, { u }); };
const fabrique: Fabrique = ({ rendu, bruit, niveau }) => {
  const scene = new THREE.Scene(), voyage = new Voyage(), uT = { value: 0 }, uChair = { value: 0 };
  const C = { soleil: SOLEIL, zenith: 0x3f6f9e, horizon: 0xcfc5a8, lueur: 0xffd9a0, nuages: 0.55, sol: 0x8a8566 };
  const voute = ciel(bruit, C); scene.add(voute); scene.fog = new THREE.FogExp2(0xc3c0a4, 0.0088); scene.environment = ambiance(rendu, voute); scene.environmentIntensity = 0.72;
  const jour = soleil(C, 0xffdca4, 6.4, 8.5, niveau === 'haut' ? 2048 : 1536); jour.viser([0.3, 1.5, 0]); scene.add(jour, jour.target);
  const spores = poussiere(260, [26, 7, 16], [0, 3.5, 2], 0.011, 0xffe9b8, 0.012, uT, 0.5); scene.add(spores);
  const coupe = coupeOs(bruit); scene.add(coupe);
  let bois: THREE.Group, bete: Creature, squelette: Creature, homme: Creature, m: Modele, avance = 0, montre = 1;
  const but = { marche: 0, gueule: 0.15, regard: 0, lever: 0, os: 0, coupe: 0 }, a = { ...but };
  return {
    scene, camera: voyage.camera, post: true, ombres: true, net: () => ({ net: voyage.net, flou: voyage.flou }),
    charger: async () => {
      const ec = ecailles(rendu); const [f, corps, os, humain] = await Promise.all([foret({ rendu, bruit, uT, leger: niveau !== 'haut' }), modele('trex'), modele('trex-os'), modele('humain')]);
      m = corps; bois = f.groupe; scene.add(bois); bete = creature(corps, peau(ec, bruit, { echelle: 1.15, relief: 1.25, fondu: uChair })); scene.add(bete.groupe);
      squelette = creature(os, peau(ec, bruit, { echelle: 0.6, relief: 0.25, rugosite: 0.62 }), bete); homme = creature(humain, peau(ec, bruit, { echelle: 3, relief: 0.1 })); homme.groupe.position.set(4.3, 0, 2.0); homme.groupe.rotation.y = 2.5; scene.add(homme.groupe);
    },
    etape: (n, direct) => {
      montre = n; Object.assign(but, { marche: n === 5 ? 1 : 0, gueule: n === 3 ? 1 : n === 1 ? 0.45 : n === 6 ? 0.06 : 0.12, regard: n === 1 ? 0.35 : n === 3 ? 0.3 : n === 6 ? 0 : 0, lever: n === 6 ? 0.05 : n === 3 ? 0.15 : 0, os: n === 2 ? 1 : 0, coupe: n === 7 ? 1 : 0 });
      voyage.aller(VUES[n] ?? VUES[1], direct); if (direct) { Object.assign(a, but); avance = 0; }
    },
    image: (t, dt, s) => {
      uT.value = t; voute.u.uT.value = t; for (const k of Object.keys(a) as (keyof typeof a)[]) a[k] = dt ? vers(a[k], but[k], dt, k === 'gueule' ? 0.45 : 0.8) : but[k];
      avance += dt * a.marche * (FOULEE / CADENCE); bois.position.x = ((avance + PERIODE / 2) % PERIODE) - PERIODE / 2;
      const cri = montre === 3 && dt ? 0.86 + 0.14 * Math.sin(t * 2.2) : 1; animerTrex(bete, m, t, { ...a, gueule: a.gueule * cri });
      uChair.value = lisser(0, 0.9, a.os); bete.corps.visible = uChair.value < 0.99; bete.corps.castShadow = a.os < 0.6; squelette.corps.visible = a.os > 0.02; homme.groupe.visible = montre < 3 || montre === 5; homme.os.tete.rotation.y = 0.15 * Math.sin(t * 0.5); coupe.u.uA.value = a.coupe; coupe.u.uT.value = t; coupe.visible = a.coupe > 0.004;
      voyage.image(t, dt, s);
    },
  };
};
export default fabrique;
