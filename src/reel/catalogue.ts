/* Toutes les scènes, chacune chargée seulement quand on la demande. */
import type { Fabrique } from './moteur';
type Module = { default: Fabrique };
const planches = import.meta.glob<Module>(['./{lune,volcan,coeur,systeme-solaire,vie-etoile,course-espace,ciel-bleu,tectonique,extinction,abysses,baleine-bleue,courants,nuages,orage,effet-serre,feu,feux-artifice,pompei,cellule,virus,microbiote,cerveau,bouchee,oeil-couleurs,tyrannosaure,oiseaux-dinosaures,pyramides,imprimerie,roue,pain,electricite,internet,arc-en-ciel,lune-disparue}.ts']);
const ouvertures = import.meta.glob<Module>('./ouvertures/*.ts');
/** id : une planche, « ouverture:univers » ou « accueil ». */
export const trouver = async (id: string): Promise<Fabrique> => (await (id === 'accueil' ? import('./accueil') : id.startsWith('ouverture:') ? ouvertures[`./ouvertures/${id.slice(10)}.ts`]() : planches[`./${id}.ts`]())).default;
