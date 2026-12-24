/* Le cœur, sculpté hors du fil principal : la page reste fluide pendant le calcul. */
import { bruit3, cone, ellipsoide, gonfle, lisse, mailler, pas, trace, tube, type Distance, type V3 } from './sculpture';

const poly = (d: string): [number, number][] => { const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number), s: V3[][] = []; let a: V3 = [n[0], n[1], 0]; for (let i = 2; i + 5 < n.length; i += 6) { const p: V3[] = [a, [n[i], n[i + 1], 0], [n[i + 2], n[i + 3], 0], [n[i + 4], n[i + 5], 0]]; s.push(p); a = p[3]; } return trace(s, 7).map((p) => [p[0], p[1]]); };
const RA = gonfle(poly('M200 238 C178 262 178 322 200 348 C222 366 258 360 270 332 C282 296 272 252 248 238 C233 228 212 228 200 238'), 42);
const RV = gonfle(poly('M222 385 C232 435 290 480 352 505 C350 460 338 410 330 372 C318 352 285 348 255 356 C238 362 226 372 222 385'), 40);
const LA = gonfle(poly('M352 240 C378 228 432 228 452 252 C466 274 458 306 434 316 C404 326 368 318 356 298 C346 280 342 254 352 240'), 42);
const LV = gonfle(poly('M366 342 C404 332 446 344 452 384 C458 438 432 492 404 522 C384 496 368 446 360 404 C356 378 354 352 366 342'), 40);
// Passages entre oreillettes et ventricules
const T1 = cone([238, 335, 0], [262, 392, 0], 15, 17), T2 = cone([402, 305, 0], [398, 362, 0], 16, 18);

const VG = cone([388, 338, -14], [408, 508, 2], 88, 40), VD = cone([238, 345, 18], [368, 488, 26], 66, 42), CONE = cone([300, 315, 34], [338, 268, 20], 44, 22);
const OD = ellipsoide([229, 288, -4], [59, 74, 56]), OG = ellipsoide([405, 270, -36], [64, 50, 54]), AD = ellipsoide([272, 232, 26], [34, 20, 22]), AG = ellipsoide([424, 232, 14], [30, 19, 22]);
const ventricules: Distance = (x, y, z) => lisse(lisse(lisse(VG(x, y, z), LV(x, y, z) - 21, 14), lisse(VD(x, y, z), RV(x, y, z * 0.7) - 14, 30), 13), CONE(x, y, z), 26);
const oreillettes: Distance = (x, y, z) => { const r = 1.8 * bruit3(x * 0.13, y * 0.13, z * 0.13); return Math.min(lisse(Math.min(OD(x, y, z), RA(x, y, z) - 7), AD(x, y, z) + r, 10), lisse(Math.min(OG(x, y, z), LA(x, y, z) - 7), AG(x, y, z) + r, 10)); };
let mx = NaN, my = NaN, mz = NaN, mv = 0;
const muscle: Distance = (x, y, z) => { if (x === mx && y === my && z === mz) return mv; mx = x; my = y; mz = z; return (mv = lisse(ventricules(x, y, z), oreillettes(x, y, z), 9) + 0.8 * bruit3(x * 0.045, y * 0.045, z * 0.045)); };

