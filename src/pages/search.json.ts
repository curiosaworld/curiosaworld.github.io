import { lien, traduire } from '../lib/langue.mjs';
import { THEMES, themeById } from '../data/themes';
import { getSujets, urlOf, sectionTitles, slugify, type Langue } from '../lib/sujets';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const GET = () => recherche('en');

export async function recherche(langue: Langue) {
  const sujets = await getSujets(langue);
  const T = (s: string) => (langue === 'fr' ? s : traduire(s));
  const items: { k: string; t: string; s: string; u: string; x: string }[] = [];
  const add = (k: string, t: string, s: string, u: string, extra = '') => items.push({ k, t, s, u, x: norm(`${t} ${s} ${extra}`) });

  add('Outil', T('Comparateur d’échelles'), T('Les tailles réelles, d’un virus à l’orbite de Neptune'), lien('/echelles/', langue), 'taille grandeur size');
  add('Outil', T('La grande frise'), T('Toutes les dates sur une seule ligne du temps'), lien('/frise/', langue), 'chronologie histoire dates chronology history');
  add('Outil', T('La carte des liens'), T('La constellation des fils de curiosité'), lien('/liens/', langue), 'constellation relations map');
  add('Outil', T('Toutes les planches'), T('L’index illustré, avec vos lectures et vos marque-pages'), lien('/planches/', langue), 'liste index favoris marque-page list favorites bookmarks');
  add('Outil', T('Le lexique'), T('Tous les mots expliqués'), lien('/lexique/', langue), 'glossaire definition dictionnaire vocabulaire dictionary');
  add('Outil', T('Mode d’emploi'), T('Lire, se repérer, raccourcis, accessibilité, vie privée'), lien('/a-propos/', langue), 'aide a propos accessibilite clavier confidentialite help about keyboard');
  for (const t of THEMES) add('Thème', T(t.nom), T(t.devise), lien(`/${t.id}/`, langue), T(t.intro));
  for (const s of sujets) {
    const th = themeById(s.data.theme);
    add('Sujet', s.data.titre, `${th.num} · ${T(th.court)} — ${s.data.accroche}`, urlOf(s));
    for (const titre of sectionTitles(s.body ?? '')) add('Section', titre, s.data.titre, `${urlOf(s)}#${slugify(titre)}`);
    for (const [, v] of Object.entries(s.data.lexique)) add('Lexique', v.mot, v.def, urlOf(s));
    for (const p of s.data.explorer.parties) add('Schéma', p.nom, `${s.data.titre} — ${p.texte}`, `${urlOf(s)}#explore-h`);
  }
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
