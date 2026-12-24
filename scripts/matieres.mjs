// Télécharge des matières photographiées sur Poly Haven (domaine public, CC0) et les allège pour le site.
// Usage : node scripts/matieres.mjs id,id…   → public/textures/m/<id>.webp (couleur, ombres de creux comprises) et <id>-r.webp (R, V : relief ; B : rugosité)
// Le compteur de scripts/matieres.json interdit de dépasser 150 Mo téléchargés au total.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const PLAFOND = 150e6, JOURNAL = 'scripts/matieres.json', OUT = 'public/textures/m';
const j = existsSync(JOURNAL) ? JSON.parse(readFileSync(JOURNAL, 'utf8')) : { source: 'https://polyhaven.com', licence: 'CC0', octets: 0, matieres: [] };
mkdirSync(OUT, { recursive: true });
const prendre = async (u) => { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
await Promise.all(process.argv[2].split(',').map(async (id) => {
  if (existsSync(`${OUT}/${id}-r.webp`)) return;
  const f = await (await prendre(`https://api.polyhaven.com/files/${id}`)).json(), un = (...n) => n.map((k) => f[k]?.['1k']?.jpg).find(Boolean);
  const c = un('Diffuse', 'diff', 'col_01', 'coll1'), n = un('nor_gl'), arm = un('arm'), ao = arm ?? un('AO'), ru = arm ?? un('Rough');
  if (!c || !n || !ru) { console.log(id, 'cartes manquantes :', Object.keys(f).join(' ')); return; }
  const liste = [...new Set([c, n, ao, ru].filter(Boolean))], poids = liste.reduce((s, x) => s + x.size, 0);
  if (j.octets + poids > PLAFOND) { console.log(id, 'refusé : plafond de 150 Mo'); return; }
  j.octets += poids;
  const buf = new Map(await Promise.all(liste.map(async (x) => [x, Buffer.from(await (await prendre(x.url)).arrayBuffer())])));
  const brut = async (x) => (await sharp(buf.get(x)).resize(1024, 1024).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })).data;
  const [C, N, A, R] = await Promise.all([brut(c), brut(n), ao ? brut(ao) : null, brut(ru)]), P = 1024 * 1024, a = Buffer.alloc(P * 3), b = Buffer.alloc(P * 3);
  for (let i = 0; i < P * 3; i += 3) { const o = A ? 0.35 + 0.65 * A[i] / 255 : 1; a[i] = C[i] * o; a[i + 1] = C[i + 1] * o; a[i + 2] = C[i + 2] * o; b[i] = N[i]; b[i + 1] = N[i + 1]; b[i + 2] = arm ? R[i + 1] : R[i]; }
  const raw = { raw: { width: 1024, height: 1024, channels: 3 } };
  const s1 = await sharp(a, raw).webp({ quality: 70, smartSubsample: true }).toFile(`${OUT}/${id}.webp`), s2 = await sharp(b, raw).webp({ quality: 74, smartSubsample: true }).toFile(`${OUT}/${id}-r.webp`);
  j.matieres.push(id); console.log(id, (poids / 1e6).toFixed(1), 'Mo →', Math.round((s1.size + s2.size) / 1024), 'Ko');
}));
j.matieres = [...new Set(j.matieres)].sort(); writeFileSync(JOURNAL, JSON.stringify(j, null, 1)); console.log('Total téléchargé :', (j.octets / 1e6).toFixed(1), 'Mo sur 150');
