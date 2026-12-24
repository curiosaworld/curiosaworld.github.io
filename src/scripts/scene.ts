/* La télécommande d'une scène 3D : elle surveille la page et transmet au fil qui dessine.
   Navigateur sans toile hors page : la même scène tourne dans la page, comme avant (?fil=page pour l'essayer). */
import type { Cadre, Scene3D } from '../reel/moteur';
import type { Ordre } from './scene.worker';

const params = new URLSearchParams(location.search);
export const force = params.get('reel');
export interface Telecommande { canvas: HTMLCanvasElement; etape(n: number): void; loupe(): Promise<HTMLCanvasElement>; photo(l?: number, h?: number, n?: number, t?: number): Promise<HTMLCanvasElement>; scene?: Scene3D }

const horsPage = () => params.get('fil') !== 'page' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype && typeof (globalThis as { DedicatedWorkerGlobalScope?: unknown }).DedicatedWorkerGlobalScope === 'undefined' && !(/^((?!chrome|android).)*safari/i.test(navigator.userAgent) && !/Version\/(1[7-9]|[2-9]\d)/.test(navigator.userAgent));

/** Prépare la scène ; null : l'appareil garde l'image fixe. */
export async function ouvrir(hote: HTMLElement, id: string): Promise<Telecommande | null> {
  const n = navigator as { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (force === '0' || (!force && ((n.deviceMemory ?? 8) <= 2 || n.connection?.saveData))) return null;
  const canvas = document.createElement('canvas'); canvas.className = 'reel-fond reel-gl';
  const racine = document.documentElement, reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const calme = () => reduit.matches || racine.hasAttribute('data-calme'), nuit = () => racine.hasAttribute('data-night');
  const descente = () => Math.min(1, scrollY / Math.max(innerHeight, 1));
  const cadre: Cadre = { l: hote.clientWidth, h: hote.clientHeight, dpr: devicePixelRatio || 1, visible: true, calme: calme(), nuit: nuit(), atelier: force === 'haut', descente: descente() };
  const large = innerWidth >= 800, perdue = () => { canvas.remove(); hote.classList.remove('en-3d'); };
  let vu = true;
  const guetter = (cadrer: (c: Partial<Cadre>) => void, viser: (x: number, y: number) => void) => {
    new ResizeObserver(() => cadrer({ l: hote.clientWidth, h: hote.clientHeight })).observe(hote);
    const voir = () => cadrer({ visible: vu && !document.hidden });
    new IntersectionObserver((e) => { vu = e[e.length - 1].isIntersecting; voir(); }).observe(hote);
    document.addEventListener('visibilitychange', voir);
    const lire = () => cadrer({ calme: calme(), nuit: nuit() });
    reduit.addEventListener('change', lire); new MutationObserver(lire).observe(racine, { attributes: true, attributeFilter: ['data-calme', 'data-night'] });
    if (id === 'accueil') addEventListener('scroll', () => { if (vu) cadrer({ descente: descente() }); }, { passive: true });
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !vu) return;
      const r = hote.getBoundingClientRect(), b = (x: number) => Math.max(-1, Math.min(1, x));
      viser(b(((e.clientX - r.left) / r.width) * 2 - 1), b(1 - ((e.clientY - r.top) / r.height) * 2));
    }, { passive: true });
  };
  const copie = (i: ImageBitmap) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); i.close(); return c; };

  if (!horsPage()) {
    const [{ Scene3D }, { trouver }, { niveau }] = await Promise.all([import('../reel/moteur'), import('../reel/catalogue'), import('./niveau')]);
    const q = niveau(force, large); if (!q) return null;
    const s = new Scene3D(canvas, await trouver(id), q, cadre, perdue);
    guetter((c) => s.cadrer(c), (x, y) => s.viser(x, y));
    await s.charger(); s.etape(1);
    return { canvas, scene: s, etape: (k) => s.etape(k), loupe: async () => copie(await s.loupe()), photo: async (...a) => copie(await s.photo(...a)) };
  }

  const fil = new Worker(new URL('./scene.worker.ts', import.meta.url), { type: 'module' }), dire = (o: Ordre, t: Transferable[] = []) => fil.postMessage(o, t);
  let k = 0, pret: (v: boolean) => void, rate: (e: Error) => void; const attend = new Map<number, (c: HTMLCanvasElement) => void>();
  const prete = new Promise<boolean>((r, j) => { pret = r; rate = j; });
  fil.onmessage = ({ data: d }) => {
    if (d.type === 'prete') pret(true); else if (d.type === 'fixe') pret(false);
    else if (d.type === 'erreur') rate(new Error(d.texte)); else if (d.type === 'perdue') perdue();
    else if (d.type === 'image') { attend.get(d.k)?.(copie(d.i)); attend.delete(d.k); }
  };
  fil.onerror = (e) => rate(new Error(e.message || 'fil de la scène indisponible'));
  const demander = (o: (k: number) => Ordre) => new Promise<HTMLCanvasElement>((r) => { attend.set(++k, r); dire(o(k)); });
  const hors = canvas.transferControlToOffscreen();
  dire({ type: 'naitre', toile: hors, id, force, large, etape: 1, cadre }, [hors]);
  guetter((c) => dire({ type: 'cadre', cadre: c }), (x, y) => dire({ type: 'viser', x, y }));
  try { if (!(await prete)) { fil.terminate(); return null; } } catch (e) { fil.terminate(); throw e; }
  return { canvas, etape: (n) => dire({ type: 'etape', n }), loupe: () => demander((k) => ({ type: 'loupe', k })), photo: (...a) => demander((k) => ({ type: 'photo', k, a })) };
}

/** La lecture d'abord : la scène se prépare au premier geste, ou dès que la page a fini d'arriver. */
export function bientot(lancer: () => void) {
  const gestes = ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart']; let parti = false;
  const partir = () => { if (parti) return; parti = true; gestes.forEach((g) => removeEventListener(g, partir)); if ('requestIdleCallback' in window) requestIdleCallback(lancer, { timeout: 800 }); else setTimeout(lancer, 100); };
  gestes.forEach((g) => addEventListener(g, partir, { passive: true }));
  const repos = () => setTimeout(partir, force ? 0 : horsPage() ? 900 : 3500);
  if (document.readyState === 'complete') repos(); else addEventListener('load', repos, { once: true });
}
