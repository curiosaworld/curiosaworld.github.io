import { Maille, bruit3, cone, oeuf, fondre, creuser, deux, pas, mix, mixV, abs, sin, exp, PI, nrm, type Os, type Piece, type V3 } from './atelier.ts';
// Hanche à 3,45 m, environ 12 m de long. La gueule est sculptée entrouverte ; l'os « machoire » la ferme ou l'ouvre.
export const jambe = (s: 1 | -1, n: string): Os[] => [
  { nom: 'cuisse' + n, parent: 'bassin', p: [0.05, 3.3, s * 0.4] }, { nom: 'tibia' + n, parent: 'cuisse' + n, p: [-0.62, 2.2, s * 0.52] },
  { nom: 'meta' + n, parent: 'tibia' + n, p: [0.42, 1.12, s * 0.5] }, { nom: 'pied' + n, parent: 'meta' + n, p: [0.0, 0.24, s * 0.5] }];
export const os: Os[] = [
  { nom: 'bassin', parent: null, p: [0.1, 3.4, 0] }, { nom: 'ventre', parent: 'bassin', p: [-0.7, 3.4, 0] }, { nom: 'poitrine', parent: 'ventre', p: [-1.7, 3.35, 0] },
  { nom: 'cou1', parent: 'poitrine', p: [-2.45, 3.5, 0] }, { nom: 'cou2', parent: 'cou1', p: [-3.05, 3.95, 0] }, { nom: 'tete', parent: 'cou2', p: [-3.6, 4.22, 0] }, { nom: 'machoire', parent: 'tete', p: [-3.86, 4.02, 0] },
  { nom: 'queue1', parent: 'bassin', p: [0.9, 3.4, 0] }, { nom: 'queue2', parent: 'queue1', p: [2.1, 3.32, 0] }, { nom: 'queue3', parent: 'queue2', p: [3.4, 3.26, 0] }, { nom: 'queue4', parent: 'queue3', p: [4.7, 3.24, 0] }, { nom: 'queue5', parent: 'queue4', p: [5.8, 3.28, 0] },
  ...jambe(1, 'G'), ...jambe(-1, 'D'),
  { nom: 'brasG', parent: 'poitrine', p: [-2.2, 2.78, 0.42] }, { nom: 'avantG', parent: 'brasG', p: [-1.98, 2.46, 0.5] }, { nom: 'brasD', parent: 'poitrine', p: [-2.2, 2.78, -0.42] }, { nom: 'avantD', parent: 'brasD', p: [-1.98, 2.46, -0.5] }];

