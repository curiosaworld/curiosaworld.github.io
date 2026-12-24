// Met entre guillemets les valeurs de frontmatter qui contiennent « : » (sinon YAML les lit comme des clés).
import fs from 'node:fs';
import yaml from 'yaml';
const dir = 'src/content/sujets';
for (const f of fs.readdirSync(dir)) {
  const p = `${dir}/${f}`;
  const t = fs.readFileSync(p, 'utf8');
  const [, fm, ...rest] = t.split(/^---$/m);
  const lines = fm.split('\n').map((l) => {
    const m = /^(\s*(?:- )?[\w-]+: )(.*)$/.exec(l);
    if (!m) return l;
    const v = m[2];
    if (!v || /^["'[{|>]/.test(v) || !/: |#/.test(v)) return l;
    return m[1] + JSON.stringify(v);
  });
  const nfm = lines.join('\n');
  try { yaml.parse(nfm); } catch (e) { console.log('STILL BROKEN', f, e.message.split('\n')[0]); }
  if (nfm !== fm) { fs.writeFileSync(p, ['', nfm, ...rest].join('---')); console.log('fixed', f); }
}
