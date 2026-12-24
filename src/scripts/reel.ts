/* La scène réaliste arrive après le texte ; en attendant, ou si l'appareil est modeste, une image fixe la remplace. */
import { racine } from '../reel/toile';
import { bientot, ouvrir } from './scene';
const hote = document.querySelector<HTMLElement>('.stage .illu-wrap.reel');
if (hote) {
  const id = hote.dataset.reel!, img = hote.querySelector<HTMLImageElement>('img.reel-fond')!;
  let etape = 1;
  const fixe = () => { if (!hote.classList.contains('en-3d')) img.src = `${racine}reel/${id}-${etape}.webp`; };
  document.addEventListener('curiosa:etape', (e) => { etape = (e as CustomEvent<number>).detail; fixe(); });
  bientot(async () => {
    try {
      const s = await ouvrir(hote, id);
      if (!s) return;
      s.canvas.style.transform = img.style.transform;
      s.etape(etape);
      img.after(s.canvas);
      requestAnimationFrame(() => requestAnimationFrame(() => hote.classList.add('en-3d')));
      document.addEventListener('curiosa:etape', (e) => s.etape((e as CustomEvent<number>).detail));
      Object.assign(hote, { reel: s });
    } catch (e) { console.warn('Scène 3D indisponible, image fixe conservée.', e); }
  });
}
