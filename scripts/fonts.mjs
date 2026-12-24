// Copie dans public/fonts uniquement les fichiers de polices utiles (latin, + latin étendu
// pour les polices de texte) et génère src/styles/fonts.css. À relancer si l'on change de police.
import fs from 'node:fs';
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const EXT = 'U+0100-0130,U+0132-0151,U+0154-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const F = [
  ['Fraunces Variable', '@fontsource-variable/fraunces', 'fraunces-latin-opsz-normal', 'normal', '100 900', LATIN],
  ['Fraunces Variable', '@fontsource-variable/fraunces', 'fraunces-latin-ext-opsz-normal', 'normal', '100 900', EXT],
  ['Fraunces Variable', '@fontsource-variable/fraunces', 'fraunces-latin-opsz-italic', 'italic', '100 900', LATIN],
  ['Literata Variable', '@fontsource-variable/literata', 'literata-latin-wght-normal', 'normal', '200 900', LATIN],
  ['Literata Variable', '@fontsource-variable/literata', 'literata-latin-ext-wght-normal', 'normal', '200 900', EXT],
  ['Literata Variable', '@fontsource-variable/literata', 'literata-latin-wght-italic', 'italic', '200 900', LATIN],
  ['Instrument Sans Variable', '@fontsource-variable/instrument-sans', 'instrument-sans-latin-wght-normal', 'normal', '400 700', LATIN],
  ['Jost Variable', '@fontsource-variable/jost', 'jost-latin-wght-normal', 'normal', '100 900', LATIN],
  ['Cedarville Cursive', '@fontsource/cedarville-cursive', 'cedarville-cursive-latin-400-normal', 'normal', '400', LATIN],
  ['Bodoni Moda Variable', '@fontsource-variable/bodoni-moda', 'bodoni-moda-latin-opsz-normal', 'normal', '400 900', LATIN],
  ['Barlow Condensed', '@fontsource/barlow-condensed', 'barlow-condensed-latin-500-normal', 'normal', '500', LATIN],
  ['Barlow Condensed', '@fontsource/barlow-condensed', 'barlow-condensed-latin-600-normal', 'normal', '600', LATIN],
  ['Cormorant Variable', '@fontsource-variable/cormorant', 'cormorant-latin-wght-normal', 'normal', '300 700', LATIN],
  ['Cormorant Variable', '@fontsource-variable/cormorant', 'cormorant-latin-wght-italic', 'italic', '300 700', LATIN],
  ['IBM Plex Mono', '@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal', 'normal', '500', LATIN],
  ['Archivo Variable', '@fontsource-variable/archivo', 'archivo-latin-wdth-normal', 'normal', '100 900', LATIN],
  ['Oswald Variable', '@fontsource-variable/oswald', 'oswald-latin-wght-normal', 'normal', '200 700', LATIN],
  ['Space Grotesk Variable', '@fontsource-variable/space-grotesk', 'space-grotesk-latin-wght-normal', 'normal', '300 700', LATIN],
  ['Sora Variable', '@fontsource-variable/sora', 'sora-latin-wght-normal', 'normal', '100 800', LATIN],
  ['Saira Variable', '@fontsource-variable/saira', 'saira-latin-wght-normal', 'normal', '100 900', LATIN],
];
fs.mkdirSync('public/fonts', { recursive: true });
let css = '/* Généré par scripts/fonts.mjs — ne pas modifier à la main. */\n';
for (const [fam, pkg, file, style, weight, range] of F) {
  fs.copyFileSync(`node_modules/${pkg}/files/${file}.woff2`, `public/fonts/${file}.woff2`);
  css += `@font-face{font-family:'${fam}';font-style:${style};font-display:swap;font-weight:${weight};src:url(/fonts/${file}.woff2) format('woff2');unicode-range:${range}}\n`;
}
fs.writeFileSync('src/styles/fonts.css', css);
console.log(`${F.length} fichiers copiés`);