export const P: Piece[] = [
  // Queue : large à la base (le grand muscle qui tire la cuisse), puis effilée
  { os: 'bassin', d: cone([0.15, 3.42, 0], [1.1, 3.32, 0], 0.74, 0.6, 0.74), k: 0.35 }, { os: 'queue1', d: cone([1.0, 3.32, 0], [2.2, 3.26, 0], 0.6, 0.42, 0.76), k: 0.3 }, { os: 'queue2', d: cone([2.2, 3.26, 0], [3.5, 3.22, 0], 0.42, 0.26, 0.8), k: 0.2 },
  { os: 'queue3', d: cone([3.5, 3.22, 0], [4.8, 3.22, 0], 0.26, 0.15, 0.9), k: 0.15 }, { os: 'queue4', d: cone([4.8, 3.22, 0], [5.9, 3.27, 0], 0.15, 0.08), k: 0.1 }, { os: 'queue5', d: cone([5.9, 3.27, 0], [6.9, 3.38, 0], 0.08, 0.025), k: 0.08 },
  // Tronc : cage profonde, ventre, dos
  { os: 'ventre', d: oeuf([-0.75, 3.12, 0], [1.25, 0.94, 0.72], 0.06), k: 0.4 }, { os: 'poitrine', d: oeuf([-1.75, 3.12, 0], [1.02, 0.92, 0.64], -0.12), k: 0.4 },
  { os: 'ventre', d: cone([0.2, 3.86, 0], [-1.6, 3.9, 0], 0.3, 0.3, 0.9), k: 0.4 }, { os: 'poitrine', d: oeuf([-2.25, 2.86, 0], [0.45, 0.46, 0.42], 0.4), k: 0.3 },
  ...deux((s) => [{ os: 'poitrine', d: oeuf([-1.95, 3.3, s * 0.46], [0.52, 0.3, 0.17], 0.5), k: 0.14 }, { os: 'poitrine', d: oeuf([-2.2, 2.92, s * 0.4], [0.24, 0.27, 0.17], 0.2), k: 0.1 }]),
  // Cou en S, épais, avec ses faisceaux
  { os: 'cou1', d: cone([-2.2, 3.4, 0], [-2.95, 3.86, 0], 0.62, 0.48, 0.78), k: 0.35 }, { os: 'cou2', d: cone([-2.95, 3.86, 0], [-3.62, 4.16, 0], 0.48, 0.4, 0.82), k: 0.25 },
  ...deux((s) => [{ os: 'cou2', d: cone([-2.5, 3.72, s * 0.24], [-3.62, 4.34, s * 0.2], 0.2, 0.16), k: 0.12 }, { os: 'cou1', d: cone([-2.3, 3.2, s * 0.2], [-3.5, 3.86, s * 0.2], 0.2, 0.13), k: 0.12 }]),
  // Jambes
  ...([['G', 1], ['D', -1]] as [string, number][]).flatMap(([n, s]): Piece[] => [
    { os: 'cuisse' + n, d: cone([0.12, 3.28, s * 0.36], [-0.5, 2.36, s * 0.54], 0.72, 0.41, 0.58), k: 0.16 }, { os: 'cuisse' + n, d: oeuf([0.22, 3.0, s * 0.42], [0.34, 0.55, 0.24], 0.35), k: 0.22 }, { os: 'cuisse' + n, d: oeuf([-0.38, 2.95, s * 0.46], [0.3, 0.6, 0.26], -0.45), k: 0.1 },
    { os: 'tibia' + n, d: cone([-0.6, 2.24, s * 0.52], [0.36, 1.2, s * 0.5], 0.33, 0.165, 0.9), k: 0.12 }, { os: 'tibia' + n, d: oeuf([-0.1, 1.98, s * 0.53], [0.32, 0.5, 0.25], 0.62), k: 0.14 }, { os: 'tibia' + n, d: oeuf([-0.62, 2.22, s * 0.54], [0.25, 0.25, 0.23]), k: 0.12 },
    { os: 'meta' + n, d: cone([0.42, 1.12, s * 0.5], [0.02, 0.26, s * 0.5], 0.185, 0.19, 0.95), k: 0.1 }, { os: 'meta' + n, d: oeuf([0.47, 1.13, s * 0.5], [0.175, 0.2, 0.175]), k: 0.08 },
    { os: 'pied' + n, d: cone([0.02, 0.17, s * 0.5], [-0.42, 0.14, s * 0.5], 0.18, 0.135), k: 0.09 }, { os: 'pied' + n, d: cone([-0.4, 0.13, s * 0.5], [-0.76, 0.1, s * 0.5], 0.13, 0.085), k: 0.03 },
    { os: 'pied' + n, d: cone([0.0, 0.16, s * 0.62], [-0.34, 0.13, s * 0.74], 0.15, 0.12), k: 0.06 }, { os: 'pied' + n, d: cone([-0.34, 0.12, s * 0.74], [-0.56, 0.08, s * 0.8], 0.1, 0.065), k: 0.03 },
    { os: 'pied' + n, d: cone([0.0, 0.16, s * 0.4], [-0.36, 0.13, s * 0.28], 0.15, 0.12), k: 0.06 }, { os: 'pied' + n, d: cone([-0.36, 0.12, s * 0.28], [-0.6, 0.08, s * 0.24], 0.1, 0.065), k: 0.03 },
    { os: 'pied' + n, d: cone([0.12, 0.3, s * 0.42], [0.2, 0.14, s * 0.3], 0.06, 0.04), k: 0.06 }]),
  // Bras
  ...([['G', 1], ['D', -1]] as [string, number][]).flatMap(([n, s]): Piece[] => [
    { os: 'bras' + n, d: cone([-2.2, 2.8, s * 0.42], [-1.98, 2.46, s * 0.5], 0.135, 0.085), k: 0.1 }, { os: 'avant' + n, d: cone([-1.98, 2.46, s * 0.5], [-2.26, 2.24, s * 0.47], 0.088, 0.055), k: 0.05 },
    { os: 'avant' + n, d: cone([-2.26, 2.24, s * 0.49], [-2.4, 2.13, s * 0.5], 0.042, 0.03), k: 0.03 }, { os: 'avant' + n, d: cone([-2.25, 2.23, s * 0.44], [-2.36, 2.08, s * 0.42], 0.04, 0.028), k: 0.03 }]),
];
// Tête, dans son repère : museau vers -x. Haut du crâne et mâchoire forment deux familles séparées par la gueule.
export const haut: Piece[] = [
  { os: 'tete', d: oeuf([-3.95, 4.3, 0], [0.44, 0.33, 0.36]), k: 0.2 }, { os: 'tete', d: cone([-4.1, 4.27, 0], [-5.0, 4.13, 0], 0.27, 0.18, 0.64), k: 0.2 }, { os: 'tete', d: oeuf([-5.0, 4.1, 0], [0.24, 0.175, 0.118]), k: 0.1 },
  { os: 'tete', d: cone([-4.2, 4.5, 0], [-5.02, 4.29, 0], 0.075, 0.055, 1.25), k: 0.09 },
  ...deux((s) => [{ os: 'tete', d: oeuf([-4.22, 4.53, s * 0.215], [0.17, 0.07, 0.075], 0.2), k: 0.07 }, { os: 'tete', d: oeuf([-3.93, 4.52, s * 0.25], [0.13, 0.07, 0.08], -0.35), k: 0.07 }, { os: 'tete', d: oeuf([-3.92, 4.12, s * 0.29], [0.28, 0.17, 0.11], 0.15), k: 0.12 },
    { os: 'tete', d: cone([-4.05, 4.06, s * 0.25], [-4.98, 4.0, s * 0.098], 0.08, 0.058), k: 0.08 }, { os: 'tete', d: oeuf([-5.12, 4.2, s * 0.062], [0.085, 0.045, 0.038], 0.25), k: 0.04 }]),
];
export const bas: Piece[] = [
  ...deux((s) => [{ os: 'machoire', d: cone([-3.86, 3.88, s * 0.25], [-4.93, 3.6, s * 0.055], 0.125, 0.07), k: 0.09 }, { os: 'machoire', d: oeuf([-3.98, 3.8, s * 0.22], [0.27, 0.15, 0.1], 0.25), k: 0.1 }]),
  { os: 'machoire', d: cone([-3.8, 3.8, 0], [-4.85, 3.56, 0], 0.13, 0.08), k: 0.12 }, { os: 'machoire', d: oeuf([-4.9, 3.61, 0], [0.11, 0.075, 0.085]), k: 0.08 },
];
export const gorge: Piece[] = [{ os: 'cou2', d: cone([-3.0, 3.66, 0], [-3.85, 3.84, 0], 0.4, 0.17, 0.85), k: 0.2 }, { os: 'tete', d: cone([-3.4, 4.12, 0], [-3.8, 4.12, 0], 0.4, 0.3, 0.86), k: 0.2 }];
// Peau du coin de la gueule, entre les deux mâchoires
export const joues: Piece[] = deux((s) => [{ os: 'tete', d: cone([-3.84, 4.1, s * 0.27], [-3.9, 3.86, s * 0.25], 0.085, 0.085), k: 0.06 }]);
export const famille = (L: Piece[]) => (x: number, y: number, z: number) => { let d = 1e3; for (const p of L) { const q = p.d(x, y, z); d = d > 900 ? q : fondre(d, q, p.k ?? 0.1); } return d; };
export const H = famille(haut), B = famille(bas), G = famille([...P.slice(0, 18), ...gorge]), J = famille(joues);
