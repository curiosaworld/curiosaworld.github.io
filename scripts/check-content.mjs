// Vérifie la cohérence de chaque sujet : lexique, schéma explorable, illustration, étapes.
import fs from 'node:fs';
import yaml from 'yaml';
let errors = 0;
const err = (f, m) => { errors++; console.log(`✗ ${f} : ${m}`); };
const ids = fs.readdirSync('src/content/sujets').map((f) => f.replace('.mdx', ''));
for (const dossier of ['sujets', 'sujets-en']) for (const id of ids) {
  const t = fs.readFileSync(`src/content/${dossier}/${id}.mdx`, 'utf8');
  const [, fm, ...rest] = t.split(/^---$/m);
  const data = yaml.parse(fm), body = rest.join('---');
  const illuPath = `src/illustrations/${id}.astro`;
  if (!fs.existsSync(illuPath)) { err(id, 'illustration manquante'); continue; }
  const illu = fs.readFileSync(illuPath, 'utf8');
  for (const [, k] of body.matchAll(/<T k="([^"]+)"/g)) if (!data.lexique?.[k]) err(id, `terme inconnu « ${k} »`);
  const used = new Set([...body.matchAll(/<T k="([^"]+)"/g)].map((m) => m[1]));
  for (const k of Object.keys(data.lexique ?? {})) if (!used.has(k)) console.log(`  · ${id} : terme du lexique jamais souligné « ${k} »`);
  const parts = new Set([...illu.matchAll(/data-part="([^"]+)"/g)].map((m) => m[1]));
  if (/data-part=\{/.test(illu)) for (const m of illu.matchAll(/(?:id|part): '([^']+)'/g)) parts.add(m[1]);
  for (const p of data.explorer.parties) if (!parts.has(p.id)) err(id, `partie du schéma absente du dessin « ${p.id} »`);
  const steps = [...body.matchAll(/etape=\{(\d+)\}/g)].map((m) => +m[1]);
  const sections = [...body.matchAll(/<Section\b/g)].length;
  if (steps.length !== sections) err(id, `${sections - steps.length} section(s) sans étape`);
  for (const f of data.fil) if (!ids.includes(f.vers)) err(id, `fil vers un sujet inconnu « ${f.vers} »`);
  const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  console.log(`✓ ${dossier}/${id} — ${sections} sections, ${data.explorer.parties.length} parties, ${Object.keys(data.lexique).length} termes, ~${words} mots`);
}
console.log(errors ? `\n${errors} erreur(s)` : '\nAucune erreur.');
process.exit(errors ? 1 : 0);
