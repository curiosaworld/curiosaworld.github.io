// Photographie la grande scène de l'accueil : paysage et portrait, matin et soir, dans public/reel.
// Prérequis : npm run build puis npm run preview. Usage : node scripts/accueil.mjs [dossier de sortie] [univers]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const BASE = process.env.CURIOSA_URL ?? 'http://localhost:4322', CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9351, OUT = process.argv[2] ?? 'public/reel', UNIVERS = process.argv[3], NOM = UNIVERS ? `ouverture-${UNIVERS}` : 'accueil';
mkdirSync(OUT, { recursive: true });
const profil = mkdtempSync(join(tmpdir(), 'accueil-')), pause = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, '--no-first-run', '--use-angle=d3d11', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await pause(200); } }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let k = 0; const att = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.consoleAPICalled' && /error|warn/.test(d.params.type)) console.log(d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1500)); att.get(d.id)?.(d.result); att.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { att.set(++k, r); ws.send(JSON.stringify({ id: k, method, params })); });
const js = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r?.exceptionDetails) console.log(r.exceptionDetails.exception?.description); return r?.result?.value; };
await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${BASE}/${UNIVERS ? `${UNIVERS}/` : ''}?reel=haut` });
let pret = false; for (let i = 0; i < 80 && !pret; i++) { await pause(250); pret = await js(`!!document.querySelector('.ouverture-scene.en-3d')?.reel`); }
if (!pret) console.log('scène non prête');
else for (const [nom, l, h] of [['paysage', 1920, 1080], ['portrait', 900, 1800]]) for (const soir of [false, true]) {
  await js(`document.documentElement.toggleAttribute('data-night', ${soir})`); await pause(150);
  const b = await js(`document.querySelector('.ouverture-scene').reel.photo(${l}, ${h}, 1, 6).then((c) => c.toDataURL('image/webp', 0.82))`);
  writeFileSync(`${OUT}/${NOM}-${nom}-${soir ? 'soir' : 'jour'}.webp`, Buffer.from(b.split(',')[1], 'base64'));
}
console.log('images photographiées'); chrome.kill(); await pause(400); try { rmSync(profil, { recursive: true, force: true }); } catch {} process.exit(0);
