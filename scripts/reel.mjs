// Photographie les scènes 3D (src/reel) : une image par étape et une pour le schéma, dans public/reel.
// Prérequis : npm run build puis npm run preview. Usage : node scripts/reel.mjs [id,id…] [dossier de sortie]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import yaml from 'yaml';
const BASE = process.env.CURIOSA_URL ?? 'http://localhost:4322', CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = +(process.env.PORT_CDP ?? 9347 + (process.pid % 400));
const tous = readFileSync('src/data/reel.ts', 'utf8').match(/\[(.*?)\]/s)[1].match(/[\w-]+/g);
const ids = process.argv[2] && process.argv[2] !== 'tous' ? process.argv[2].split(',') : tous, OUT = process.argv[3] ?? 'public/reel';
const garde = process.env.ETAPES?.split(',').map(Number);
const infos = Object.fromEntries(readdirSync('src/content/sujets').map((f) => { const s = readFileSync(`src/content/sujets/${f}`, 'utf8'); return [f.replace('.mdx', ''), { theme: yaml.parse(s.split(/^---$/m)[1]).theme, n: Math.max(...[...s.matchAll(/etape=\{(\d)\}/g)].map((m) => +m[1])) }]; }));
mkdirSync(OUT, { recursive: true });
const profil = mkdtempSync(join(tmpdir(), 'reel-')), pause = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, '--no-first-run', '--window-size=1440,900', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await pause(200); } }
for (const id of ids) {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let k = 0; const att = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.consoleAPICalled' && /error|warn/.test(d.params.type)) console.log(id, d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 900)); att.get(d.id)?.(d.result); att.delete(d.id); };
  const send = (method, params = {}) => new Promise((r) => { att.set(++k, r); ws.send(JSON.stringify({ id: k, method, params })); });
  const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r?.exceptionDetails) console.log(id, r.exceptionDetails.exception?.description); return r?.result?.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: process.env.NUIT ? 'dark' : 'light' }] });
  await send('Page.navigate', { url: `${BASE}/fr/${infos[id].theme}/${id}/?reel=haut` });
  let pret = false; for (let i = 0; i < 80 && !pret; i++) { await pause(250); pret = await js(`!!document.querySelector('.reel.en-3d')?.reel`); }
  if (!pret) { console.log(id, 'scène non prête'); continue; }
  await pause(3500);
  for (let n = 0; n <= infos[id].n; n++) {
    if (garde && !garde.includes(n)) continue;
    const b = await js(`document.querySelector('.reel').reel.photo(1200, 1280, ${n}).then((c) => c.toDataURL('image/webp', ${n ? 0.84 : 0.88}))`);
    if (b) writeFileSync(`${OUT}/${id}-${n || 'schema'}.webp`, Buffer.from(b.split(',')[1], 'base64'));
  }
  console.log(id, await js(`Math.round(performance.getEntriesByName('sculpture')[0]?.duration ?? 0) + ' ms de sculpture'`), await js(`(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); })()`), infos[id].n + 1, 'images'); ws.close();
}
chrome.kill(); await pause(400); try { rmSync(profil, { recursive: true, force: true }); } catch {} process.exit(0);
