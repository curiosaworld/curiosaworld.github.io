/* Le bruit en trois dimensions, calculé sans bloquer la page (bruit3.travail.ts) ou, à défaut, sur place. */
export const COTE = 64;
export function calculer(): Uint8Array<ArrayBuffer> {
  const N = COTE, D = new Uint8Array(N * N * N * 2), h = (x: number, y: number, z: number, k: number) => { let n = (x * 374761393 + y * 668265263 + z * 2147483647 + k * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const R = new Float32Array(N * N * N), V = new Float32Array(N * N * N), s = (t: number) => t * t * (3 - 2 * t);
  for (const [P, k] of [[4, 0.56], [8, 0.28], [16, 0.16]] as const) { const pts: number[] = []; for (let z = 0; z < P; z++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) pts.push(x + h(x, y, z, P), y + h(x, y, z, P + 1), z + h(x, y, z, P + 2)); const T = N / P;
    // Chaque point éclaire son voisinage : la distance au plus proche donne des bulles
    const d = new Float32Array(N * N * N).fill(9); for (let i = 0; i < pts.length; i += 3) { const c = [pts[i] * T, pts[i + 1] * T, pts[i + 2] * T], r = Math.ceil(T * 1.15), a = c.map(Math.floor); for (let z = -r; z <= r; z++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = a[0] + x, Y = a[1] + y, Z = a[2] + z, q = ((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) / (T * T), j = ((Z % N + N) % N * N + (Y % N + N) % N) * N + (X % N + N) % N; if (q < d[j]) d[j] = q; } }
    for (let i = 0; i < d.length; i++) R[i] += (1 - Math.min(1, Math.sqrt(d[i]))) * k; }
  for (const [P, k] of [[4, 0.5], [8, 0.28], [16, 0.15], [32, 0.07]] as const) { const T = N / P, w = Array.from({ length: N }, (_, i) => [Math.floor(i / T), (Math.floor(i / T) + 1) % P, s((i % T) / T)]); for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [a, b, u] = w[x], [c, e, v] = w[y], [f, g, q] = w[z], m = (p: number, r: number, t: number) => p + (r - p) * t; V[(z * N + y) * N + x] += k * m(m(m(h(a, c, f, 77 + P), h(b, c, f, 77 + P), u), m(h(a, e, f, 77 + P), h(b, e, f, 77 + P), u), v), m(m(h(a, c, g, 77 + P), h(b, c, g, 77 + P), u), m(h(a, e, g, 77 + P), h(b, e, g, 77 + P), u), v), q); } }
  for (let i = 0; i < R.length; i++) { D[i * 2] = Math.min(255, R[i] * 330); D[i * 2 + 1] = Math.min(255, Math.max(0, (V[i] - 0.5) * 1.5 + 0.5) * 255); }
  return D;
}
