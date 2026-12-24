/** Textes affichés par les scripts : L('français', 'anglais'). */
export const enFrancais = document.documentElement.lang === 'fr';
export const L = (fr: string, en: string) => (enFrancais ? fr : en);
/** Dossier de la langue, à la suite de l'adresse du site. */
export const dossier = `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}${enFrancais ? 'fr/' : ''}`;
/** Adresse interne (« /space/moon/ ») placée sous l'adresse du site ; sans effet si c'est déjà fait. */
const racine = import.meta.env.BASE_URL.replace(/\/$/, '');
export const situe = (u: string) => (racine && !u.startsWith(`${racine}/`) ? racine + u : u);
