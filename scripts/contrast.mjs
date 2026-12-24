// Rapports de contraste WCAG des couleurs de texte de chaque univers (jour et soir).
import fs from 'node:fs';
const lum = (h) => { const c = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const f of ['accueil', 'espace', 'corps', 'histoire', 'terre', 'oceans', 'chimie', 'inventions', 'volcans', 'lumiere', 'vivant', 'meteo', 'et-si']) {
  const css = fs.readFileSync(`src/styles/themes/${f}.css`, 'utf8');
  const blocks = css.split('}').filter((b) => b.includes('--bg:'));
  blocks.forEach((b, i) => {
    const g = (k) => (b.match(new RegExp('--' + k + ':[ ]*(#[0-9a-f]{6})', 'i')) || [])[1];
    const bg = g('bg'), bg2 = g('bg-2');
    const out = ['ink', 'ink-2', 'accent', 'cool'].filter(g).map((k) => {
      const r = cr(g(k), bg), r2 = bg2 ? cr(g(k), bg2) : null;
      const flag = (v) => (v < 4.5 ? ' ⚠' : '');
      return `${k} ${r.toFixed(1)}${flag(r)}${r2 ? ` / bg-2 ${r2.toFixed(1)}${flag(r2)}` : ''}`;
    });
    console.log(`${f} ${i ? 'soir' : 'jour'}`.padEnd(15), out.join(' · '));
  });
}
