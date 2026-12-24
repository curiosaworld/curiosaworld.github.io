/* Relief du cortex : un labyrinthe de plis (filtre passe-bande répété) contraint par les grands sillons. → public/textures/cortex.webp */
import sharp from 'sharp';
const N = 1024, E = N / 480, X0 = 80, u0 = (x) => (x - X0) * E;
const bez = (d) => { const n = d.match(/-?[\d.]+/g).map(Number); let [x, y] = n, o = [[x, y]]; for (let i = 2; i < n.length; i += 6) { const [a, b, c, e, f, g] = n.slice(i, i + 6); for (let k = 1; k <= 24; k++) { const t = k / 24, r = 1 - t; o.push([r ** 3 * x + 3 * r * r * t * a + 3 * r * t * t * c + t ** 3 * f, r ** 3 * y + 3 * r * r * t * b + 3 * r * t * t * e + t ** 3 * g]); } [x, y] = [f, g]; } return o; };
const OUT = bez('M110 300 C95 220 150 140 240 118 C320 98 420 110 480 160 C530 200 540 260 520 300 C505 335 470 350 440 352 C420 380 380 392 340 386 C300 384 270 396 240 392 C190 392 150 370 128 340 C118 328 112 315 110 300');
const S = [['M332 100 C318 160 305 230 296 286', 3.4], ['M205 336 C240 312 270 300 296 290 C315 285 340 278 360 270 C390 262 430 250 470 232', 4.6], ['M292 128 C284 170 276 205 262 262', 1.8], ['M366 128 C358 170 352 205 342 246', 1.8], ['M246 366 C300 340 380 330 432 306 C455 296 470 288 482 276', 2.6], ['M176 176 C210 166 240 176 282 166', 2.0], ['M455 131 C462 150 466 170 466 190', 2.8]].map(([d, w]) => [bez(d), w]);
const seg = (px, py, L) => { let m = 1e9; for (let i = 0; i + 1 < L.length; i++) { const [ax, ay] = L[i], dx = L[i + 1][0] - ax, dy = L[i + 1][1] - ay, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); const x = px - ax - dx * k, y = py - ay - dy * k, s = x * x + y * y; if (s < m) m = s; } return Math.sqrt(m); };
const dedans = (px, py) => { let c = false; for (let i = 0, j = OUT.length - 1; i < OUT.length; j = i++) { const [xi, yi] = OUT[i], [xj, yj] = OUT[j]; if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c; } return c; };
const M = N * N, force = new Float32Array(M), bord = new Float32Array(M);
for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) { const x = X0 + i / E, y = X0 + j / E; let d = 99, f = 0; for (const [L, w] of S) { const e = seg(x, y, L); f = Math.max(f, Math.exp(-((e / w) ** 2))); } d = seg(x, y, OUT) * (dedans(x, y) ? 1 : -1); for (const k of [0, 1, N, N + 1]) { force[j * N + i + k] = f; bord[j * N + i + k] = d; } }
const flou1 = (a, b, r, pas, saut) => { const w = 1 / (2 * r + 1); for (let l = 0; l < N; l++) { const o = l * saut; let s = 0; for (let k = -r; k <= r; k++) s += a[o + Math.max(0, Math.min(N - 1, k)) * pas]; for (let k = 0; k < N; k++) { b[o + k * pas] = s * w; s += a[o + Math.min(N - 1, k + r + 1) * pas] - a[o + Math.max(0, k - r) * pas]; } } };
const T = new Float32Array(M); const flou = (a, s) => { let b = Float32Array.from(a); const r = Math.max(1, Math.round((Math.sqrt(4 * s * s + 1) - 1) / 2)); for (let k = 0; k < 3; k++) { flou1(b, T, r, 1, N); flou1(T, b, r, N, 1); } return b; };
let g = 7; const al = () => ((g = (g * 16807) % 2147483647) / 2147483647) - 0.5; let u = new Float32Array(M).map(al);
const lon = 19.5 * E; for (let k = 0; k < 26; k++) { const a = flou(u, lon * 0.17), b = flou(u, lon * 0.30); for (let i = 0; i < M; i++) { let v = Math.tanh((a[i] - b[i]) * 9 + 0.34); v -= force[i] * 1.15; u[i] = Math.max(-1.4, v); } }
// Méandres : aucun pli n'est droit dans un vrai cortex
const lisse = (s, a) => { const w = flou(new Float32Array(M).map(al), s); let m = 0; for (const x of w) m += x * x; m = Math.sqrt(m / M); return w.map((x) => (x / m) * a); };
const wx = lisse(9 * E, 4.6 * E), wy = lisse(9 * E, 4.6 * E), vx = lisse(3.6 * E, 1.5 * E), vy = lisse(3.6 * E, 1.5 * E), U = new Float32Array(M);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, q = Math.max(0, Math.min(1, bord[k] / 22)), x = Math.max(0, Math.min(N - 2, i + (wx[k] + vx[k]) * q)), y = Math.max(0, Math.min(N - 2, j + (wy[k] + vy[k]) * q)), a = Math.floor(x), b = Math.floor(y), fx = x - a, fy = y - b, o = b * N + a; U[k] = (u[o] * (1 - fx) + u[o + 1] * fx) * (1 - fy) + (u[o + N] * (1 - fx) + u[o + N + 1] * fx) * fy; }
u = U;
// Distance au creux le plus proche : des plis ronds, des sillons fins
const c = flou(u, 2), D = new Float32Array(M); for (let i = 0; i < M; i++) D[i] = c[i] < -0.90 || bord[i] < 0 ? 0 : 1e4;
for (let j = 1; j < N; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; D[k] = Math.min(D[k], D[k - 1] + 1, D[k - N] + 1, D[k - N - 1] + 1.414, D[k - N + 1] + 1.414); }
for (let j = N - 2; j >= 0; j--) for (let i = N - 2; i > 0; i--) { const k = j * N + i; D[k] = Math.min(D[k], D[k + 1] + 1, D[k + N] + 1, D[k + N + 1] + 1.414, D[k + N - 1] + 1.414); }
const h = flou(D.map((d) => { const t = Math.min(1, d / (6.4 * E)); return Math.sqrt(1 - (1 - t) ** 2); }), 1.7), ao = flou(h, 9);
const px = Buffer.alloc(M * 3); for (let i = 0; i < M; i++) { px[i * 3] = Math.round(255 * Math.min(1, h[i])); px[i * 3 + 1] = Math.round(255 * Math.min(1, ao[i])); px[i * 3 + 2] = Math.round(Math.max(0, Math.min(255, 128 + bord[i] * 4))); }
await sharp(px, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 90 }).toFile('public/textures/cortex.webp');
