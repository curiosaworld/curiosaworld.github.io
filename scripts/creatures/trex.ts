import { Maille, bruit3, cone, oeuf, fondre, creuser, deux, pas, mix, mixV, abs, sin, exp, PI, nrm, type V3 } from './atelier.ts';
import { B, G, H, J, P, bas, gorge, haut, joues, os } from './trex-forme.ts';
/** Creux de la bouche : un palais voûté au-dessus, un plancher au-dessous. */
const gueule = cone([-3.98, 3.98, 0], [-5.1, 3.83, 0], 0.17, 0.1, 1.0);
const langue = cone([-3.95, 3.86, 0], [-4.62, 3.73, 0], 0.095, 0.055, 1.3);
const orbites = [1, -1].map((s) => oeuf([-4.17, 4.39, s * 0.29], [0.1, 0.075, 0.085])), narines = [1, -1].map((s) => oeuf([-5.12, 4.19, s * 0.1], [0.042, 0.022, 0.03], 0.4)), oreilles = [1, -1].map((s) => oeuf([-3.72, 4.28, s * 0.36], [0.035, 0.06, 0.06]));
const fosses = [1, -1].map((s) => oeuf([-4.52, 4.27, s * 0.29], [0.2, 0.095, 0.075], 0.12)), tempes = [1, -1].map((s) => oeuf([-3.86, 4.36, s * 0.39], [0.12, 0.09, 0.07], 0.4));
const plis = (x: number, y: number, z: number) => 0.012 * bruit3(x * 2.1, y * 2.1, z * 2.1);
const tete = (x: number, y: number, z: number) => {
  let h = H(x, y, z), b = B(x, y, z); for (const o of fosses) h = creuser(h, o(x, y, z), 0.07); for (const o of tempes) h = creuser(h, o(x, y, z), 0.08);
  let d = Math.min(h, b); d = creuser(d, gueule(x, y, z), 0.03); d = fondre(d, J(x, y, z), 0.05); d = fondre(d, langue(x, y, z), 0.02);
  for (const o of orbites) d = creuser(d, o(x, y, z), 0.025); for (const o of narines) d = creuser(d, o(x, y, z), 0.02); for (const o of oreilles) d = creuser(d, o(x, y, z), 0.02);
  // Museau noueux
  return d - 0.010 * Math.max(0, bruit3(x * 11, y * 11, z * 11)) * pas(4.15, 4.4, y) * pas(-3.9, -4.3, x);
};
const corps = (x: number, y: number, z: number, d: number) => {
  // Côtes devinées, plis du cou, de l'aine et du ventre, crête dorsale
  const cote = 0.017 * sin(x * 17 + (y - 3) * 5) * pas(0.62, 0.42, abs(y - 3.15)) * pas(-2.5, -2.0, x) * pas(-0.2, -0.7, x), cou = 0.016 * sin((x + y * 0.8) * 19) * pas(-2.2, -2.6, x) * pas(3.9, 3.3, y - (x + 2.4) * -0.5) * pas(-3.85, -3.35, x);
  return d + cote + cou + plis(x, y, z) + 0.009 * bruit3(x * 7, y * 7, z * 7) + 0.02 * bruit3(x * 1.4 + 3, y * 2.4, z * 2);
};
const peau = (p: V3, n: V3, osn: string): [number, number, number, number] => {
  const [x, y, z] = p, dos: V3 = [0.235, 0.205, 0.155], flanc: V3 = [0.46, 0.385, 0.27], ventre: V3 = [0.72, 0.635, 0.49];
  const b = bruit3(x * 1.7, y * 1.7, z * 1.7 + 4) * 0.5 + bruit3(x * 4.3, y * 4.3, z * 4.3) * 0.28;
  let c = mixV(ventre, flanc, pas(-0.75, 0.1, n[1] + b * 0.4)); c = mixV(c, dos, pas(0.0, 0.85, n[1] + b * 0.7 + (y - 3.4) * 0.35));
  // Bandes sombres irrégulières sur le dos, les flancs et la queue
  const ray = sin(x * 5.2 + bruit3(x * 0.9, y * 1.3, z) * 2.6 + y * 1.2), r = pas(0.15, 0.75, ray) * pas(2.75, 3.6, y + b * 0.3) * pas(-4.4, -3.0, x) * 0.62; c = mixV(c, [0.13, 0.115, 0.095], r);
  if (/pied|meta|avant/.test(osn)) c = mixV(c, [0.25, 0.215, 0.165], 0.6);
  if (x < -3.6) { c = mixV(c, [0.33, 0.265, 0.185], 0.55 * pas(3.75, 4.1, y)); c = mixV(c, [0.40, 0.14, 0.075], 0.5 * pas(4.40, 4.56, y + b * 0.05) * pas(0.02, 0.2, abs(z))); }
  return [c[0], c[1], c[2], 0];
};
const chair = (p: V3, n: V3, osn: string): [number, number, number, number] => {
  const [x, y, z] = p, dedans = gueule(x, y, z); if (langue(x, y, z) < 0.012 && y < 3.98) return [0.62, 0.27, 0.25, 3];
  if (dedans < 0.02 && x < -3.86) return [...mixV([0.52, 0.2, 0.185], [0.2, 0.06, 0.06], pas(-4.5, -3.95, x)), 3] as [number, number, number, number];
  for (const o of orbites) if (o(x, y, z) < 0.016) return [0.1, 0.08, 0.06, 0]; for (const o of [...narines, ...oreilles]) if (o(x, y, z) < 0.01) return [0.09, 0.07, 0.06, 0];
  return peau(p, n, osn);
};
const m = new Maille(os), t0 = Date.now(), COU = -3.42;
m.sculpter([...P, ...gorge, { os: 'tete', d: oeuf([-3.95, 4.3, 0], [0.44, 0.33, 0.36]), k: 0.2 }], { pas: 0.042, boite: [[-3.75, -0.05, -1.1], [7.1, 4.8, 1.1]], coupe: (x) => COU - x, finir: (d, x, y, z) => corps(x, y, z, d), couleur: peau, etal: 0.09 });
m.sculpter([...haut, ...bas, ...gorge, ...joues, ...P.filter((p) => p.os === 'cou2')], { pas: 0.0165, boite: [[-5.32, 3.3, -0.62], [-3.36, 4.75, 0.62]], coupe: (x) => x - COU, etal: 0.035, couleur: chair,
  finir: (d, x, y, z) => { const t = tete(x, y, z), g = G(x, y, z); return corps(x, y, z, fondre(t, Math.max(g, gueule(x, y, z) < 0.03 && x < -3.75 ? 0.05 : g), 0.12)); } });
