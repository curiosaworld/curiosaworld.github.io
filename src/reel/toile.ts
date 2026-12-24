/** Une toile de travail : hors de la page quand la scène tourne dans son propre fil. */
export const feuilleVierge = (l: number, h: number) => {
  if (typeof document === 'undefined') return new OffscreenCanvas(l, h) as unknown as HTMLCanvasElement;
  const a = document.createElement('canvas'); a.width = l; a.height = h; return a;
};
/** Racine des fichiers du site (« / », ou « /nom-du-depot/ » sur GitHub Pages). */
export const racine = import.meta.env.BASE_URL.replace(/\/?$/, '/');
