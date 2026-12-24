/* La grande scène de l'accueil, ou celle qui ouvre un univers (data-scene) : l'image fixe d'abord, puis le livre en relief, au premier geste ou après un moment de calme. */
import { bientot, ouvrir } from './scene';
const hote = document.querySelector<HTMLElement>('.ouverture-scene');
if (hote) bientot(async () => {
  try {
    const s = await ouvrir(hote, hote.dataset.scene ? `ouverture:${hote.dataset.scene}` : 'accueil');
    if (!s) return;
    hote.append(s.canvas);
    requestAnimationFrame(() => requestAnimationFrame(() => hote.classList.add('en-3d')));
    Object.assign(hote, { reel: s });
  } catch (e) { console.warn('Scène 3D indisponible, image fixe conservée.', e); }
});
