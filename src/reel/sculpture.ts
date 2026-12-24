/* Boîte à outils de sculpture : des volumes décrits par leur distance, fondus entre eux, puis changés en surface. */
export type V3 = [number, number, number];
const { sqrt, min, max } = Math; const long = (a: number, b: number, c: number) => sqrt(a * a + b * b + c * c);
export type Distance = (x: number, y: number, z: number) => number;
export const lisse = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const pas = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Cône arrondi : deux boules de rayons différents reliées sans arête. */
export function cone(a: V3, b: V3, r1: number, r2: number): Distance {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz;
  return (x, y, z) => { const t = Math.min(1, Math.max(0, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / l2)); return long(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - r1 - (r2 - r1) * t; };
}
export function ellipsoide(c: V3, r: V3): Distance {
  return (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; const k = long(a, b, d); if (k < 1e-4) return -Math.min(...r); return (k * (k - 1)) / long(a / r[0], b / r[1], d / r[2]); };
}
/** Points le long d'une suite de courbes de Bézier cubiques (ou de droites). */
export function trace(pts: V3[][], n = 8): V3[] {
  const o: V3[] = [];
  pts.forEach((p, k) => { for (let i = k ? 1 : 0; i <= n; i++) { const t = i / n, u = 1 - t, w = p.length === 2 ? [u, t] : [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; o.push([0, 1, 2].map((j) => p.reduce((s, q, m) => s + q[j] * w[m], 0)) as V3); } });
  return o;
}
export function tube(pts: V3[], r: number): Distance {
  // Chaque segment est rangé à plat, avec une boule qui l'enferme : la plupart sont écartés d'un seul test.
  const n = pts.length - 1, S = new Float64Array(n * 8), lo = [0, 1, 2].map((j) => min(...pts.map((p) => p[j])) - r), hi = [0, 1, 2].map((j) => max(...pts.map((p) => p[j])) + r);
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[i + 1], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; S.set([p[0], p[1], p[2], d[0], d[1], d[2], 1 / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 1e-9)], i * 8); }
  return (x, y, z) => {
    const ex = max(lo[0] - x, 0, x - hi[0]), ey = max(lo[1] - y, 0, y - hi[1]), ez = max(lo[2] - z, 0, z - hi[2]), loin = ex * ex + ey * ey + ez * ez;
    if (loin > 144) return sqrt(loin);
    let m = Infinity;
    for (let i = 0; i < n * 8; i += 8) { const px = x - S[i], py = y - S[i + 1], pz = z - S[i + 2], dx = S[i + 3], dy = S[i + 4], dz = S[i + 5]; let t = (px * dx + py * dy + pz * dz) * S[i + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = px - dx * t, b = py - dy * t, c = pz - dz * t, q = a * a + b * b + c * c; if (q < m) m = q; }
    return sqrt(m) - r;
  };
}
/** Forme plate (contour du dessin) gonflée en volume : à z = 0, elle suit exactement le tracé.
 *  La distance au contour est calculée une fois sur une grille, puis lue par interpolation. */
export function gonfle(poly: [number, number][], k: number, z0 = 0): Distance {
  const e = 2, marge = 36, xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs) - marge, y0 = Math.min(...ys) - marge, L = Math.ceil((Math.max(...xs) + marge - x0) / e) + 1, H = Math.ceil((Math.max(...ys) + marge - y0) / e) + 1, g = new Float32Array(L * H), n = poly.length;
  for (let v = 0; v < H; v++) for (let u = 0; u < L; u++) { const x = x0 + u * e, y = y0 + v * e; let d = Infinity, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j], ex = xj - xi, ey = yj - yi, wx = x - xi, wy = y - yi; const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-9))); const bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = -s; }
    g[u + v * L] = s * Math.sqrt(d); }
  return (x, y, z) => {
    let u = (x - x0) / e, v = (y - y0) / e; const a = Math.min(L - 1.001, Math.max(0, u)), b = Math.min(H - 1.001, Math.max(0, v)), hors = Math.abs(u - a) + Math.abs(v - b); u = a; v = b;
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, q = i + j * L; return (g[q] * (1 - fu) + g[q + 1] * fu) * (1 - fv) + (g[q + L] * (1 - fu) + g[q + L + 1] * fu) * fv + hors * e * 0.7 + ((z - z0) * (z - z0)) / k;
  };
}
let P: Float32Array | null = null;
/** Bruit doux à trois dimensions, entre -1 et 1. */
export function bruit3(x: number, y: number, z: number) {
  if (!P) { P = new Float32Array(4096); let g = 13; for (let i = 0; i < 4096; i++) { g = (g * 16807) % 2147483647; P[i] = (g / 2147483647) * 2 - 1; } }
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k); const h = (u: number, v: number, w: number) => P![((i + u) & 15) | (((j + v) & 15) << 4) | (((k + w) & 15) << 8)];
  const m = (p: number, q: number, t: number) => p + (q - p) * t;
  return m(m(m(h(0, 0, 0), h(1, 0, 0), a), m(h(0, 1, 0), h(1, 1, 0), a), b), m(m(h(0, 0, 1), h(1, 0, 1), a), m(h(0, 1, 1), h(1, 1, 1), a), b), c);
}
export interface Surface { position: Float32Array; normal: Float32Array; color: Float32Array; bat: Float32Array; index: Uint32Array }
/** Change un volume en maillage (« surface nets »), avec normales exactes et ombres de contact.
 *  teinte(x, y, z, normale) rend [r, v, b, battement]. Le dessin a l'axe y vers le bas ; la scène, vers le haut. */