// Vaisseaux : [tracé, rayon, famille, plan de coupe de chaque bout]
type Vaisseau = { d: Distance; l: Distance | null; c: number; bouts: [V3, V3][] };
const V = (p: V3[][], r: number, c: number, bouts: [V3, V3][]): Vaisseau => { const t = trace(p); return { d: tube(t, r), l: r > 10 ? tube(t, r - 4.6) : null, c, bouts }; };
const vaisseaux = [
  V([[[205, 20, -12], [205, 110, -12], [208, 180, -10], [211, 250, -6]]], 17.5, 1, [[[205, 42, 0], [0, 1, 0]]]),
  V([[[200, 632, -20], [202, 540, -20], [204, 460, -26], [212, 340, -18]]], 18.5, 1, [[[200, 610, 0], [0, -1, 0]]]),
  V([[[298, 300, 2], [286, 200, 8], [296, 112, -4], [365, 96, -18]], [[365, 96, -18], [420, 86, -34], [450, 120, -58], [450, 175, -72]], [[450, 175, -72], [452, 320, -84], [454, 470, -78], [455, 640, -62]]], 17, 0, [[[455, 610, 0], [0, -1, 0]]]),
  V([[[340, 102, -10], [336, 80, -12], [331, 56, -12], [324, 14, -12]]], 7.4, 0, [[[328, 38, 0], [0.15, 1, 0]]]),
  V([[[372, 96, -20], [373, 74, -20], [374, 50, -20], [375, 8, -20]]], 7.2, 0, [[[374, 32, 0], [0, 1, 0]]]),
  V([[[402, 100, -28], [408, 80, -28], [414, 60, -28], [428, 14, -28]]], 7.2, 0, [[[420, 40, 0], [-0.26, 1, 0]]]),
  V([[[336, 300, 30], [340, 262, 30], [345, 220, 16], [344, 188, -8]]], 17.5, 1, []),
  V([[[344, 188, -8], [400, 180, -22], [470, 180, -26], [560, 187, -26]]], 12, 1, [[[540, 186, 0], [-1, 0, 0]]]),
  V([[[344, 188, -8], [300, 182, -44], [220, 182, -46], [115, 182, -40]]], 12, 1, [[[136, 182, 0], [1, 0, 0]]]),
  V([[[592, 249, -44], [530, 251, -44], [486, 256, -42], [440, 264, -38]]], 9, 0, [[[571, 250, 0], [-1, 0, 0]]]),
  V([[[592, 299, -44], [530, 297, -44], [490, 292, -42], [440, 286, -38]]], 9, 0, [[[571, 298, 0], [-1, 0, 0]]]),
];
const plan = (x: number, y: number, z: number, [p, n]: [V3, V3]) => (p[0] - x) * n[0] + (p[1] - y) * n[1] + (p[2] - z) * n[2];
let quel = 0, bout = 99;
const tuyaux: Distance = (x, y, z) => { let m = Infinity; for (const v of vaisseaux) { let d = v.d(x, y, z); if (d > m) continue; if (d < 14) { for (const b of v.bouts) d = Math.max(d, plan(x, y, z, b)); if (v.l) d = Math.max(d, -v.l(x, y, z)); } if (d < m) { m = d; quel = v.c; bout = 99; for (const b of v.bouts) bout = Math.min(bout, Math.abs(plan(x, y, z, b))); } } return m; };
const creux: Distance = (x, y, z) => { const r = z < -3 ? 2.6 * bruit3(x * 0.11, y * 0.055, z * 0.12) * pas(-3, -10, z) : 0; return Math.min(lisse(Math.min(RA(x, y, z), RV(x, y, z) + r), T1(x, y, z), 9), lisse(Math.min(LA(x, y, z), LV(x, y, z) + r), T2(x, y, z), 9)); };
// Valves et muscles papillaires
const feuillet = (a: V3, b: V3, e: number, l: number): Distance => { const c = cone(a, b, e, e * 0.75); return (x, y, z) => Math.max(c(x, y, 0), Math.abs(z + l) - l); };
const valves = [feuillet([225, 352, 0], [246, 378, 0], 2.6, 15), feuillet([274, 354, 0], [252, 378, 0], 2.6, 15), feuillet([381, 320, 0], [398, 344, 0], 2.6, 15), feuillet([421, 320, 0], [403, 344, 0], 2.6, 15)];
const valve: Distance = (x, y, z) => Math.min(...valves.map((v) => v(x, y, z)));
const piliers = [cone([276, 452, -9], [262, 418, -7], 8, 4.5), cone([398, 502, -8], [385, 436, -7], 8, 4.5), cone([436, 470, -9], [420, 420, -7], 8, 4.5)];
const pilier: Distance = (x, y, z) => Math.min(...piliers.map((v) => v(x, y, z)));
const coupeZ = (y: number) => 62 * pas(238, 212, y);

const entier: Distance = (x, y, z) => lisse(muscle(x, y, z), tuyaux(x, y, z), 5);
const ouvert: Distance = (x, y, z) => { const m = lisse(Math.max(muscle(x, y, z), -creux(x, y, z)), pilier(x, y, z), 4); return Math.min(Math.max(m, z), Math.max(tuyaux(x, y, z), z - coupeZ(y)), valve(x, y, z)); };

