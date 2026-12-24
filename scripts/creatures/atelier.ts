// Atelier des créatures : volumes fondus → maillage, squelette d'animation, poids de peau, puis fichier compact (public/modeles/<nom>.bin).
// Unités : mètres, y vers le haut, l'animal regarde vers les x négatifs, z positif = son côté gauche… vu de face, vers le spectateur.
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { bruit3, type Distance, type V3 } from '../../src/reel/sculpture.ts';
export type { V3, Distance };
export { bruit3 };
export const { sin, cos, PI, abs, exp, sqrt } = Math;
export const pas = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixV = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const fondre = (a: number, b: number, k: number) => { const h = Math.max(k - abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const creuser = (a: number, b: number, k: number) => -fondre(-a, b, k);
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const nrm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const crx = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Cône arrondi, aplati en largeur (ez) : 1 = rond, 0,7 = plus étroit que haut. */
export const cone = (a: V3, b: V3, r1: number, r2: number, ez = 1): Distance => { const A: V3 = [a[0], a[1], a[2] / ez], bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - a[2]) / ez, l2 = bx * bx + by * by + bz * bz || 1e-9, m = Math.min(1, ez);
  return Object.assign((x: number, y: number, z: number) => { const w = z / ez, t = Math.min(1, Math.max(0, ((x - A[0]) * bx + (y - A[1]) * by + (w - A[2]) * bz) / l2)); const p = x - A[0] - bx * t, q = y - A[1] - by * t, s = w - A[2] - bz * t; return (sqrt(p * p + q * q + s * s) - r1 - (r2 - r1) * t) * m; }, { c: mixV(a, b, 0.5), r: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 + Math.max(r1, r2) * Math.max(1, ez) }); };
/** Ellipsoïde, tourné de « inc » radians dans le plan du profil. */
export const oeuf = (c: V3, r: V3, inc = 0): Distance => { const C = cos(inc), S = sin(inc), m = Math.min(...r); return Object.assign((x: number, y: number, z: number) => { const u = x - c[0], v = y - c[1], a = (u * C + v * S) / r[0], b = (-u * S + v * C) / r[1], d = (z - c[2]) / r[2], k = sqrt(a * a + b * b + d * d); if (k < 1e-4) return -m; return (k * (k - 1)) / sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); }, { c, r: Math.max(...r) }); };
export const deux = (f: (s: 1 | -1) => Piece[]): Piece[] => [...f(1), ...f(-1)];