export function mailler(f: Distance, boite: [V3, V3], pasGrille: number, teinte: (x: number, y: number, z: number, n: V3) => [number, number, number, number]): Surface {
  const [m, M] = boite, h = pasGrille, B = 6, nx = Math.ceil((M[0] - m[0]) / h / B) * B + 1, ny = Math.ceil((M[1] - m[1]) / h / B) * B + 1, nz = Math.ceil((M[2] - m[2]) / h / B) * B + 1;
  const g = new Float32Array(nx * ny * nz).fill(NaN), id = (i: number, j: number, k: number) => i + nx * (j + ny * k), seuil = h * B * 0.87 + 3;
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
    const c = f(m[0] + (i + B / 2) * h, m[1] + (j + B / 2) * h, m[2] + (k + B / 2) * h); const loin = Math.abs(c) > seuil;
    for (let w = 0; w <= B; w++) for (let v = 0; v <= B; v++) for (let u = 0; u <= B; u++) { const q = id(i + u, j + v, k + w); if (g[q] === g[q]) continue; if (!loin) g[q] = f(m[0] + (i + u) * h, m[1] + (j + v) * h, m[2] + (k + w) * h); }
    if (loin) for (let w = 1; w < B; w++) for (let v = 1; v < B; v++) for (let u = 1; u < B; u++) g[id(i + u, j + v, k + w)] = c;
  }
  const som = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [];
  const co = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v8 = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = 0, vide = false; for (let c = 0; c < 8; c++) { v8[c] = g[id(i + co[c][0], j + co[c][1], k + co[c][2])]; if (v8[c] !== v8[c]) { vide = true; break; } if (v8[c] < 0) s |= 1 << c; }
    if (vide || s === 0 || s === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of ar) if (((s >> a) & 1) !== ((s >> b) & 1)) { const t = v8[a] / (v8[a] - v8[b]); x += co[a][0] + (co[b][0] - co[a][0]) * t; y += co[a][1] + (co[b][1] - co[a][1]) * t; z += co[a][2] + (co[b][2] - co[a][2]) * t; n++; }
    som[id(i, j, k)] = pos.length / 3; pos.push(m[0] + (i + x / n) * h, m[1] + (j + y / n) * h, m[2] + (k + z / n) * h);
  }
  const face = (a: number, b: number, c: number, d: number, inv: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = g[id(i, j, k)] < 0;
    if (a !== g[id(i + 1, j, k)] < 0) face(som[id(i, j - 1, k - 1)], som[id(i, j, k - 1)], som[id(i, j, k)], som[id(i, j - 1, k)], a);
    if (a !== g[id(i, j + 1, k)] < 0) face(som[id(i - 1, j, k - 1)], som[id(i - 1, j, k)], som[id(i, j, k)], som[id(i, j, k - 1)], a);
    if (a !== g[id(i, j, k + 1)] < 0) face(som[id(i - 1, j - 1, k)], som[id(i, j - 1, k)], som[id(i, j, k)], som[id(i - 1, j, k)], a);
  }
  const n = pos.length / 3, S: Surface = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), bat: new Float32Array(n), index: new Uint32Array(idx) }, e = h * 0.6;
  for (let q = 0; q < n; q++) {
    const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = long(a, b, c) || 1; a /= l; b /= l; c /= l;
    let o = 0, w = 1; for (const d of [4, 11, 24]) { o += Math.max(0, d - f(x + a * d, y + b * d, z + c * d)) / d * w; w *= 0.62; } const ombre = Math.max(0.12, 1 - o * 0.62);
    const t = teinte(x, y, z, [a, b, c]); S.position.set([x - 300, 320 - y, z], q * 3); S.normal.set([a, -b, c], q * 3); S.color.set([t[0] * ombre, t[1] * ombre, t[2] * ombre], q * 3); S.bat[q] = t[3];
  }
  return S;
}
