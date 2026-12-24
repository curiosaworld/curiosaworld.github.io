/* Le T. rex animé : marche avec appui réel des pieds, respiration, regard, gueule. */
import type * as THREE from 'three';
import type { Creature, Modele } from './monde';
import { lisser } from './monde';
export interface Attitude { marche: number; gueule: number; regard: number; lever: number }
export const FOULEE = 3.3, CADENCE = 2.15;
export function animerTrex(c: Creature, m: Modele, t: number, a: Attitude, souffle = true) {
  const P = Object.fromEntries(m.os.map((o) => [o.nom, o.p])), o = c.os, ph = (t / CADENCE) % 1, k = a.marche, bal = Math.sin(ph * 2 * Math.PI);
  const haut = -0.07 + k * (0.045 * Math.cos(ph * 4 * Math.PI) - 0.03); o.bassin.position.y = c.repos.bassin.y + haut; o.bassin.rotation.set(k * 0.035 * bal, k * 0.05 * bal, 0);
  for (const [n, d, pose] of [['G', 0, -0.3], ['D', 0.5, 0.34]] as [string, number, number][]) {
    const H = P['cuisse' + n], K = P['tibia' + n], A = P['meta' + n], T = P['pied' + n], f = (ph + d) % 1, S = 0.6, app = f < S, q = app ? f / S : (f - S) / (1 - S), pas = FOULEE * S / 2;
    const mx = app ? -pas + 2 * pas * q : pas - 2 * pas * (q * q * (3 - 2 * q)), my = app ? 0.16 * lisser(0.78, 1, q) : 0.16 * (1 - q) ** 2 + 0.5 * Math.sin(Math.PI * q) ** 1.2, incl = app ? -0.62 * lisser(0.72, 1, q) : -0.62 * (1 - q) - 0.5 * Math.sin(Math.PI * q) + 0.16 * q;
    const tx = T[0] + pose * (1 - k) + mx * k, ty = T[1] + my * k, dm = (pose * 0.35) * (1 - k) + (app ? 0.34 - 0.75 * q : -0.41 + 0.75 * q - 0.5 * Math.sin(Math.PI * q)) * k;
    const vx = A[0] - T[0], vy = A[1] - T[1], C = Math.cos(dm), Si = Math.sin(dm), ax = tx + vx * C - vy * Si, ay = ty + vx * Si + vy * C, hx = H[0], hy = H[1] + haut;
    const L1 = Math.hypot(K[0] - H[0], K[1] - H[1]), L2 = Math.hypot(A[0] - K[0], A[1] - K[1]), dx = ax - hx, dy = ay - hy, D = Math.min(L1 + L2 - 0.004, Math.hypot(dx, dy)), g = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))));
    const a1 = g - al, kx = hx + Math.cos(a1) * L1, ky = hy + Math.sin(a1) * L1, a2 = Math.atan2(ay - ky, ax - kx), tour = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
    const r1 = tour(a1 - Math.atan2(K[1] - H[1], K[0] - H[0])), r2 = tour(a2 - Math.atan2(A[1] - K[1], A[0] - K[0])); o['cuisse' + n].rotation.z = r1; o['tibia' + n].rotation.z = r2 - r1; o['meta' + n].rotation.z = dm - r2; o['pied' + n].rotation.z = incl * k - dm;
  }
  const s = Math.sin(t * 1.35), s2 = Math.sin(t * 0.47), v = souffle ? 1 : 0; o.ventre.scale.set(1, 1 + 0.012 * s * v, 1 + 0.022 * s * v); o.poitrine.scale.set(1, 1 - 0.006 * s * v, 1 - 0.01 * s * v);
  o.ventre.rotation.y = -k * 0.05 * bal; o.poitrine.rotation.y = -k * 0.04 * bal; o.cou1.rotation.set(0, a.regard * 0.3 + 0.03 * s2, -a.lever * 0.35 - 0.012 * s + k * 0.02 * Math.cos(ph * 4 * Math.PI)); o.cou2.rotation.set(0, a.regard * 0.35 + 0.03 * s2, -a.lever * 0.25); o.tete.rotation.set(0.03 * Math.sin(t * 0.31), a.regard * 0.35 + 0.04 * Math.sin(t * 0.61), a.lever * 0.35 + 0.015 * s - a.gueule * 0.14);
  o.machoire.rotation.z = (a.gueule - 0.62) * 0.46 + 0.02 * s;
  for (let i = 1; i < 6; i++) o['queue' + i].rotation.set(0, (0.035 + 0.05 * k) * Math.sin(t * (k > 0.5 ? (2 * Math.PI) / CADENCE : 0.75) - i * 0.75) * (0.6 + i * 0.22), 0.008 * Math.sin(t * 0.9 - i));
  for (const [n, e] of [['G', 1], ['D', -1]] as [string, number][]) { o['bras' + n].rotation.z = 0.12 * Math.sin(t * 0.8 + e) + k * 0.1 * bal * e; o['avant' + n].rotation.z = 0.16 * Math.sin(t * 1.1 + e * 2); }
}
export const poser = (c: Creature, x: number, z: number, cap: number) => { (c.groupe as THREE.Group).position.set(x, 0, z); c.groupe.rotation.y = cap; };
