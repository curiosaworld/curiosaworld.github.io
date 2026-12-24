/**
 * Les deux langues du livre. L'anglais ouvre le site (à la racine), le français vit sous /fr/.
 * Les vues (src/vues) et les illustrations sont écrites une seule fois, en français :
 * src/middleware.ts passe chaque page anglaise dans `traduirePage`, avec les phrases de src/i18n/en.json.
 * Les récits, eux, ont leur propre fichier : src/content/sujets (français) et src/content/sujets-en (anglais).
 */
import EN from '../i18n/en.json' with { type: 'json' };

/** Adresses : segment français → segment anglais. */
export const CHEMINS = {
  espace: 'space', corps: 'body', histoire: 'history', terre: 'earth', oceans: 'oceans', chimie: 'chemistry', inventions: 'inventions',
  volcans: 'volcanoes', lumiere: 'light', vivant: 'invisible-life', meteo: 'weather', 'et-si': 'what-if',
  planches: 'plates', echelles: 'scales', frise: 'timeline', liens: 'links', lexique: 'glossary', 'a-propos': 'guide',
  abysses: 'the-abyss', 'arc-en-ciel': 'rainbow', 'baleine-bleue': 'blue-whale', bouchee: 'digestion', cellule: 'cell', cerveau: 'brain',
  'ciel-bleu': 'blue-sky', coeur: 'heart', courants: 'ocean-currents', 'course-espace': 'space-race', 'effet-serre': 'greenhouse-effect',
  electricite: 'electricity', extinction: 'dinosaur-extinction', feu: 'fire', 'feux-artifice': 'fireworks', imprimerie: 'printing-press',
  internet: 'internet', 'lune-disparue': 'if-the-moon-vanished', lune: 'moon', microbiote: 'gut-microbiome', nuages: 'clouds',
  'oeil-couleurs': 'color-vision', 'oiseaux-dinosaures': 'birds-are-dinosaurs', orage: 'thunderstorm', pain: 'bread', pompei: 'pompeii',
  pyramides: 'pyramids', roue: 'wheel', 'systeme-solaire': 'solar-system', tectonique: 'plate-tectonics', tyrannosaure: 'tyrannosaurus',
  'vie-etoile': 'life-of-a-star', virus: 'viruses', volcan: 'volcano',
};
const RETOUR = Object.fromEntries(Object.entries(CHEMINS).map(([f, e]) => [e, f]));
const segments = (p, table) => p.replace(/[^/]+/g, (s) => table[s] ?? s);

/** Adresse d'une page, écrite avec les mots français (« /espace/lune/ »), dans la langue voulue. */
export const lien = (chemin, langue) => (langue === 'fr' ? `/fr${chemin}` : segments(chemin, CHEMINS));

const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');
/** Chemin d'une page sans le sous-dossier du site. */
export const cheminDe = (url) => (base && url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname) || '/';
export const langueDe = (url) => (/^\/fr(\/|$)/.test(cheminDe(url)) ? 'fr' : 'en');
/** La même page dans l'autre langue. */
export const autreLangue = (url) => {
  const c = cheminDe(url);
  return langueDe(url) === 'fr' ? segments(c.replace(/^\/fr/, '') || '/', CHEMINS) : `/fr${segments(c, RETOUR)}`;
};

const cle = (s) => s.replace(/[\s\u00a0\u202f\u2002]+/g, ' ').trim();
/** Une phrase française de l'interface → l'anglais (ou la phrase telle quelle si elle est déjà anglaise). */
export function traduire(texte) {
  const k = cle(texte);
  if (!k) return texte;
  if (EN[k] !== undefined) return EN[k];
  let m;
  if ((m = k.match(/^(.+) · CURIOSA$/))) return `${traduire(m[1])} · CURIOSA`;
  if ((m = k.match(/^(← )?([IVX]+) · (.+?)( →)?$/))) return `${m[1] ?? ''}${m[2]} · ${traduire(m[3])}${m[4] ?? ''}`;
  if ((m = k.match(/^Planche (\d+) sur (\d+)$/))) return `Plate ${m[1]} of ${m[2]}`;
  if ((m = k.match(/^Planche (\d+)$/))) return `Plate ${m[1]}`;
  if ((m = k.match(/^Planche (suivante|précédente) · (.+)$/))) return `${m[1] === 'suivante' ? 'Next' : 'Previous'} plate · ${traduire(m[2])}`;
  if ((m = k.match(/^Chapitre ([IVX]+)$/))) return `Chapter ${m[1]}`;
  if ((m = k.match(/^Lire « (.+) » →$/))) return `Read “${m[1]}” →`;
  if ((m = k.match(/^(.+?) · (.+) →$/)) && EN[m[1]]) return `${EN[m[1]]} · ${m[2]} →`;
  if ((m = k.match(/^Illustration : (.+)$/))) return `Illustration: ${m[1] === 'le même dessin, dont chaque partie est nommée dans la liste qui suit.' ? 'the same drawing, with every part named in the list that follows.' : m[1]}`;
  if ((m = k.match(/^(\d+) mots$/))) return `${m[1]} words`;
  if ((m = k.match(/^(\d+) mots expliqués simplement, avec les planches où les retrouver\.$/))) return `${m[1]} words explained simply, with the plates where you will find them.`;
  if ((m = k.match(/^(\d+) planches$/))) return `${m[1]} plates`;
  if ((m = k.match(/^(\d+) dates venues de (\d+) planches, (.+)$/))) return `${m[1]} dates from ${m[2]} plates, arranged on a single line. The distances are not to scale: deep time would crush everything else.`;
  return / :/.test(k) ? k.replace(/ :/g, ':') : texte;
}

const lireHtml = (s) => s.replace(/&#39;/g, "'").replace(/&quot;|&#34;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;|&#160;|&ensp;/g, ' ').replace(/&amp;/g, '&');
const ecrireHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const segmentsHtml = /(<(script|style)\b[\s\S]*?<\/\2>|<!--[\s\S]*?-->)|(<[^>]+>)|([^<]+)/g;
const lienFr = /(\shref=")(\/(?!fr\/|\/)(?:[a-z-]+\/)*)(#[^"]*)?(?=")/g;

/** Traduit une page complète : textes, libellés lus par les lecteurs d'écran, liens. En français, seuls les liens changent. */
export function traduirePage(html, langue) {
  return html.replace(segmentsHtml, (tout, bloc, _n, balise, texte) => {
    if (bloc) return bloc;
    if (balise) {
      let b = balise.replace(lienFr, (m, a, chemin, ancre = '') => (/hreflang/.test(balise) ? m : `${a}${lien(chemin, langue)}${ancre}`));
      if (langue === 'en') b = b.replace(/(\s(?:aria-label|title|placeholder|label|data-theme-name|content)=")([^"]*)(?=")/g, (m, a, v) => {
        const lu = lireHtml(v), tr = traduire(lu);
        return tr === lu ? m : a + ecrireHtml(tr);
      });
      return b;
    }
    if (langue === 'fr' || !/[A-Za-zÀ-ÿ]/.test(texte)) return tout;
    const lu = lireHtml(texte), tr = traduire(lu);
    return tr === lu ? tout : texte.match(/^(?:\s|&(?:ensp|nbsp|#160);)*/)[0] + ecrireHtml(tr) + texte.match(/(?:\s|&(?:ensp|nbsp|#160);)*$/)[0];
  });
}
