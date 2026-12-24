import { L, dossier } from './langue';
import { PICTOS } from './pictos';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Lecture du soir ---------- */
const nightBtn = document.querySelector<HTMLButtonElement>('[data-night-toggle]');
const syncNight = () => nightBtn?.setAttribute('aria-pressed', String(root.hasAttribute('data-night')));
syncNight();
nightBtn?.addEventListener('click', () => {
  const on = !root.hasAttribute('data-night');
  const apply = () => {
    root.toggleAttribute('data-night', on);
    try { localStorage.setItem('curiosa-soir', on ? '1' : '0'); } catch {}
    syncNight();
    document.dispatchEvent(new CustomEvent('curiosa:night'));
  };
  // La nuit se répand en cercle depuis le bouton, comme une lampe qu'on éteint.
  if (!('startViewTransition' in document) || reduce.matches || root.hasAttribute('data-calme')) return apply();
  const r = nightBtn.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const rayon = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('vt-soir');
  const t = document.startViewTransition(apply);
  t.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rayon}px at ${x}px ${y}px)`] },
    { duration: 750, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
  ));
  t.finished.finally(() => root.classList.remove('vt-soir'));
});

/* ---------- Barre de progression de lecture ---------- */
const bar = document.querySelector<HTMLElement>('.progress');
let ticking = false;
const updateBar = () => {
  ticking = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  bar?.style.setProperty('--p', p.toFixed(4));
  document.dispatchEvent(new CustomEvent('curiosa:progress', { detail: p }));
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(updateBar); } }, { passive: true });
updateBar();

/* ---------- Bulles du lexique ---------- */
const bulle = document.getElementById('bulle')!;
const bMot = bulle.querySelector('.b-mot')!;
const bDef = bulle.querySelector('.b-def')!;
const bPicto = bulle.querySelector('.b-picto')!;
let current: HTMLElement | null = null;
let hideTimer = 0;

function showTerm(el: HTMLElement) {
  clearTimeout(hideTimer);
  const src = document.getElementById(`def-${el.dataset.k}`);
  if (!src) return;
  current = el;
  bMot.textContent = src.dataset.mot ?? '';
  bDef.textContent = src.dataset.def ?? '';
  bPicto.innerHTML = PICTOS[src.dataset.picto ?? ''] ?? '';
  bulle.classList.add('show');
  bulle.setAttribute('aria-hidden', 'false');
  place(el);
}
function place(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const b = bulle.getBoundingClientRect();
  let left = r.left + r.width / 2 - b.width / 2;
  left = Math.max(12, Math.min(left, innerWidth - b.width - 12));
  let top = r.top - b.height - 10;
  if (top < 64) top = r.bottom + 10;
  bulle.style.left = `${left + scrollX}px`;
  bulle.style.top = `${top + scrollY}px`;
}
function hideTerm() {
  hideTimer = window.setTimeout(() => {
    bulle.classList.remove('show');
    bulle.setAttribute('aria-hidden', 'true');
    current = null;
  }, 120);
}
document.addEventListener('pointerover', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('.terme');
  if (t) showTerm(t);
});
document.addEventListener('pointerout', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('.terme');
  if (t) hideTerm();
});
document.addEventListener('focusin', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('.terme');
  if (t) showTerm(t);
});
document.addEventListener('focusout', (e) => {
  if ((e.target as Element).closest('.terme')) hideTerm();
});
document.addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('.terme');
  if (t) { current === t && bulle.classList.contains('show') ? hideTerm() : showTerm(t); }
  else if (current) hideTerm();
});
// Au défilement (par exemple quand Tab amène un terme à l'écran), la bulle suit son terme
// tant qu'il reste visible, au lieu de se refermer.
addEventListener('scroll', () => {
  if (!current) return;
  const r = current.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) hideTerm();
  else place(current);
}, { passive: true });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) hideTerm(); });

/* ---------- Recherche instantanée ( / ) ---------- */
type Item = { k: string; t: string; s: string; u: string; x: string };
const dialog = document.querySelector<HTMLDialogElement>('dialog.search')!;
const input = dialog.querySelector('input')!;
const list = dialog.querySelector('ol')!;
let index: Item[] | null = null;
let results: Item[] = [];
let sel = 0;
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function highlight(text: string, q: string) {
  if (!q) return esc(text);
  const n = norm(text);
  const i = n.indexOf(q);
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
}

const GENRES: Record<string, string> = { Sujet: 'Plate', Thème: 'World', Schéma: 'Diagram', Lexique: 'Glossary', Outil: 'Tool' };
function render() {
  const q = norm(input.value.trim());
  if (!index) return;
  if (!q) {
    results = index.filter((i) => i.k === 'Sujet');
  } else {
    const words = q.split(/\s+/);
    results = index
      .map((it) => {
        const t = norm(it.t);
        if (!words.every((w) => it.x.includes(w))) return null;
        const kind = { Sujet: 0, Thème: 0.2, Section: 1, Schéma: 1.2, Lexique: 1.4 }[it.k] ?? 1.5;
        const score = (t.startsWith(q) ? 0 : t.includes(q) ? 0.5 : 1.5) + kind;
        return { it, score };
      })
      .filter(Boolean)
      .sort((a, b) => a!.score - b!.score)
      .slice(0, 30)
      .map((r) => r!.it);
  }
  sel = 0;
  list.innerHTML = results.length
    ? results
        .map(
          (r, i) => `<li role="presentation"><a role="option" id="sr-${i}" href="${r.u}" aria-selected="${i === 0}">
          <span class="r-kind">${L(r.k, GENRES[r.k] ?? r.k)}</span><span class="r-title">${highlight(r.t, q)}</span>
          <span class="r-sub">${highlight(r.s, q)}</span></a></li>`,
        )
        .join('')
    : `<li class="empty" role="option" aria-disabled="true" aria-selected="false">${L('Rien sous ce nom… pour l’instant. Essayez « étoile », « sang » ou « Gutenberg ».', 'Nothing under that name… for now. Try “star”, “blood” or “Gutenberg”.')}</li>`;
  input.setAttribute('aria-activedescendant', results.length ? 'sr-0' : '');
}
function move(d: number) {
  if (!results.length) return;
  const links = list.querySelectorAll('a');
  links[sel]?.setAttribute('aria-selected', 'false');
  sel = (sel + d + results.length) % results.length;
  links[sel].setAttribute('aria-selected', 'true');
  links[sel].scrollIntoView({ block: 'nearest' });
  input.setAttribute('aria-activedescendant', `sr-${sel}`);
}
async function openSearch() {
  if (!dialog.open) dialog.showModal();
  input.select();
  if (!index) {
    try { index = await (await fetch(`${dossier}search.json`)).json(); } catch { index = []; }
  }
  render();
}
document.querySelectorAll('[data-open-search]').forEach((b) => b.addEventListener('click', openSearch));
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable;
  if (e.key === '/' && !typing && !root.hasAttribute('data-sans-raccourci') && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openSearch(); }
  if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openSearch(); }
});
input.addEventListener('input', render);
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
  if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
  if (e.key === 'Enter' && results[sel]) { e.preventDefault(); location.href = results[sel].u; }
});
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

/* Les illustrations ne s'animent que lorsqu'elles sont à l'écran. */
const vues = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('vu', e.isIntersecting)), { rootMargin: '120px' });
const observerIllus = () => document.querySelectorAll('svg.illu').forEach((s) => vues.observe(s));
observerIllus();

/* Une lueur suit le curseur dans les univers sombres, comme une lampe promenée sur la page. */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce.matches) {
  const lueur = document.createElement('div');
  lueur.className = 'lueur';
  lueur.setAttribute('aria-hidden', 'true');
  document.body.append(lueur);
  let raf = 0, mx = 0, my = 0;
  addEventListener('pointermove', (e) => {
    if (root.hasAttribute('data-calme')) return;
    mx = e.clientX; my = e.clientY;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; lueur.style.transform = `translate(${mx - 400}px, ${my - 400}px)`; lueur.style.opacity = '1'; });
  }, { passive: true });
  document.addEventListener('pointerleave', () => (lueur.style.opacity = '0'));
}

export { reduce };
