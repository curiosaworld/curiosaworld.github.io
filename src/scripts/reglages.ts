import { L } from './langue';
/* Réglages de confort, marque-pages et planches lues : tout reste sur l'appareil. */
const root = document.documentElement;
const lire = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return d; } };
const ecrire = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------- Réglages ---------- */
type R = Record<string, string | boolean>;
let r: R = lire<R>('curiosa-reglages', {});
const cases = [...document.querySelectorAll<HTMLInputElement>('[data-reglage]')];
const tailles = [...document.querySelectorAll<HTMLInputElement>('input[name="taille"]')];
const appliquer = () => {
  cases.forEach((c) => { const on = !!r[c.dataset.reglage!]; c.checked = on; root.toggleAttribute(`data-${c.dataset.reglage}`, on); });
  const t = String(r.taille ?? '0');
  root.setAttribute('data-taille', t);
  tailles.forEach((x) => (x.checked = x.value === t));
};
cases.forEach((c) => c.addEventListener('change', () => { r[c.dataset.reglage!] = c.checked; ecrire('curiosa-reglages', r); appliquer(); }));
tailles.forEach((x) => x.addEventListener('change', () => { r.taille = x.value; ecrire('curiosa-reglages', r); appliquer(); }));
document.querySelector('.r-zero')?.addEventListener('click', () => { r = {}; ecrire('curiosa-reglages', r); appliquer(); });
appliquer();

/* ---------- Déjà lues, marque-pages ---------- */
const lues = new Set(lire<string[]>('curiosa-lues', []));
const marques = new Set(lire<string[]>('curiosa-marques', []));
const peindre = () => {
  document.querySelectorAll<HTMLElement>('[data-lue]').forEach((a) => {
    const lue = lues.has(a.dataset.lue!), marquee = marques.has(a.dataset.lue!);
    a.classList.toggle('est-lue', lue);
    a.classList.toggle('est-marquee', marquee);
    let s = a.querySelector<HTMLElement>('.etat');
    if (!lue && !marquee) return s?.remove();
    if (!s) { s = document.createElement('span'); s.className = 'etat'; a.append(s); }
    s.innerHTML = `${marquee ? `<span aria-hidden="true">★</span><span class="visually-hidden">${L(' (marquée)', ' (bookmarked)')}</span>` : ''}${lue ? `<span aria-hidden="true">✓</span><span class="visually-hidden">${L(' (déjà lue)', ' (already read)')}</span>` : ''}`;
  });
};
const article = document.querySelector<HTMLElement>('.sujet');
if (article) {
  const id = article.dataset.sujet!;
  const boutons = [...document.querySelectorAll<HTMLButtonElement>('[data-marquer]')];
  const etat = () => boutons.forEach((b) => {
    const on = marques.has(id);
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.mq-txt')!.textContent = on ? L('Marquée', 'Bookmarked') : L('Marquer cette planche', 'Bookmark this plate');
  });
  boutons.forEach((b) => b.addEventListener('click', () => { marques.has(id) ? marques.delete(id) : marques.add(id); ecrire('curiosa-marques', [...marques]); etat(); peindre(); }));
  etat();
  // Arrivé au résumé, on considère le récit comme lu.
  const fin = document.querySelector('.retenir');
  if (fin) new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { lues.add(id); ecrire('curiosa-lues', [...lues]); peindre(); o.disconnect(); } }, { threshold: 0.5 }).observe(fin);

  /* Plan de la planche : la section en cours est signalée */
  const liens = new Map([...document.querySelectorAll<HTMLAnchorElement>('#plan a[href^="#"]')].map((a) => [a.hash.slice(1), a]));
  const suivi = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    liens.forEach((a) => a.removeAttribute('aria-current'));
    liens.get(e.target.id)?.setAttribute('aria-current', 'true');
  }), { rootMargin: '-40% 0px -55% 0px' });
  liens.forEach((_, k) => { const el = document.getElementById(k); if (el) suivi.observe(el); });
  const plan = document.getElementById('plan');
  plan?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) plan.hidePopover(); });
}
peindre();

/* ---------- Index des planches : filtres ---------- */
const index = document.querySelector<HTMLElement>('.index');
if (index) {
  const cartes = [...index.querySelectorAll<HTMLElement>('.carte-pl')];
  const theme = index.querySelector<HTMLSelectElement>('#f-theme')!;
  const etats = [...index.querySelectorAll<HTMLInputElement>('input[name="etat"]')];
  const maj = () => {
    const e = etats.find((x) => x.checked)!.value;
    let n = 0;
    cartes.forEach((c) => {
      const id = c.dataset.id!;
      const ok = (!theme.value || c.dataset.t === theme.value) && (e === 'tout' || (e === 'lues' ? lues.has(id) : e === 'nouvelles' ? !lues.has(id) : marques.has(id)));
      c.hidden = !ok; if (ok) n++;
    });
    index.querySelector('.compte')!.textContent = `${n} ${L('planche', 'plate')}${n > 1 ? 's' : ''}`;
    index.querySelector<HTMLElement>('.vide')!.hidden = n > 0;
  };
  theme.addEventListener('change', maj);
  etats.forEach((x) => x.addEventListener('change', maj));
  maj();
}

/* ---------- Lexique : filtre ---------- */
const lex = document.querySelector<HTMLElement>('.lexique');
if (lex) {
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const mots = [...lex.querySelectorAll<HTMLElement>('.lx')].map((el) => ({ el, t: norm(el.textContent!) }));
  const champ = lex.querySelector<HTMLInputElement>('input')!;
  champ.addEventListener('input', () => {
    const q = norm(champ.value.trim());
    let n = 0;
    mots.forEach((m) => { m.el.hidden = !!q && !m.t.includes(q); if (!m.el.hidden) n++; });
    lex.querySelectorAll<HTMLElement>('.lettre').forEach((l) => (l.hidden = !l.querySelector('.lx:not([hidden])')));
    lex.querySelector('.compte')!.textContent = n ? `${n} ${L('mot', 'word')}${n > 1 ? 's' : ''}` : L('Aucun mot ne correspond.', 'No matching word.');
  });
}