export interface Piece { os: string; d: Distance; k?: number; /** Loin de la surface, la pièce n'est pas évaluée. */ c?: V3; r?: number }
export interface Os { nom: string; parent: string | null; p: V3 }
export interface Pose { [os: string]: number }
export class Maille {
  pos: number[] = []; nor: number[] = []; col: number[] = []; mat: number[] = []; os: number[] = []; poids: number[] = []; idx: number[] = [];
  squelette: Os[];
  constructor(s: Os[]) { this.squelette = s; }
  private n(nom: string) { const i = this.squelette.findIndex((o) => o.nom === nom); if (i < 0) throw new Error('os inconnu : ' + nom); return i; }
  /** Maillage d'un volume. couleur : teinte (0-1, déjà en couleur affichée) et matière 0 peau · 1 ivoire · 2 œil · 3 humide · 4 plume, poil · 5 tissu. */
  sculpter(pieces: Piece[], o: { pas: number; boite: [V3, V3]; coupe?: Distance; finir?: (d: number, x: number, y: number, z: number) => number; couleur: (p: V3, n: V3, os: string) => [number, number, number, number]; k?: number; etal?: number; ombre?: number; /** Os qui ne se partagent aucun sommet (la main ne tire pas la jupe). */ separer?: (a: string, b: string) => boolean }) {
    const h = o.pas, [m, M] = o.boite, B = 5, dim = [0, 1, 2].map((i) => Math.ceil((M[i] - m[i]) / h / B) * B + 1), [nx, ny, nz] = dim;
    const cerne = pieces.map((p) => { const e = p.d as Distance & { c?: V3; r?: number }; return e.c ? [...e.c, e.r! + (p.k ?? o.k ?? 0.1)] : null; });
    const brut: Distance = (x, y, z) => { let d = 1e3; for (let i = 0; i < pieces.length; i++) { const p = pieces[i], e = cerne[i]; if (e && d < 900) { const l = d + e[3]; if (l > 0 ? (x - e[0]) ** 2 + (y - e[1]) ** 2 + (z - e[2]) ** 2 > l * l * (l < e[3] ? 1.6 : 1) && l > e[3] * 0.8 : false) continue; } const q = p.d(x, y, z); d = d > 900 ? q : fondre(d, q, p.k ?? o.k ?? 0.1); } return o.finir ? o.finir(d, x, y, z) : d; };
    const f: Distance = o.coupe ? (x, y, z) => Math.max(brut(x, y, z), o.coupe!(x, y, z)) : brut;
    const g = new Float32Array(nx * ny * nz).fill(NaN), id = (i: number, j: number, k: number) => i + nx * (j + ny * k), seuil = h * B * 1.35 + 0.02;
    for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
      const c = f(m[0] + (i + B / 2) * h, m[1] + (j + B / 2) * h, m[2] + (k + B / 2) * h), loin = abs(c) > seuil;
      for (let w = 0; w <= B; w++) for (let v = 0; v <= B; v++) for (let u = 0; u <= B; u++) { const q = id(i + u, j + v, k + w); if (!loin) { if (!(g[q] < 1e8) || (g[q] as number) !== g[q] || gl.has(q)) { g[q] = f(m[0] + (i + u) * h, m[1] + (j + v) * h, m[2] + (k + w) * h); gl.delete(q); } } else if (g[q] !== g[q]) { g[q] = c; gl.add(q); } }
    }
    gl.clear();
    const som = new Int32Array(g.length).fill(-1), P: number[] = [], co = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v8 = new Float32Array(8), base = this.pos.length / 3;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let s = 0; for (let c = 0; c < 8; c++) { v8[c] = g[id(i + co[c][0], j + co[c][1], k + co[c][2])]; if (v8[c] < 0) s |= 1 << c; }
      if (s === 0 || s === 255) continue; let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of ar) if (((s >> a) & 1) !== ((s >> b) & 1)) { const t = v8[a] / (v8[a] - v8[b]); x += co[a][0] + (co[b][0] - co[a][0]) * t; y += co[a][1] + (co[b][1] - co[a][1]) * t; z += co[a][2] + (co[b][2] - co[a][2]) * t; n++; }
      som[id(i, j, k)] = P.length / 3; P.push(m[0] + (i + x / n) * h, m[1] + (j + y / n) * h, m[2] + (k + z / n) * h);
    }
    const face = (a: number, b: number, c: number, d: number, inv: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; a += base; b += base; c += base; d += base; if (inv) this.idx.push(a, b, c, a, c, d); else this.idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = g[id(i, j, k)] < 0;
      if (a !== g[id(i + 1, j, k)] < 0) face(som[id(i, j - 1, k - 1)], som[id(i, j, k - 1)], som[id(i, j, k)], som[id(i, j - 1, k)], a);
      if (a !== g[id(i, j + 1, k)] < 0) face(som[id(i - 1, j, k - 1)], som[id(i - 1, j, k)], som[id(i, j, k)], som[id(i, j, k - 1)], a);
      if (a !== g[id(i, j, k + 1)] < 0) face(som[id(i - 1, j - 1, k)], som[id(i, j - 1, k)], som[id(i, j, k)], som[id(i - 1, j, k)], a); }
    const e = h * 0.5, et = o.etal ?? 0.07;
    for (let q = 0; q < P.length; q += 3) { const x = P[q], y = P[q + 1], z = P[q + 2];
      const N = nrm([brut(x + e, y, z) - brut(x - e, y, z), brut(x, y + e, z) - brut(x, y - e, z), brut(x, y, z + e) - brut(x, y, z - e)]);
      let occ = 0, w = 1; for (const t of [h * 2.5, h * 6, h * 14]) { occ += (Math.max(0, t - brut(x + N[0] * t, y + N[1] * t, z + N[2] * t)) / t) * w; w *= 0.65; } const om = Math.max(0.16, 1 - occ * (o.ombre ?? 0.55));
      const W = new Map<number, number>(); let dm = 1e9, pres = pieces[0].os; for (const p of pieces) { const d = p.d(x, y, z); if (d < dm) { dm = d; pres = p.os; } } for (const p of pieces) { const w2 = exp(-(p.d(x, y, z) - dm) / et); if (w2 > 0.02 && !(o.separer && p.os !== pres && (o.separer(pres, p.os) || o.separer(p.os, pres)))) { const i = this.n(p.os); W.set(i, Math.max(W.get(i) ?? 0, w2)); } }
      this.pousser([x, y, z], N, o.couleur([x, y, z], N, pres), om, [...W]);
    }
    return this;
  }
  private pousser(p: V3, n: V3, c: number[], om: number, W: [number, number][]) {
    this.pos.push(...p); this.nor.push(...n); this.col.push(c[0] * om, c[1] * om, c[2] * om); this.mat.push(c[3]);
    W.sort((a, b) => b[1] - a[1]); W = W.slice(0, 4); const s = W.reduce((t, w) => t + w[1], 0); for (let i = 0; i < 4; i++) { this.os.push(W[i]?.[0] ?? 0); this.poids.push(W[i] ? W[i][1] / s : 0); }
  }
  /** Pointe courbe (dent, griffe, corne) : base en a, pointe en c, courbée vers b. */
  pointe(a: V3, b: V3, c: V3, r: number, os: string, teinte: V3, plat = 1, cotes = 8, matiere = 1, bout: V3 = teinte) {
    const n = 7, base = this.pos.length / 3, i0 = this.n(os); let u: V3 = [0, 0, 1];
    for (let i = 0; i <= n; i++) { const t = i / n, q = [0, 1, 2].map((j) => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * b[j] + t * t * c[j]) as V3, T = nrm([0, 1, 2].map((j) => 2 * (1 - t) * (b[j] - a[j]) + 2 * t * (c[j] - b[j])) as V3); const v = nrm(crx(T, abs(T[2]) > 0.9 ? [1, 0, 0] : u)), w = crx(v, T), R = r * (i === n ? 0.02 : (1 - t) ** 0.75);
      for (let k = 0; k < cotes; k++) { const g = (k / cotes) * 2 * PI, A = cos(g), S = sin(g); const N = [0, 1, 2].map((j) => v[j] * A + w[j] * S / plat) as V3; this.pousser([0, 1, 2].map((j) => q[j] + (v[j] * A + w[j] * S * plat) * R) as V3, nrm(N), [...mixV(teinte, bout, t), matiere], mix(0.55, 1, Math.min(1, t * 2.5)), [[i0, 1]]); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < cotes; k++) { const a1 = base + i * cotes + k, b1 = base + i * cotes + ((k + 1) % cotes); this.idx.push(a1, b1, a1 + cotes, b1, b1 + cotes, a1 + cotes); }
    return this;
  }
  boule(c: V3, r: number, os: string, teinte: (n: V3) => V3, matiere = 2, S = 20, e: V3 = [1, 1, 1]) {
    const base = this.pos.length / 3, i0 = this.n(os), R = S / 2;
    for (let i = 0; i <= R; i++) for (let k = 0; k <= S; k++) { const a = (i / R) * PI, b = (k / S) * 2 * PI, N: V3 = [sin(a) * cos(b), cos(a), sin(a) * sin(b)]; this.pousser([c[0] + N[0] * r * e[0], c[1] + N[1] * r * e[1], c[2] + N[2] * r * e[2]], nrm([N[0] / e[0], N[1] / e[1], N[2] / e[2]]), [...teinte(N), matiere], 1, [[i0, 1]]); }
    for (let i = 0; i < R; i++) for (let k = 0; k < S; k++) { const a = base + i * (S + 1) + k; this.idx.push(a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); }
    return this;
  }
  /** Lame souple (plume) : longueur le long de d, largeur le long de l. */
  lame(a: V3, d: V3, l: V3, larg: number, os: string, teinte: (t: number, s: number) => V3, creux = 0.1, matiere = 4) {
    const base = this.pos.length / 3, i0 = this.n(os), N = 8, n0 = nrm(crx(d, l));
    for (let i = 0; i <= N; i++) { const t = i / N, w = larg * Math.min(1, t * 5 + 0.25) * (1 - pas(0.72, 1.04, t) * 0.92); for (const s of [-1, 0, 1]) { const c = -creux * (t * t + s * s * 0.25) * Math.hypot(...d); this.pousser([0, 1, 2].map((j) => a[j] + d[j] * t + l[j] * w * s + n0[j] * c) as V3, nrm([0, 1, 2].map((j) => n0[j] + l[j] * s * 0.5) as V3), [...teinte(t, s), matiere], mix(0.6, 1, Math.min(1, t * 3)), [[i0, 1]]); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const q = base + i * 3 + k; this.idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
    return this;
  }
  ecrire(nom: string) {
    const n = this.pos.length / 3, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { min[i % 3] = Math.min(min[i % 3], this.pos[i]); max[i % 3] = Math.max(max[i % 3], this.pos[i]); }
    // Les triangles suivent l'ordre des sommets : le fichier se comprime mieux et la carte graphique relit moins.
    const grand = n > 65535, P = new Uint16Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), O = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = grand ? new Uint32Array(this.idx) : new Uint16Array(this.idx);
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = Math.round(((this.pos[i * 3 + j] - min[j]) / (max[j] - min[j])) * 65535); N[i * 4 + j] = Math.round(this.nor[i * 3 + j] * 127); C[i * 4 + j] = Math.round(Math.min(1, Math.max(0, this.col[i * 3 + j])) * 255); } C[i * 4 + 3] = this.mat[i]; let r = 255; for (let j = 0; j < 4; j++) { O[i * 4 + j] = this.os[i * 4 + j]; const w = j === 3 ? 0 : Math.round(this.poids[i * 4 + j] * 255); W[i * 4 + j] = w; r -= w; } W[i * 4] += r; }
    const tete = Buffer.from(JSON.stringify({ n, i: I.length, grand, min, max, os: this.squelette.map((o) => ({ ...o, parent: o.parent === null ? -1 : this.n(o.parent) })) })), pad = Buffer.alloc((4 - (tete.length % 4)) % 4, 32), l = Buffer.alloc(4); l.writeUInt32LE(tete.length + pad.length);
    const parts = [l, tete, pad, ...[I, P].map((a) => { const b = Buffer.from(a.buffer); return Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]); }), N, C, O, W].map((x) => Buffer.from(x as Uint8Array)); const z = gzipSync(Buffer.concat(parts), { level: 9 });
    writeFileSync(`public/modeles/${nom}.bin`, z); console.log(nom, n, 'sommets', I.length / 3, 'triangles', Math.round(z.length / 1024), 'Ko');
  }
}
const gl = new Set<number>();
