const root = document.documentElement;
const article = document.querySelector<HTMLElement>('.sujet')!;

/* ---------- Sélecteur de profondeur (mémorisé) ---------- */
const radios = [...document.querySelectorAll<HTMLInputElement>('input[name="depth"]')];
const reglettes = [...document.querySelectorAll<HTMLButtonElement>('[data-depth-set]')];
const setDepth = (v: string, persist = true) => {
  root.setAttribute('data-depth', v);
  radios.forEach((r) => (r.checked = r.value === v));
  reglettes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.depthSet === v)));
  if (persist) try { localStorage.setItem('curiosa-profondeur', v); } catch {}
  document.querySelectorAll('.niveau, .section').forEach((el) => el.classList.add('fresh'));
  setTimeout(() => document.querySelectorAll('.fresh').forEach((el) => el.classList.remove('fresh')), 900);
};
radios.forEach((r) => {
  r.checked = r.value === (root.getAttribute('data-depth') ?? '2');
  r.addEventListener('change', () => setDepth(r.value));
});

reglettes.forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.depthSet === (root.getAttribute('data-depth') ?? '2'))); b.addEventListener('click', () => setDepth(b.dataset.depthSet!)); });

// Un lien (recherche, partage) vers un passage masqué par le niveau choisi : on l'ouvre.
const revealHash = () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id || id === 'reprendre') return;
  const el = document.getElementById(id);
  const lvl = el?.closest('[data-level]')?.getAttribute('data-level');
  if (el && lvl && Number(lvl) > Number(root.getAttribute('data-depth'))) {
    setDepth(lvl, false);
    requestAnimationFrame(() => el.scrollIntoView());
  }
};
revealHash();
addEventListener('hashchange', revealHash);

/* ---------- Scrollytelling : l'illustration fixe évolue avec le récit ---------- */
const stage = document.querySelector<SVGSVGElement>('.stage .illu');
if (stage) {
  const cam = stage.querySelector<SVGGElement>('.cam');
  const parts = [...stage.querySelectorAll<SVGElement>('[data-s], [data-only]')];
  let step = -1;
  let view = '';

  const setStep = (n: number) => {
    if (n === step) return;
    step = n;
    for (const el of parts) {
      const only = el.dataset.only;
      const on = only ? only.split(',').map(Number).includes(n) : n >= Number(el.dataset.s);
      el.classList.toggle('on', on);
    }
  };
  // La caméra déplace le <svg> entier : l'animation est confiée au GPU au lieu de redessiner chaque image.
  const setView = (v: string) => {
    if (v === view) return;
    view = v;
    const poser = (t: string) => { stage.style.transform = t; stage.parentElement!.querySelectorAll<HTMLElement>('.reel-fond').forEach((f) => (f.style.transform = t)); };
    if (!v) { poser(''); return; }
    const [x, y, z] = v.split(/\s+/).map(Number);
    const vb = stage.viewBox.baseVal;
    // Une scène réaliste a des bords : la caméra s'arrête avant de les découvrir.
    const reel = !!stage.closest('.reel'), borne = (t: number) => (reel ? Math.min(0, Math.max(100 * (1 - z), t)) : t);
    const tx = borne(50 - (z * (x - vb.x) * 100) / vb.width), ty = borne(50 - (z * (y - vb.y) * 100) / vb.height);
    poser(`translate(${tx.toFixed(3)}%, ${ty.toFixed(3)}%) scale(${z})`);
  };
  void cam;

  // Repères d'étapes sous la planche
  const pips = document.querySelector<HTMLElement>('.pips');
  const nbEtapes = Math.max(1, ...[...document.querySelectorAll<HTMLElement>('.prose .section')].map((s) => Number(s.dataset.etape) || 0));
  if (pips) pips.innerHTML = '<i></i>'.repeat(nbEtapes);
  // Un clic sur un repère mène à l'étape correspondante du récit.
  pips?.addEventListener('click', (e) => {
    const i = [...pips.children].indexOf(e.target as Element);
    if (i < 0) return;
    const cible = document.querySelector<HTMLElement>(`.prose .section[data-etape='${i + 1}']`);
    cible?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  });
  const marque = (n: number) => pips?.querySelectorAll('i').forEach((p, i) => { p.classList.toggle('on', i + 1 === n); p.classList.toggle('fait', i + 1 < n); });
  const setStepBase = setStep;
  const setStepMarque = (n: number) => { setStepBase(n); marque(n); document.dispatchEvent(new CustomEvent('curiosa:etape', { detail: n })); };
  setStepMarque(1);
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('is-drawn')));

  const triggers = [document.querySelector<HTMLElement>('.ouverture')!, ...document.querySelectorAll<HTMLElement>('.prose .section')];
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.classList.add('seen');
        const s = el.classList.contains('ouverture') ? 1 : Number(el.dataset.etape || NaN);
        if (!Number.isNaN(s)) { setStepMarque(s); setView(el.dataset.vue ?? ''); }
        else if (el.dataset.vue !== undefined) setView(el.dataset.vue);
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  triggers.forEach((t) => io.observe(t));
}

