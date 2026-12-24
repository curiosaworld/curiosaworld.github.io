/** Petits outils de dessin partagés par les illustrations. Tout est déterministe : même graine, même dessin. */
export const rng = (seed: number) => {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

/** Points répartis « naturellement » dans un rectangle (ou un cercle) : tirage avec distance minimale. */
export function scatter(n: number, box: { x: number; y: number; w: number; h: number; round?: boolean }, seed = 1, minDist = 10) {
  const r = rng(seed);
  const pts: [number, number][] = [];
  for (let tries = 0; pts.length < n && tries < n * 60; tries++) {
    const x = box.x + r() * box.w, y = box.y + r() * box.h;
    if (box.round) {
      const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      if (((x - cx) / (box.w / 2)) ** 2 + ((y - cy) / (box.h / 2)) ** 2 > 1) continue;
    }
    if (pts.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 >= minDist * minDist)) pts.push([x, y]);
  }
  return pts;
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) =>
  '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('');

export interface Bulle { cx: number; cy: number; r: number; fill: string; hl: boolean }

/**
 * Un nuage bourgeonnant : des bulles posées sur une base plate, plus sombres en bas.
 * `forme` : 'cumulus' (dôme), 'tour' (cumulonimbus : colonne et enclume), 'nappe' (stratus).
 */
export function nuage(o: { x: number; y: number; w: number; h: number; seed?: number; n?: number; forme?: 'cumulus' | 'tour' | 'nappe'; haut?: string; bas?: string }) {
  const { x, y, w, h, seed = 3, forme = 'cumulus', haut = '#ffffff', bas = '#b9c6d2' } = o;
  const r = rng(seed);
  const n = o.n ?? (forme === 'nappe' ? 16 : forme === 'tour' ? 46 : 22);
  const b: Omit<Bulle, 'fill' | 'hl'>[] = [];
  for (let i = 0; i < n; i++) {
    const t = forme === 'nappe' ? i / (n - 1) : r();
    let cx: number, cy: number, rad: number;
    if (forme === 'tour') {
      const nCol = Math.round(n * 0.58);
      if (i < nCol) { // la colonne, de la base jusque sous l'enclume, un peu penchée dans le vent
        const hh = (i + r()) / nCol;
        const larg = w * (0.46 - 0.2 * hh);
        cx = x + w * (0.42 + 0.1 * hh) + (r() - 0.5) * larg;
        cy = y - h * 0.08 - hh * h * 0.76;
        rad = h * (0.06 + 0.045 * r()) * (1.15 - 0.4 * hh);
      } else { // l'enclume : une nappe continue, étirée vers l'aval sous la tropopause
        const u = (i - nCol + r() * 0.6) / (n - nCol);
        cx = x + w * (0.12 + 1.0 * u);
        cy = y - h * (0.9 - 0.03 * Math.sin(u * Math.PI)) + (r() - 0.5) * h * 0.03;
        rad = h * (0.04 + 0.022 * r()) * (0.55 + 0.6 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5 + (u > 0.7 ? -(u - 0.7) * 2 : 0)));
      }
    } else if (forme === 'nappe') {
      cx = x + t * w;
      cy = y - h * (0.3 + 0.18 * r());
      rad = h * (0.34 + 0.16 * r());
    } else {
      const dome = Math.sin(Math.PI * t) ** 0.7;
      rad = h * (0.2 + 0.18 * r()) * (0.55 + 0.6 * dome);
      cx = x + t * w;
      cy = y - rad * 0.45 - (h - rad * 1.2) * dome * (0.45 + 0.55 * r());
    }
    b.push({ cx, cy, r: rad });
  }
  // On peint du bas vers le haut : les bulles du haut, plus claires, recouvrent celles du dessous.
  b.sort((p, q) => q.cy + q.r * 0.3 - (p.cy + p.r * 0.3));
  const top = y - h;
  const bulles: Bulle[] = b.map((p) => ({ ...p, fill: mix(haut, bas, ((p.cy - top) / h) ** 1.4), hl: p.cy - p.r < top + h * (forme === 'tour' ? 0.5 : 0.45) }));
  return bulles;
}

/** Chemin d'une ligne légèrement tremblée, comme tracée à la main. */
export function trace(pts: [number, number][], seed = 1, amp = 1.2) {
  const r = rng(seed);
  return 'M' + pts.map(([px, py], i) => `${(px + (i && i < pts.length - 1 ? (r() - 0.5) * amp * 2 : 0)).toFixed(1)} ${(py + (i && i < pts.length - 1 ? (r() - 0.5) * amp * 2 : 0)).toFixed(1)}`).join(' L');
}
