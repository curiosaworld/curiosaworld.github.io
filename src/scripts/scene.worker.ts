/* La scène 3D vit ici, hors de la page : lire, défiler et cliquer restent fluides pendant qu'elle se construit et s'anime. */
import { Scene3D, type Cadre } from '../reel/moteur';
import { trouver } from '../reel/catalogue';
import { racine } from '../reel/toile';
import { niveau } from './niveau';

export type Ordre =
  | { type: 'naitre'; toile: OffscreenCanvas; id: string; force: string | null; large: boolean; etape: number; cadre: Cadre }
  | { type: 'cadre'; cadre: Partial<Cadre> } | { type: 'viser'; x: number; y: number } | { type: 'etape'; n: number }
  | { type: 'loupe'; k: number } | { type: 'photo'; k: number; a: [number?, number?, number?, number?] };
type Police = [nom: string, fichier: string, poids: string];
const poste = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void; onmessage: (e: MessageEvent<Ordre>) => void; fonts?: FontFaceSet };
let scene: Scene3D | undefined, cadre: Cadre, etape = 1;

/* Les textes peints dans les scènes emploient les polices du livre, que ce fil ne connaît pas encore. */
const PLEX: Police = ['IBM Plex Mono', 'ibm-plex-mono-latin-500-normal', '500'], BARLOW: Police = ['Barlow Condensed', 'barlow-condensed-latin-600-normal', '600'], BODONI: Police = ['Bodoni Moda Variable', 'bodoni-moda-latin-opsz-normal', '400 900'], MAIN: Police = ['Cedarville Cursive', 'cedarville-cursive-latin-400-normal', '400'];
const POLICES: Record<string, Police[]> = { internet: [PLEX, BARLOW, MAIN], 'ouverture:inventions': [PLEX, BARLOW, MAIN, BODONI], electricite: [BODONI], 'course-espace': [BARLOW] };
const polices = (id: string) => Promise.all((POLICES[id] ?? []).map(async ([nom, f, poids]) => { try { poste.fonts?.add(await new FontFace(nom, `url(${racine}fonts/${f}.woff2)`, { weight: poids }).load()); } catch { /* police de secours */ } }));

poste.onmessage = async ({ data: d }) => {
  if (d.type === 'cadre') { Object.assign(cadre, d.cadre); scene?.cadrer(d.cadre); }
  else if (d.type === 'viser') scene?.viser(d.x, d.y);
  else if (d.type === 'etape') { etape = d.n; scene?.etape(etape); }
  else if (d.type === 'loupe') { const i = await scene!.loupe(); poste.postMessage({ type: 'image', k: d.k, i }, [i]); }
  else if (d.type === 'photo') { const i = await scene!.photo(...d.a); poste.postMessage({ type: 'image', k: d.k, i }, [i]); }
  else try {
    cadre = d.cadre; etape = d.etape;
    const q = niveau(d.force, d.large);
    if (!q) { poste.postMessage({ type: 'fixe' }); return; }
    const [f] = await Promise.all([trouver(d.id), polices(d.id)]);
    const s = new Scene3D(d.toile as unknown as HTMLCanvasElement, f, q, cadre, () => poste.postMessage({ type: 'perdue' }));
    scene = s; await s.charger(); s.etape(etape); s.premiere();
    poste.postMessage({ type: 'prete' });
  } catch (e) { poste.postMessage({ type: 'erreur', texte: String((e as Error)?.stack ?? e) }); }
};
