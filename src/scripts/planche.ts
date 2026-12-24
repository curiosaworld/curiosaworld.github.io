import { L } from './langue';
/* La planche se manipule comme un objet : elle s'incline sous la main, la lumière y glisse, une loupe en révèle les détails. */
const fin = matchMedia('(hover: hover) and (pointer: fine)').matches;
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOUPE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5M10.5 8v5M8 10.5h5"/></svg>';

function planche(wrap: HTMLElement, incliner: boolean) {
  const svg = wrap.querySelector<SVGSVGElement>(':scope > svg.illu');
  if (!svg || !fin) return;
  let raf = 0, px = 0, py = 0;

  // La loupe
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'loupe-btn';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', L('Loupe : grossir les détails de la planche', 'Magnifying glass: enlarge the details of the plate'));
  btn.innerHTML = LOUPE;
  const loupe = document.createElement('div');
  loupe.className = 'loupe';
  loupe.setAttribute('aria-hidden', 'true');
  const porte = document.createElement('div');
  loupe.append(porte);
  wrap.append(btn, loupe);
  const Z = 2.6;
  let active = false;

  let tour = 0;
  const copier = async () => {
    const moi = ++tour;
    const c = svg.cloneNode(true) as SVGSVGElement;
    c.removeAttribute('id');
    c.querySelectorAll('.pins').forEach((p) => p.remove());
    c.classList.add('vu');
    const r = wrap.getBoundingClientRect();
    c.style.width = `${r.width}px`;
    c.style.height = `${r.height}px`;
    c.style.maxWidth = 'none';
    c.style.maxHeight = 'none';
    porte.style.width = `${r.width}px`;
    porte.style.height = `${r.height}px`;
    // Planche réelle : la loupe grossit une copie de l'image affichée.
    const fond = wrap.querySelector<HTMLImageElement>('img.reel-fond');
    const reel = (wrap as HTMLElement & { reel?: { loupe: () => Promise<HTMLCanvasElement> } }).reel;
    const copie = fond && (reel && wrap.classList.contains('en-3d') ? await reel.loupe() : (fond.cloneNode() as HTMLElement));
    if (moi !== tour || !active) return;
    if (copie) { copie.className = 'reel-fond'; copie.style.transform = fond!.style.transform; copie.style.opacity = '1'; copie.style.transition = 'none'; }
    porte.replaceChildren(...(copie ? [copie, c] : [c]));
  };
  const placer = () => {
    const r = wrap.getBoundingClientRect();
    const x = px - r.left, y = py - r.top;
    loupe.style.left = `${x}px`;
    loupe.style.top = `${y}px`;
    porte.style.transform = `translate(${100 - x * Z}px, ${100 - y * Z}px) scale(${Z})`;
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    active = !active;
    btn.setAttribute('aria-pressed', String(active));
    wrap.classList.toggle('loupe-active', active);
    if (active) copier(); else { loupe.classList.remove('on'); porte.replaceChildren(); }
  });
  document.addEventListener('curiosa:etape', () => { if (active) setTimeout(copier, 900); });
  addEventListener('resize', () => { if (active) copier(); });

  const maj = () => {
    raf = 0;
    const r = wrap.getBoundingClientRect();
    const u = (px - r.left) / r.width, v = (py - r.top) / r.height;
    wrap.style.setProperty('--gx', `${(u * 100).toFixed(1)}%`);
    wrap.style.setProperty('--gy', `${(v * 100).toFixed(1)}%`);
    if (incliner && !calme && !document.documentElement.hasAttribute('data-calme')) {
      wrap.style.setProperty('--ry', `${((u - 0.5) * 3).toFixed(2)}deg`);
      wrap.style.setProperty('--rx', `${((0.5 - v) * 3).toFixed(2)}deg`);
    }
    if (active) { placer(); loupe.classList.add('on'); }
  };
  wrap.addEventListener('pointermove', (e) => {
    if (e.target === btn || btn.contains(e.target as Node)) { loupe.classList.remove('on'); return; }
    px = e.clientX; py = e.clientY;
    wrap.style.setProperty('--glare', '0.22');
    if (!raf) raf = requestAnimationFrame(maj);
  });
  wrap.addEventListener('pointerleave', () => {
    wrap.style.setProperty('--glare', '0.06');
    wrap.style.setProperty('--rx', '0deg');
    wrap.style.setProperty('--ry', '0deg');
    loupe.classList.remove('on');
  });
}

const scene = document.querySelector<HTMLElement>('.stage .illu-wrap');
if (scene) planche(scene, true);
const schema = document.querySelector<HTMLElement>('.explore-fig.illu-wrap');
if (schema) planche(schema, false);
