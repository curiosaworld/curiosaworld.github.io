import * as THREE from 'three';
import type { Fabrique } from '../moteur';
import { soleil, Voyage, type V3 } from '../monde';
import { studio } from '../matiere';
import { bosse, boule, essaim, grains, milieu, tisseur, tuyau, type Aide, type Tissu } from '../vivant';
import { bacterie, colonies, flagelle, ONDE_FLAGELLE } from '../organes';
import { virion } from '../molecules';

/** Une goutte d'eau habitée : cellule translucide, bactérie flagellée, virus. Le soir, tout devient lumineux. */
const HEURES = [{ f: { haut: 0x1f747e, bas: 0x062630, halo: 0xb8f8d8, force: 0.7 }, brume: 0x12535c, coul: 0xfff6e4, force: 3.3, amb: 0.85, lueur: 0 }, { f: { haut: 0x14245a, bas: 0x04050f, halo: 0x5a78e0, force: 0.8 }, brume: 0x0a1230, coul: 0xb8c8ff, force: 1.5, amb: 0.32, lueur: 0.55 }];
const fabrique: Fabrique = (o) => {
  const { rendu, bruit, niveau, nuit } = o, scene = new THREE.Scene(), voyage = new Voyage(), uT = { value: 0 }, uL = { value: 0 }, tissu = tisseur(bruit, uT), brume = new THREE.FogExp2(0, 0.045); scene.fog = brume; scene.environment = studio(rendu);
  const M: Aide['M'] = (g, m, p = [0, 0, 0], parent) => { const q = new THREE.Mesh(g, m); q.position.set(...p); q.castShadow = q.receiveShadow = !(m as THREE.Material).transparent; parent?.add(q); return q; }, a = { ...o, scene, uT, tissu, M, fond: (q: Parameters<typeof milieu>[2]) => milieu(bruit, uT, q) } as unknown as Aide;
  const voutes = HEURES.map((h) => { const v = milieu(bruit, uT, { ...h.f, dir: [0.35, 0.55, -0.8], bulles: 24 }); scene.add(v); return v; }), astre = soleil({ soleil: [-0.4, 0.85, 0.6], zenith: 0, horizon: 0, lueur: 0 }, 0xffffff, 1, 6, niveau === 'haut' ? 1536 : 1024); astre.viser([2, 0, 0]); scene.add(astre, astre.target);
  const lampe = new THREE.PointLight(0x9fe8ff, 40, 18, 1.6); lampe.position.set(6, 3, -4); scene.add(lampe);
  let heure = -1, portrait = false; const monde = new THREE.Group(), nageurs: THREE.Group[] = [], virus: THREE.Group[] = []; scene.add(monde);
  const poser = (h: number) => { heure = h; const q = HEURES[h]; voutes.forEach((v, i) => (v.visible = i === h)); scene.environmentIntensity = q.amb; brume.color.set(q.brume); astre.color.set(q.coul); astre.intensity = q.force; uL.value = q.lueur; };
  const cadre = (d: boolean) => { monde.position.x = portrait ? -2.5 : 0; voyage.aller(portrait ? { de: [0, 0.6, 13], vers: [0, 2.6, 0], champ: 46, net: 12, flou: 0.25 } : { de: [0, 0.5, 9], vers: [0, 0.1, 0], champ: 42, net: 8.4, flou: 0.4 }, d); };
  poser(nuit() ? 1 : 0); cadre(true); const lu = 'em += col * uL * (0.35 + 1.1 * pow(fr, 1.6));', mou: Tissu = { echelle: 0.9, relief: 0.05, nuance: 0.6, humide: 0.7, rug: 0.4, sss: 0.45, force: 0.32, u: { uL } }; let cellule: THREE.Group;
  return {
    scene, camera: voyage.camera, post: true, ombres: true,
    charger: async () => {
      // La cellule : peau de verre, noyau, mitochondries, grains
      cellule = new THREE.Group(); cellule.position.set(3.0, 0.7, -1.6); monde.add(cellule); const onde = 'transformed += normal * (0.07 * sin(position.x * 1.7 + uT * 0.6) + 0.06 * sin(position.y * 2.1 - uT * 0.5));'; M(bosse(boule(2.3, 60), (x, y, z) => 0.12 * Math.sin(x * 1.3 + 1) * Math.sin(y * 1.4) + 0.05 * Math.sin(z * 3 + x * 2)), tissu({ ...mou, couleur: 0x8fe0e0, verre: [0.07, 0.85], liseré: 0xa8fff0, force: 0.55, sommet: onde, retouche: 'em += uLi * uL * 0.5 * pow(fr, 2.0);' }), [0, 0, 0], cellule).renderOrder = 6;
      M(bosse(boule(0.82, 40), (x, y, z) => 0.03 * Math.sin(x * 9) * Math.sin(y * 9) * Math.sin(z * 9)), tissu({ ...mou, couleur: 0x8a6ad8, liseré: 0xb898ff, retouche: 'float f = abs(b.r - 0.5); col = mix(col, vec3(1.0, 0.62, 0.30), 0.6 * smoothstep(0.05, 0.0, f)); ' + lu }), [-0.25, 0.1, 0.1], cellule);
      const dedans = (r: () => number, k0: number): V3 => { const t = r() * 6.28, y = r() * 2 - 1, s = Math.sqrt(1 - y * y), k = k0 + (1.95 - k0) * Math.cbrt(r()); return [Math.cos(t) * s * k, y * k, Math.sin(t) * s * k]; }; cellule.add(essaim(bosse(new THREE.CapsuleGeometry(0.13, 0.34, 8, 18), (x, y) => 0.012 * Math.sin(y * 45) + 0 * x), tissu({ ...mou, couleur: 0xf08a4a, liseré: 0xffb070, retouche: 'col *= 0.7 + 0.45 * sin(p.y * 46.0); ' + lu }), 34, (_i, q, r) => { q.position.set(...dedans(r, 1.1)); q.rotation.set(r() * 6, r() * 6, r() * 6); })); cellule.add(essaim(boule(0.045, 4), tissu({ ...mou, couleur: 0xe8f8d0, liseré: 0xffffff, retouche: lu }), 260, (_i, q, r) => { q.position.set(...dedans(r, 1.0)); })); cellule.add(essaim(boule(0.17, 12), tissu({ ...mou, couleur: 0x70d0a8, liseré: 0x90ffd0, retouche: lu }), 12, (_i, q, r) => { q.position.set(...dedans(r, 1.2)); q.scale.setScalar(0.6 + r() * 0.8); }));
      // Bactéries nageuses, l'une au premier plan
      const bg = bacterie('bacille', 2.4), fg = flagelle(6, 1.9); ([[1.5, -1.75, 2.0, 1.15, 0xa6dc5c, 0.18], [5.2, 2.7, -3.5, 1.1, 0xf0b058, -0.5], [-2.4, 2.9, -5, 1.2, 0x78d0e8, 0.4]] as const).forEach(([x, y, z, k, c, r]) => { const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.z = r; n.scale.setScalar(k); n.userData = { x, y, r }; M(bg, tissu({ ...mou, couleur: c, echelle: 1.4, liseré: c, retouche: 'col *= 0.75 + 0.4 * b2.g; ' + lu }), [0, 0, 0], n); M(fg, tissu({ ...mou, couleur: 0xf4f0c0, liseré: c, sommet: ONDE_FLAGELLE, retouche: lu }), [0, 0, 0], n); monde.add(n); nageurs.push(n); });
      ([[5.1, -1.5, 0.6, 0.52, 0x8a9ac8, 0xf08a52], [0.2, 1.9, -0.8, 0.40, 0x9a8ac0, 0xf0708a], [6.0, 0.9, -2.5, 0.5, 0x8a9ac8, 0xf08a52], [-3.4, -2.4, -3, 0.5, 0x9a8ac0, 0xf0708a]] as const).forEach(([x, y, z, r, c, p]) => { const v = virion(a, r, { n: 44, fin: 28, couleur: c, pointe: p }).groupe; v.position.set(x, y, z); v.userData = { y }; monde.add(v); virus.push(v); });
      monde.add(colonies(a, [{ e: 'spirille', n: 12, couleur: 0xc8f078, taille: 0.6 }, { e: 'coque', n: 30, couleur: 0x60d0c0, taille: 0.5 }, { e: 'chaine', n: 14, couleur: 0xa0a8ff, taille: 0.5 }, { e: 'vibrion', n: 20, couleur: 0xf0d070, taille: 0.55 }], (_i, q, r) => { q.position.set((r() - 0.4) * 17, (r() - 0.5) * 10, -3 - r() * 8); q.rotation.set(r() * 6, r() * 6, r() * 6); }, { u: { uL }, retouche: lu, sommet: 'transformed.y += 0.7 * sin(uT * 0.3 + vGr * 40.0); transformed.x += 0.8 * sin(uT * 0.22 + vGr * 60.0);' }));
      // Un filament d'algue verte, cellule après cellule
      M(tuyau([[7.5, -3.6, -1.5], [4.4, -3.0, -0.8], [1.4, -3.3, -0.4], [-2, -2.9, -1.4], [-6, -3.6, -3]], (t) => 0.30 * (1 - 0.22 * Math.abs(Math.cos(t * 44)) ** 14), 420, 26), tissu({ ...mou, couleur: 0x5cb85a, verre: [0.5, 0.95], liseré: 0xc0ff90, retouche: 'float s = texture2D(uBr, vec2(p.x * 0.9, p.y * 1.4 + p.z)).b; col = mix(col * 0.55, vec3(0.30, 0.85, 0.22), smoothstep(0.45, 0.62, s)); ' + lu }), [0, 0, 0], monde);
      scene.add(grains(uT, 320, 0xd8fff0, 0.028, (_i, r) => [(r() - 0.5) * 18, (r() - 0.5) * 11, 4 - r() * 12], 'q += 0.5 * vec3(sin(uT * 0.2 + k * 50.0), cos(uT * 0.16 + k * 80.0), 0.0); vK = 0.7;', 0.65));
    },
    etape: () => {},
    cadrer: (l, h) => { const p = l / h < 1; voyage.camera.aspect = l / h; if (p !== portrait) { portrait = p; cadre(true); } },
    image: (t, dt, s) => { uT.value = t; const h = nuit() ? 1 : 0; if (h !== heure) poser(h); if (cellule) { cellule.rotation.set(0.1 * Math.sin(t * 0.13), 0.35 * Math.sin(t * 0.08), 0.08 * Math.sin(t * 0.1)); cellule.position.y = 0.7 + 0.12 * Math.sin(t * 0.3); } nageurs.forEach((n, i) => { n.position.set(n.userData.x + 0.45 * Math.sin(t * 0.21 + i * 2), n.userData.y + 0.16 * Math.sin(t * 0.5 + i), n.position.z); n.rotation.set(t * 0.3 + i, 0, n.userData.r + 0.08 * Math.sin(t * 0.33 + i)); }); virus.forEach((v, i) => { v.position.y = v.userData.y + 0.14 * Math.sin(t * 0.4 + i * 2); v.rotation.set(t * 0.12 + i, t * 0.17, 0); }); voyage.image(t, dt, s, 0.05); },
  };
};
export default fabrique;
