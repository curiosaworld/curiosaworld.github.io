import * as THREE from 'three';
import Sculpteur from '../coeur.worker?worker';
import type { Fabrique } from '../moteur';
import { modele, soleil, Voyage, type V3 } from '../monde';
import { studio } from '../matiere';
import type { Surface } from '../sculpture';
import { essaim, globule, grains, milieu, tisseur, tuyau, type Tissu } from '../vivant';

/** Un corps de verre où tout travaille : le cœur bat, le sang circule, le cerveau scintille. Le soir, les organes s'allument. */
const HEURES = [{ f: { haut: 0x5a2a24, bas: 0x1c0b0b, halo: 0xff9a6a, force: 0.8 }, brume: 0x4a2520, coul: 0xfff0e0, force: 3.4, amb: 0.75, lueur: 0.12 }, { f: { haut: 0x10254a, bas: 0x04060e, halo: 0x3f78c0, force: 0.8 }, brume: 0x081020, coul: 0xb4ccff, force: 1.7, amb: 0.35, lueur: 0.62 }];
const fabrique: Fabrique = ({ rendu, bruit, niveau, nuit }) => {
  const scene = new THREE.Scene(), voyage = new Voyage(), uT = { value: 0 }, uB = { value: 0 }, uL = { value: 0 }, tissu = tisseur(bruit, uT), brume = new THREE.FogExp2(0, 0.012), S: V3 = [-0.6, 0.7, 0.8]; scene.fog = brume; scene.environment = studio(rendu);
  const voutes = HEURES.map((h) => { const v = milieu(bruit, uT, { ...h.f, dir: [0.35, 0.25, -0.9], bulles: 12 }); scene.add(v); return v; }), astre = soleil({ soleil: S, zenith: 0, horizon: 0, lueur: 0 }, 0xffffff, 1, 5, niveau === 'haut' ? 1536 : 1024); astre.viser([2, 0.6, 0]); scene.add(astre, astre.target);
  const lampe = new THREE.PointLight(0x7ab8ff, 40, 16, 1.6); lampe.position.set(5, 2, -3); scene.add(lampe);
  let heure = -1, portrait = false; const corps = new THREE.Group(); corps.position.x = 2.0; scene.add(corps);
  const poser = (h: number) => { heure = h; const q = HEURES[h]; voutes.forEach((v, i) => (v.visible = i === h)); scene.environmentIntensity = q.amb; brume.color.set(q.brume); astre.color.set(q.coul); astre.intensity = q.force; uL.value = q.lueur; };
  const cadre = (d: boolean) => { corps.position.x = portrait ? 0 : 2.0; voyage.aller(portrait ? { de: [-1.4, 2.6, 12.5], vers: [0, 3.0, 0], champ: 42, net: 12.4, flou: 0.12 } : { de: [-0.6, 0.9, 8.6], vers: [0, 0.75, 0], champ: 36, net: 8.6, flou: 0.2 }, d); };
  poser(nuit() ? 1 : 0); cadre(true); let coeur: THREE.Group | undefined; const rouges: THREE.InstancedMesh[] = [];
  return {
    scene, camera: voyage.camera, post: true, ombres: true,
    charger: async () => {
      const sculpte = new Promise<{ s: Surface; vx: { p: V3[]; r: number; f: number; v: number }[] }>((ok, ko) => { const w = new Sculpteur(); w.onerror = (e) => ko(new Error(e.message)); w.onmessage = (e) => { w.terminate(); ok(e.data); }; w.postMessage({ pas: 4.2, ouvert: false }); });
      const [mc, mo, mp, mb, cs] = await Promise.all([modele('corps'), modele('organes'), modele('poumons'), modele('cerveau'), sculpte]), mou: Tissu = { teintes: true, echelle: 1.2, relief: 0.03, nuance: 0.4, humide: 0.8, rug: 0.4, sss: 0.3, liseré: 0xff7a50, u: { uL } }, lu = 'em += (col * 0.8 + vec3(0.30, 0.10, 0.03) * pow(fr, 1.5)) * uL;';
      const pose = (g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], k = 1) => { const q = new THREE.Mesh(g, m); q.position.set(...p); q.scale.setScalar(k); q.castShadow = q.receiveShadow = !m.transparent; corps.add(q); return q; };
      pose(mc.geo, tissu({ couleur: 0x7fc0e0, echelle: 0.5, relief: 0.02, nuance: 0.2, humide: 0.5, rug: 0.3, verre: [0.04, 0.70], liseré: 0x7fd0ff, force: 0.7, retouche: 'float y = fract(uT * 0.045) * 9.0 - 4.5; em += uLi * 0.12 * exp(-pow((p.y - y) / 0.12, 2.0)); col *= 0.6;' })).renderOrder = 6;
      pose(mo.geo, tissu({ ...mou, force: 0.12, retouche: 'float ve = abs(b2.r - 0.5); col = mix(col, col * vec3(0.66, 0.30, 0.30), 0.5 * smoothstep(0.035, 0.0, ve)); ' + lu }));
      pose(mb.geo, tissu({ ...mou, force: 0.15, retouche: 'col *= 1.05; ' + lu + ' em += vec3(0.35, 0.62, 1.0) * uL * 1.5 * pow(max(sin(p.x * 3.0 + p.y * 2.0 + b.g * 9.0 - uT * 2.2), 0.0), 14.0);' }), [-0.02, 2.42, 0.05], 0.205).rotation.y = Math.PI / 2;
      pose(mp.geo, tissu({ ...mou, echelle: 0.6, verre: [0.62, 0.98], force: 0.2, sommet: 'transformed += normal * 0.10 * sin(uT * 1.2);', retouche: 'col *= 0.5 + 0.6 * smoothstep(0.25, 0.75, b2.g); ' + lu }), [0, 1.0, 0.0], 0.33).renderOrder = 3;
      // Le cœur, sculpté à part, et ses gros vaisseaux
      coeur = new THREE.Group(); coeur.position.set(0.10, 0.98, 0.34); coeur.scale.setScalar(0.24); corps.add(coeur); const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', cs.s.position], ['normal', cs.s.normal], ['color', cs.s.color]] as const) g.setAttribute(n, new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(cs.s.index, 1)); g.scale(0.01, 0.01, 0.01);
      coeur.add(new THREE.Mesh(g, tissu({ ...mou, force: 0.25, u: { uL, uB }, retouche: 'col = pow(max(col, 0.0), vec3(0.7, 0.86, 0.86)) * 1.5; em += vec3(0.95, 0.16, 0.06) * (0.10 + uL * 0.7) * (0.35 + 0.9 * uB);' })));
      for (const { p, r, f, v } of cs.vx) coeur.add(new THREE.Mesh(tuyau(p.map((x) => x.map((w) => w * 0.01) as V3), (t) => (r + (f - r) * t) * 0.01, p.length * 2, 8), tissu({ couleur: v ? 0x3b4a92 : 0xb8281a, humide: 0.8, liseré: v ? 0x5a70e0 : 0xff5a3a, force: 0.35 })));
      // Les grandes artères et les veines : une onde rouge part du cœur à chaque battement
      const R: V3[][] = [[[0.1, 1.15, 0.05], [0.12, 1.6, 0], [0.16, 2.05, 0.05], [0.24, 2.5, 0.05]], [[0.1, 1.15, 0.05], [-0.12, 1.55, 0], [-0.16, 2.05, 0.05], [-0.24, 2.5, 0.05]], [[0.1, 1.2, 0], [0.9, 1.25, 0], [1.45, 0.9, 0], [1.68, -0.2, 0.05], [1.9, -1.6, 0.1], [1.96, -2.3, 0.12]], [[0.1, 1.2, 0], [-0.9, 1.25, 0], [-1.45, 0.9, 0], [-1.68, -0.2, 0.05], [-1.9, -1.6, 0.1], [-1.96, -2.3, 0.12]], [[0.1, 0.9, -0.2], [0.05, 0, -0.3], [0.02, -1.4, -0.3], [0.45, -2.3, -0.1], [0.62, -3.2, 0]], [[0.02, -1.4, -0.3], [-0.45, -2.3, -0.1], [-0.62, -3.2, 0]]];
      for (const s of [0, 1]) R.forEach((P, i) => { const q = new THREE.Mesh(tuyau(P.map(([x, y, z]): V3 => [x + s * 0.06, y - s * 0.04, z]), (t) => (i > 3 ? 0.034 : 0.026) * (1 - 0.6 * t), 90, 7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uC: { value: new THREE.Color(s ? 0x2f5cff : 0xff3a1c) }, uD: { value: i === 5 ? 0.4 : 0 }, uS: { value: s ? -1 : 1 } }, vertexShader: 'varying float vT; void main(){ vT = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT, uD, uS; uniform vec3 uC; varying float vT; void main(){ float d = fract(uT / 1.05 - uS * (vT + uD) * 0.8); gl_FragColor = vec4(uC * (0.34 + 1.5 * exp(-d * 5.0)) * (1.0 - 0.6 * vT), 1.0); }' })); q.renderOrder = 4; corps.add(q); });
      // Au premier plan, des globules passent, flous
      const gl = globule(26); for (const [n, z, e] of [[26, 3.4, 0.16], [44, -2.5, 0.13]]) { const m = essaim(gl, tissu({ couleur: 0xb81a10, echelle: 0.35, relief: 0.05, humide: 0.7, sss: 0.4, liseré: 0xff3a1c, force: 0.3 }), n, (_i, o, r) => { const x = (r() - 0.5) * 22; if (z > 0 && Math.abs(x) < 3.4) return false; o.position.set(x, (r() - 0.5) * 8 + 0.6, z + (r() - 0.5) * 3); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(e * (0.7 + r() * 0.6)); }, false); scene.add(m); rouges.push(m); }
      scene.add(grains(uT, 220, 0xffc89a, 0.025, (_i, r) => [(r() - 0.5) * 16, (r() - 0.5) * 9, 3 - r() * 9], 'q += 0.4 * vec3(sin(uT * 0.2 + k * 50.0), cos(uT * 0.16 + k * 80.0), 0.0); vK = 0.7;', 0.6));
    },
    etape: () => {},
    cadrer: (l, h) => { const p = l / h < 1; voyage.camera.aspect = l / h; if (p !== portrait) { portrait = p; cadre(true); } },
    image: (t, dt, s) => { uT.value = t; const h = nuit() ? 1 : 0; if (h !== heure) poser(h); const p = (t / 1.05) % 1, b = p < 0.3 ? Math.sin((p / 0.3) * Math.PI) : p < 0.5 ? 0.35 * Math.sin(((p - 0.3) / 0.2) * Math.PI) : 0; uB.value = b; coeur?.scale.setScalar(0.24 * (1 - 0.05 * b)); corps.rotation.y = -0.12 + 0.16 * Math.sin(t * 0.13); rouges.forEach((m, i) => { m.position.x = corps.position.x + 1.2 * Math.sin(t * 0.05 + i); m.position.y = 0.5 * Math.sin(t * 0.09 + i * 2); }); voyage.image(t, dt, s, 0.05); },
  };
};
export default fabrique;
