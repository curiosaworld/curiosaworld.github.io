import { THEMES, themeById } from '../data/themes';
import { getSujets, urlOf, sectionTitles, slugify } from '../lib/sujets';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export async function GET() {
  const sujets = await getSujets();
  const items: { k: string; t: string; s: string; u: string; x: string }[] = [];
  const add = (k: string, t: string, s: string, u: string, extra = '') => items.push({ k, t, s, u, x: norm(`${t} ${s} ${extra}`) });

  add('Outil', 'Comparateur d’échelles', 'Les tailles réelles, d’un virus à l’orbite de Neptune', '/echelles/', 'taille grandeur');
  add('Outil', 'La grande frise', 'Toutes les dates sur une seule ligne du temps', '/frise/', 'chronologie histoire dates');
  add('Outil', 'La carte des liens', 'La constellation des fils de curiosité', '/liens/', 'constellation relations');
  add('Outil', 'Toutes les planches', 'L’index illustré, avec vos lectures et vos marque-pages', '/planches/', 'liste index favoris marque-page');
  add('Outil', 'Le lexique', 'Tous les mots expliqués', '/lexique/', 'glossaire definition dictionnaire vocabulaire');
  add('Outil', 'Mode d’emploi', 'Lire, se repérer, raccourcis, accessibilité, vie privée', '/a-propos/', 'aide a propos accessibilite clavier confidentialite');
  for (const t of THEMES) add('Thème', t.nom, t.devise, `/${t.id}/`, t.intro);
  for (const s of sujets) {
    const th = themeById(s.data.theme);
    add('Sujet', s.data.titre, `${th.num} · ${th.court} — ${s.data.accroche}`, urlOf(s));
    for (const titre of sectionTitles(s.body ?? '')) add('Section', titre, s.data.titre, `${urlOf(s)}#${slugify(titre)}`);
    for (const [, v] of Object.entries(s.data.lexique)) add('Lexique', v.mot, v.def, urlOf(s));
    for (const p of s.data.explorer.parties) add('Schéma', p.nom, `${s.data.titre} — ${p.texte}`, `${urlOf(s)}#explore-h`);
  }
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