/* ---------- Schéma explorable ---------- */
const exFig = document.querySelector<HTMLElement>('.explore-fig');
if (exFig) {
  const svg = exFig.querySelector('svg')!;
  const card = document.querySelector<HTMLElement>('.explore-card')!;
  const name = card.querySelector('.ec-name')!;
  const text = card.querySelector('.ec-text')!;
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.legend button')];
  const byId = new Map(buttons.map((b) => [b.dataset.target!, b]));
  let active = '';
  let pinned = '';
  const count = card.querySelector<HTMLElement>('.ec-count')!;
  const countI = card.querySelector('.ec-i')!;
  const next = card.querySelector<HTMLButtonElement>('.ec-next')!;
  const prev = card.querySelector<HTMLButtonElement>('.ec-prev')!;

  /* Pastilles numérotées posées sur le dessin, au centre de chaque partie. */
  const NS = 'http://www.w3.org/2000/svg';
  const pinLayer = document.createElementNS(NS, 'g');
  pinLayer.setAttribute('class', 'pins');
  pinLayer.setAttribute('aria-hidden', 'true');
  svg.append(pinLayer);
  // Le placement mesure chaque forme du dessin : on ne le fait qu'à l'approche du schéma, pas au chargement.
  const placerPins = () => {
  const toSvg = svg.getScreenCTM()?.inverse();
  const vb = (svg as SVGSVGElement).viewBox.baseVal;
  // Rayon d'au moins 11 px à l'écran, pour rester facile à toucher sur mobile.
  const pxToUnits = vb.width / Math.max(1, svg.getBoundingClientRect().width);
  const R = Math.max(10, vb.width / 46, 11 * pxToUnits);
  const placed: { x: number; y: number }[] = [];
  buttons.forEach((b, i) => {
    const els = [...svg.querySelectorAll<SVGGraphicsElement>(`[data-part="${b.dataset.target}"]`)];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
    }
    if (!toSvg || !Number.isFinite(x0)) return;
    // Le centre de la boîte peut tomber dans le vide (contour seul) : on se pose alors sur le tracé le plus proche.
    let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const geoms = els.flatMap((el) => [el, ...el.querySelectorAll<SVGGraphicsElement>('*')])
      .filter((g): g is SVGGeometryElement => {
        if (!(g instanceof SVGGeometryElement)) return false;
        const r = g.getBoundingClientRect();
        return r.width > 0 || r.height > 0;
      }).slice(0, 60);
    const inside = geoms.some((g) => {
      const m = g.getScreenCTM(); if (!m) return false;
      const fill = getComputedStyle(g).fill;
      if (!fill || fill === 'none' || getComputedStyle(g).opacity === '0') return false;
      try { return g.isPointInFill(new DOMPoint(cx, cy).matrixTransform(m.inverse())); } catch { return false; }
    });
    if (!inside) {
      let best = Infinity, bx = cx, by = cy;
      for (const g of geoms) {
        const m = g.getScreenCTM(); if (!m) continue;
        let L = 0; try { L = g.getTotalLength(); } catch { continue; }
        for (let k = 0; k <= 16; k++) {
          const q = g.getPointAtLength((L * k) / 16).matrixTransform(m);
          const d = (q.x - cx) ** 2 + (q.y - cy) ** 2;
          if (d < best) { best = d; bx = q.x; by = q.y; }
        }
      }
      cx = bx; cy = by;
    }
    const p = new DOMPoint(cx, cy).matrixTransform(toSvg);
    let { x, y } = p;
    // Écarter les pastilles qui se chevauchent.
    for (let k = 0; k < 12; k++) {
      const hit = placed.find((q) => Math.hypot(q.x - x, q.y - y) < R * 2.3);
      if (!hit) break;
      const a = Math.atan2(y - hit.y, x - hit.x) || (i * 2.4);
      x = hit.x + Math.cos(a) * R * 2.4; y = hit.y + Math.sin(a) * R * 2.4;
    }
    x = Math.min(Math.max(x, vb.x + R + 2), vb.x + vb.width - R - 2);
    y = Math.min(Math.max(y, vb.y + R + 2), vb.y + vb.height - R - 2);
    placed.push({ x, y });
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'pin');
    g.dataset.pin = b.dataset.target!;
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    g.innerHTML = `<circle class="pin-halo" r="${R * 1.9}"/><circle class="pin-dot" r="${R}"/><text class="pin-n" dy="0.35em" font-size="${R * 1.15}">${i + 1}</text>`;
    pinLayer.append(g);
  });
  if (active) pinLayer.querySelectorAll<SVGGElement>('.pin').forEach((p) => p.classList.toggle('active', p.dataset.pin === active));
  };
  const io2 = new IntersectionObserver((e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    io2.disconnect();
    placerPins();
  }, { rootMargin: '900px 0px' });
  io2.observe(exFig);
  pinLayer.addEventListener('click', (e) => {
    const g = (e.target as Element).closest<SVGGElement>('.pin');
    if (g) { pinned = g.dataset.pin!; activate(pinned); e.stopPropagation(); }
  });

  const activate = (id: string) => {
    if (id === active) return;
    active = id;
    svg.classList.toggle('has-active', !!id);
    svg.querySelectorAll('[data-part]').forEach((p) => p.classList.toggle('active', (p as SVGElement).dataset.part === id));
    pinLayer.querySelectorAll<SVGGElement>('.pin').forEach((p) => p.classList.toggle('active', p.dataset.pin === id));
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.target === id)));
    const b = byId.get(id);
    if (b) {
      name.textContent = b.dataset.nom!;
      text.textContent = b.dataset.texte!;
      count.hidden = false;
      countI.textContent = String(buttons.indexOf(b) + 1);
      next.textContent = 'Suivante →';
      card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
    }
  };
  const step = (d: number) => {
    const i = buttons.findIndex((b) => b.dataset.target === (pinned || active));
    const j = i < 0 ? 0 : (i + d + buttons.length) % buttons.length;
    pinned = buttons[j].dataset.target!;
    activate(pinned);
  };
  next.addEventListener('click', () => step(1));
  prev.addEventListener('click', () => step(-1));
  exFig.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  });
  const partOf = (t: EventTarget | null) => (t as Element | null)?.closest?.('[data-part]') as SVGElement | null;

  svg.addEventListener('pointerover', (e) => { const p = partOf(e.target); if (p && e.pointerType === 'mouse') activate(p.dataset.part!); });
  svg.addEventListener('pointerleave', () => activate(pinned));
  svg.addEventListener('click', (e) => {
    const p = partOf(e.target);
    pinned = p ? p.dataset.part! : '';
    activate(pinned);
  });
  buttons.forEach((b) => {
    b.addEventListener('mouseenter', () => activate(b.dataset.target!));
    b.addEventListener('mouseleave', () => activate(pinned));
    b.addEventListener('focus', () => activate(b.dataset.target!));
    b.addEventListener('click', () => { pinned = b.dataset.target!; activate(pinned); });
  });
}

/* ---------- Reprendre ma lecture (aucun score : seulement où l'on s'est arrêté) ---------- */
let saveTimer = 0;
document.addEventListener('curiosa:progress', (e) => {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    const p = (e as CustomEvent<number>).detail;
    try {
      localStorage.setItem('curiosa-reprendre', JSON.stringify({
        u: location.pathname, t: article.dataset.titre, th: article.dataset.themeName,
        y: Math.round(scrollY), p: Math.round(p * 100), d: Date.now(),
      }));
    } catch {}
  }, 400);
});
// Revenir là où l'on s'était arrêté, si l'on vient du bouton « Reprendre ».
if (location.hash === '#reprendre') {
  try {
    const r = JSON.parse(localStorage.getItem('curiosa-reprendre') ?? 'null');
    if (r && r.u === location.pathname) {
      history.replaceState(null, '', location.pathname);
      requestAnimationFrame(() => scrollTo({ top: r.y, behavior: 'instant' as ScrollBehavior }));
    }
  } catch {}
}
