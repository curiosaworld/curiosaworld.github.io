import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fr } from './src/lib/fr.mjs';

/* Sous-dossier du site : « / » chez soi, « /nom-du-depot » sur GitHub Pages. */
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
const situer = (s) => (base ? s.replace(new RegExp(`(="|\\dw, |'|"u":"|&#34;|&quot;)/(?!/|${base.slice(1)}[/"'])(?=[a-z-]+[/.]|")`, 'g'), `$1${base}/`) : s);

/** Applique la typographie française (espaces insécables) au texte de chaque page générée, et place les liens internes sous l'adresse du site. */
const typoFr = () => ({
  name: 'curiosa-typo-fr',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const walk = async (d) => {
        for (const e of await readdir(d, { withFileTypes: true })) {
          const p = join(d, e.name);
          if (e.isDirectory()) await walk(p);
          else if (base && e.name === 'search.json') await writeFile(p, situer(await readFile(p, 'utf8')));
          else if (e.name.endsWith('.html')) {
            const html = await readFile(p, 'utf8');
            if (!/<html lang="fr"/.test(html)) { if (base) await writeFile(p, situer(html)); continue; }
            const out = html.replace(/(<(script|style)\b[\s\S]*?<\/\2>)|>([^<]+)</g, (m, block, _t, text) =>
              block ? block : `>${fr(text)}<`,
            );
            await writeFile(p, situer(out));
          }
        }
      };
      await walk(fileURLToPath(dir));
    },
  },
});

export default defineConfig({
  // Adresse publique du site, pour les liens canoniques, le plan du site et les aperçus de partage.
  // Netlify fournit URL ; sinon définir SITE_URL avant de construire.
  site: process.env.SITE_URL || process.env.URL || 'http://localhost:4322',
  base: base || '/',
  integrations: [mdx(), typoFr()],
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  vite: { worker: { format: 'es' } },
});
