// Génère les vignettes (public/vignettes, 562 × 600, et petites/, 337 × 360) et les images d'aperçu (public/og, 1200 × 630)
// à partir des illustrations, avec Chrome sans interface, dans quatre onglets à la fois.
// Prérequis : le site servi en local (npm run preview). Usage : node scripts/og.mjs [id,id…] (« accueil » pour la page d'accueil)
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import yaml from 'yaml';
import { lien } from '../src/lib/langue.mjs';

const BASE = process.env.CURIOSA_URL ?? 'http://localhost:4322';
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9341;
const seuls = process.argv[2]?.split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sujets = readdirSync('src/content/sujets').map((f) => {
  const d = yaml.parse(readFileSync(`src/content/sujets/${f}`, 'utf8').split(/^---$/m)[1]);
  return { id: f.replace('.mdx', ''), theme: d.theme };
}).filter((s) => !seuls || seuls.includes(s.id));

const profil = mkdtempSync(join(tmpdir(), 'og-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(200); } }

const onglet = async () => {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0; const attente = new Map(); let charge = () => {};
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Page.loadEventFired') charge(); attente.get(d.id)?.(d); attente.delete(d.id); };
  const send = (method, params = {}) => new Promise((r) => { const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const aller = async (url) => { const p = new Promise((r) => (charge = r)); await send('Page.navigate', { url }); await p; await sleep(250); };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }] });
  return { send, aller };
};

const carte = `(async () => {
  document.documentElement.removeAttribute('data-night');
  const art = document.querySelector('.sujet');
  const kicker = art.querySelector('.ouverture .kicker a').textContent;
  const titre = art.querySelector('h1').textContent;
  const accroche = art.querySelector('.accroche').textContent;
  const svg = art.querySelector('.explore-fig svg').cloneNode(true);
  svg.querySelector('.pins')?.remove();
  const src = art.querySelector('.explore-fig img.reel-fond')?.src; let fond; if (src) { fond = new Image(); fond.className = 'reel-fond'; await new Promise((r) => { fond.onload = fond.onerror = r; fond.src = src; }); if (!fond.naturalWidth) return 'image absente : ' + src + ' (reconstruire le site avant)'; }
  const st = document.createElement('style');
  st.textContent = '*{transition:none!important;animation:none!important} body>*:not(#og):not(svg.defs){display:none!important} #og{position:fixed;inset:0;display:grid;grid-template-columns:1.15fr 1fr;gap:30px;align-items:center;padding:56px 56px 56px 70px;background:var(--bg);color:var(--ink);z-index:99} #og .k{font:700 18px var(--font-ui);letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin:0 0 22px} #og h1{font-family:var(--font-title);font-size:' + (titre.length > 22 ? 58 : 74) + 'px;line-height:1.04;margin:0 0 24px;font-weight:500} #og .a{font-style:italic;font-size:26px;line-height:1.4;color:var(--ink-2);margin:0 0 34px} #og .m{font:600 20px var(--font-ui);letter-spacing:.34em;margin:0} #og .f{height:518px;min-width:0} #og .f svg{width:100%;height:100%}';
  document.head.append(st);
  const og = document.createElement('div'); og.id = 'og';
  og.innerHTML = '<div><p class="k"></p><h1></h1><p class="a"></p><p class="m">CURIOSA</p></div><div class="f" data-mode="thumb"></div>';
  og.querySelector('.k').textContent = kicker; og.querySelector('h1').textContent = titre; og.querySelector('.a').textContent = accroche;
  svg.classList.add('is-drawn'); const f = og.querySelector('.f');
  if (fond) { const boite = document.createElement('div'); boite.className = 'illu-wrap reel'; boite.dataset.mode = 'thumb'; boite.style.cssText = 'height:100%;aspect-ratio:600/640;margin:auto'; fond.style.position = 'absolute'; boite.append(fond); svg.style.position = 'relative'; boite.append(svg); f.append(boite); } else f.append(svg);
  // Les originaux partent : sinon les découpes (clip-path) pointeraient vers leurs copies masquées.
  [...document.body.children].forEach((e) => { if (!e.matches('svg.defs')) e.remove(); });
  document.body.append(og);
  await document.fonts.ready; return '';
})()`;

mkdirSync('public/og/fr', { recursive: true });
mkdirSync('public/vignettes/petites', { recursive: true });
const photo = async (o, fichier, options) => {
  const img = await o.send('Page.captureScreenshot', options);
  writeFileSync(fichier, Buffer.from(img.result.data, 'base64'));
};
const planche = async (o, s, langue) => {
  await o.aller(`${BASE}${lien(`/${s.theme}/${s.id}/`, langue)}`);
  const r = await o.send('Runtime.evaluate', { expression: carte, awaitPromise: true, returnByValue: true }), souci = r.result.exceptionDetails?.exception?.description ?? r.result.result.value;
  if (souci) { console.error(`${s.id} : ${souci}`); echecs++; return; }
  await sleep(250);
  await photo(o, `public/og/${langue === 'fr' ? 'fr/' : ''}${s.id}.jpg`, { format: 'jpeg', quality: 82 });
  if (langue === 'en') return; // la vignette, sans texte, sert aux deux langues
  await o.send('Runtime.evaluate', { expression: `(() => { const o = document.getElementById('og'), f = o.querySelector('.f');
    o.style.cssText = 'display:block;padding:0;width:562px;height:600px;right:auto;bottom:auto'; o.firstElementChild.remove(); f.style.cssText = 'width:562px;height:600px;background:color-mix(in oklab, var(--bg-2) 42%, var(--bg))'; })()` });
  await sleep(120);
  await photo(o, `public/vignettes/${s.id}.webp`, { format: 'webp', quality: 80, clip: { x: 0, y: 0, width: 562, height: 600, scale: 1 } });
  await photo(o, `public/vignettes/petites/${s.id}.webp`, { format: 'webp', quality: 78, clip: { x: 0, y: 0, width: 562, height: 600, scale: 0.6 } });
};

const file = sujets.flatMap((s) => [[s, 'fr'], [s, 'en']]); let echecs = 0;
await Promise.all(Array.from({ length: 4 }, async (_, i) => {
  const o = await onglet();
  if (i === 0 && (!seuls || seuls.includes('accueil'))) {
    for (const langue of ['fr', 'en']) {
    await o.aller(`${BASE}${lien('/', langue)}`);
    await o.send('Runtime.evaluate', { expression: `document.head.insertAdjacentHTML('beforeend','<style>*{transition:none!important;animation:none!important}</style>')` });
    await sleep(250);
    await photo(o, `public/og/${langue === 'fr' ? 'fr/' : ''}accueil.jpg`, { format: 'jpeg', quality: 82 });
    }
  }
  while (file.length) await planche(o, ...file.shift());
}));
console.log(`${sujets.length * 2 - echecs} cartes photographiées, ${echecs} échec(s)`);
chrome.kill();
await sleep(400);
try { rmSync(profil, { recursive: true, force: true }); } catch {}
process.exit(echecs ? 1 : 0);