const mel = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ROUGE: V3 = [0.30, 0.036, 0.030], SOMBRE: V3 = [0.165, 0.020, 0.022], GRAS: V3 = [0.72, 0.47, 0.19], ARTERE: V3 = [0.40, 0.060, 0.046], VEINE: V3 = [0.095, 0.115, 0.215], CHAIR: V3 = [0.42, 0.070, 0.058], NACRE: V3 = [0.78, 0.60, 0.47];
const dehors = (x: number, y: number, z: number): [number, number, number, number] => {
  const m = muscle(x, y, z), t = tuyaux(x, y, z), b = bruit3(x * 0.055, y * 0.055, z * 0.055), c = bruit3(x * 0.17, y * 0.17, z * 0.17);
  let k = mel(ROUGE, SOMBRE, pas(-0.5, 0.7, b)); const vg = VG(x, y, z), vd = Math.min(VD(x, y, z), CONE(x, y, z)), or = oreillettes(x, y, z);
  // La graisse suit les sillons, là où passent les coronaires
  const s1 = pas(13, 4, Math.abs(vg - vd) + Math.max(0, -m) + b * 7 + c * 7) * pas(-28, 0, z), s2 = pas(14, 4, Math.abs(ventricules(x, y, z) - or) + b * 7 + c * 7);
  k = mel(k, SOMBRE, pas(6, -4, or - ventricules(x, y, z)) * 0.7); k = mel(k, GRAS, Math.min(1, Math.max(s1 * 0.92, s2)));
  const g = pas(-4, 4, m - t); k = mel(k, bout < 1.6 && t < 1 ? [0.10, 0.012, 0.012] : mel(GRAS, quel ? VEINE : ARTERE, pas(1, 12, m + c * 5)), g); return [k[0], k[1], k[2], 1 - pas(6, 46, m) * 0.92];
};
const dedans = (x: number, y: number, z: number, n: V3): [number, number, number, number] => {
  const c = creux(x, y, z), bat = dehors(x, y, z); let k: V3 = [bat[0], bat[1], bat[2]]; const b = bruit3(x * 0.09, y * 0.09, z * 0.09);
  if (valve(x, y, z) < 1.2) return [...NACRE, 1] as [number, number, number, number];
  if (n[2] > 0.8 && z > -2.2 && c > 0.6 && muscle(x, y, z) < 2) { const f = bruit3(x * 0.06 + y * 0.05, (y - x * 0.4) * 0.32, 0); k = mel(CHAIR, [0.27, 0.036, 0.034], pas(-0.6, 0.6, f + b * 0.4)); k = mel(k, GRAS, pas(-4.5, -1.2, muscle(x, y, z)) * 0.85); }
  else if (c < 4 && muscle(x, y, z) < 1) { const droit = Math.min(RA(x, y, z), RV(x, y, z)) < Math.min(LA(x, y, z), LV(x, y, z)); k = mel(droit ? [0.21, 0.055, 0.105] : [0.44, 0.060, 0.045], NACRE, 0.10 + 0.12 * b); if (pilier(x, y, z) < 2) k = mel(k, CHAIR, 0.6); }
  return [k[0], k[1], k[2], bat[3]];
};

self.onmessage = (e: MessageEvent<{ pas: number; ouvert: boolean }>) => {
  const debut = performance.now();
  const boite: [V3, V3] = [[122, 26, -108], [584, 622, 104]];
  const s = e.data.ouvert ? mailler(ouvert, boite, e.data.pas, dedans) : mailler(entier, boite, e.data.pas, (x, y, z) => dehors(x, y, z));
  // Les coronaires sont posées à la surface du muscle : on y descend depuis l'avant.
  const pose = (d: V3[][], z0: number) => trace(d.map((s) => s.map((p) => [p[0], p[1], 0] as V3)), 16).map(([x, y]) => { let z = 104; while (z > -60 && muscle(x, y, z) > z0) z -= Math.max(0.4, muscle(x, y, z) * 0.6); return [x - 300, 320 - y, z] as V3; });
  const c = (s: string) => { const n = s.split(' ').map(Number), o: V3[][] = []; for (let i = 0; i + 7 < n.length; i += 6) o.push([[n[i], n[i + 1], 0], [n[i + 2], n[i + 3], 0], [n[i + 4], n[i + 5], 0], [n[i + 6], n[i + 7], 0]]); return o; };
  const arteres: [string, number, number][] = [['306 276 292 300 268 318 246 326 212 336 194 332 184 344', 4.2, 2], ['262 322 262 350 236 372 232 402 230 420 236 436 244 448', 2.6, 1.2], ['340 268 352 300 350 330 344 356 336 396 352 446 392 520', 4.4, 1.6], ['346 350 372 366 398 372 424 410 430 426 434 440 434 462', 3, 1.1], ['342 398 366 416 388 424 408 462 414 476 416 488 416 500', 2.6, 1], ['344 372 318 384 300 392 282 418', 2.2, 1], ['352 290 390 302 428 302 450 326 458 350 462 380 456 410', 3.4, 1.3]];
  const veines: [string, number, number][] = [['352 296 362 326 360 346 354 372 348 408 364 452 400 516', 3.4, 1.4], ['358 372 384 380 410 390 436 430', 2.4, 1], ['240 334 250 362 250 392 268 430', 2.4, 1]];
  const vx = e.data.ouvert ? [] : [...arteres.map(([d, r, f]) => ({ p: pose(c(d), 0.4), r, f, v: 0 })), ...veines.map(([d, r, f]) => ({ p: pose(c(d), 0), r, f, v: 1 }))];
  (self as unknown as Worker).postMessage({ s, vx, ms: performance.now() - debut }, Object.values(s).map((t: Float32Array) => t.buffer));
};