// Dents : inégales, recourbées vers l'arrière
const ivoire: V3 = [0.8, 0.72, 0.54], bout: V3 = [0.93, 0.89, 0.78];
for (const s of [1, -1]) {
  for (let i = 0; i < 14; i++) { const t = i / 13, x = mix(-5.13, -4.22, t), z = s * mix(0.05, 0.25, t ** 1.05), y = mix(3.985, 3.985, t) - 0.012 * sin(t * PI), l = (0.075 + 0.075 * sin(Math.min(1, t * 1.5) * PI * 0.72)) * (0.72 + 0.42 * abs(sin(i * 2.4))); m.pointe([x, y + 0.03, z], [x - 0.004, y - l * 0.6, z * 1.02], [x + l * 0.3, y - l, z * 0.99], 0.021 + l * 0.055, 'tete', ivoire, 0.78, 8, 1, bout); }
  for (let i = 0; i < 12; i++) { const t = i / 11, x = mix(-4.96, -4.2, t), z = s * mix(0.036, 0.205, t), y = mix(3.655, 3.865, t), l = (0.06 + 0.055 * sin(Math.min(1, t * 1.6) * PI * 0.75)) * (0.75 + 0.38 * abs(sin(i * 1.9 + 1))); m.pointe([x, y - 0.03, z], [x - 0.006, y + l * 0.6, z], [x + l * 0.28, y + l, z * 1.0], 0.019 + l * 0.05, 'machoire', ivoire, 0.78, 8, 1, bout); }
  // Œil : iris doré, pupille ronde, tourné vers l'avant
  const axe = nrm([-0.72, 0.02, s * 0.7]); m.boule([-4.165, 4.392, s * 0.247], 0.066, 'tete', (n) => { const c = n[0] * axe[0] + n[1] * axe[1] + n[2] * axe[2]; return c > 0.95 ? [0.02, 0.015, 0.01] : c > 0.72 ? mixV([0.2, 0.09, 0.02], [0.52, 0.31, 0.07], pas(0.72, 0.93, c)) : [0.09, 0.06, 0.04]; }, 2, 36);
  const g: V3 = [0.13, 0.11, 0.09], n = s > 0 ? 'G' : 'D';
  for (const [x, y, z, l] of [[-0.76, 0.1, 0.5, 0.2], [-0.56, 0.09, 0.8, 0.16], [-0.6, 0.09, 0.24, 0.17], [0.21, 0.14, 0.3, 0.08]]) m.pointe([x + 0.05, y, s * z], [x - l * 0.6, y + 0.035, s * z], [x - l, 0.0, s * z], l * 0.3, 'pied' + n, g, 0.8, 8);
  for (const [x, y, z] of [[-2.39, 2.13, 0.5], [-2.355, 2.08, 0.42]]) m.pointe([x + 0.02, y + 0.02, s * z], [x - 0.09, y - 0.02, s * z], [x - 0.07, y - 0.12, s * z], 0.026, 'avant' + n, g, 0.7, 8);
}
m.ecrire('trex'); console.log(Date.now() - t0, 'ms');
void exp;
