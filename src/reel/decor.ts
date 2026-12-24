/* Petite boîte à outils des planches peintes : courbes, contours, nuages éclairés, roches. */
type P = [number, number];
const f = (n: number) => { const s = String(+n.toFixed(5)); return /[.e]/.test(s) ? s : `${s}.0`; };
const v = (p: P) => `vec2(${f(p[0])}, ${f(p[1])})`;

/** Courbe douce passant par les points : float nom(float x). */
export const profil = (nom: string, pts: P[]) => {
  const m = pts.map((_, i) => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  const bouts = pts.slice(0, -1).map((a, i) => { const b = pts[i + 1], l = b[0] - a[0], d = b[1] - a[1], p = m[i] * l, q = m[i + 1] * l;
    return [`vec4(${f(a[1])}, ${f(p)}, ${f(3 * d - 2 * p - q)}, ${f(p + q - 2 * d)})`, `vec2(${f(a[0])}, ${f(l)})`]; });
  // Un seul calcul à la fin, sans sortie anticipée : la carte graphique prépare la scène bien plus vite.
  return `float ${nom}(float x){ vec4 c = ${bouts[0][0]}; vec2 o = ${bouts[0][1]}; ${bouts.slice(1).map((b, i) => `if (x >= ${f(pts[i + 1][0])}) { c = ${b[0]}; o = ${b[1]}; }`).join(' ')} float t = clamp((x - o.x) / o.y, 0.0, 1.0); return c.x + t * (c.y + t * (c.z + t * c.w)); }\n`;
};
/** Chemin souple : vec2 nom(vec2 p) donne la distance et la longueur parcourue. */
export const voie = (nom: string, pts: P[], pas = 4) => {
  const s: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [pts[Math.max(i - 1, 0)], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]];
    for (let k = 0; k < pas; k++) { const t = k / pas, g = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); s.push([g(0), g(1)]); } }
  s.push(pts[pts.length - 1]);
  let l = 0; const n = s.length, L = s.map((p, i) => (i ? (l += Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1])) : 0));
  return `const float ${nom}L = ${f(l)};\nvec2 ${nom}(vec2 p){ vec2 v[${n}] = vec2[${n}](${s.map(v).join(', ')}); float l[${n}] = float[${n}](${L.map(f).join(', ')}); vec2 r = vec2(1e4, 0.0); for (int i = 0; i < ${n - 1}; i++) { vec2 d = seg2(p, v[i], v[i + 1]); if (d.x < r.x) r = vec2(d.x, mix(l[i], l[i + 1], d.y)); } return r; }\n`;
};
/** Contour fermé : distance signée, négative à l'intérieur. */
export const forme = (nom: string, pts: P[]) => { const n = pts.length;
  return `float ${nom}(vec2 p){ vec2 v[${n}] = vec2[${n}](${pts.map(v).join(', ')}); float d = 1e8, s = 1.0; for (int i = 0; i < ${n}; i++) { vec2 a = v[i], b = v[(i + ${n - 1}) % ${n}], e = b - a, w = p - a, q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0); d = min(d, dot(q, q)); bvec3 c = bvec3(p.y >= a.y, p.y < b.y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; } return s * sqrt(d); }\n`; };
/** À partir d'une densité float D(vec2 p), une fumée ou un nuage éclairé : vec4 nom(p, L, soleil, ombre). L : direction de la lumière, y vers le bas. */
export const eclairer = (nom: string, D: string, bosse = 2.6) => `vec4 ${nom}(vec2 p, vec2 L, vec3 so, vec3 am){ float d = ${D}(p); if (d <= 0.0) return vec4(0.0); float o = 0.0; for (int i = 1; i < 5; i++) { float s = float(i); o += max(${D}(p + L * s * s * 2.4) - d * 0.75, 0.0) * s; }
  vec2 g = vec2(d - ${D}(p + vec2(2.6, 0.0)), d - ${D}(p + vec2(0.0, 2.6))); vec3 N = normalize(vec3(g * ${f(bosse)}, 0.5)); float k = max(dot(N, normalize(vec3(L, 0.55))), 0.0); return vec4(so * (k * 0.80 + 0.20) * (0.18 + 0.82 * exp(-o * 0.30)) + am * (0.75 + 0.35 * -N.y + 0.2), smoothstep(0.0, 0.32, d)); }\n`;

/** Points d'un tracé SVG absolu (M, C, L, Z) : le relief suit exactement le dessin. */
export const trace = (d: string, pas = 5): P[] => { const o: P[] = []; let c = '', n: number[] = [], x = 0, y = 0;
  for (const t of d.match(/[MCLZ]|-?[\d.]+/g) ?? []) { if (/[MCLZ]/.test(t)) { c = t; n = []; continue; } n.push(+t);
    if (c !== 'C' && n.length === 2) { [x, y] = n; o.push([x, y]); n = []; }
    if (c === 'C' && n.length === 6) { const [a, b, e, g, h, i] = n; for (let k = 1; k <= pas; k++) { const q = k / pas, r = 1 - q; o.push([r * r * r * x + 3 * r * r * q * a + 3 * r * q * q * e + q * q * q * h, r * r * r * y + 3 * r * r * q * b + 3 * r * q * q * g + q * q * q * i]); } [x, y] = [h, i]; n = []; } }
  return o; };
/** Tuyau : vec3 nom(vec2 p) = écart à l'axe (x, y) et longueur parcourue ; const nomL. */
export const conduit = (nom: string, pts: P[]) => { const n = pts.length; let l = 0; const L = pts.map((p, i) => (i ? (l += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0));
  return `const float ${nom}L = ${f(l)};\nvec3 ${nom}(vec2 p){ vec3 v[${n}] = vec3[${n}](${pts.map((p, i) => `vec3(${f(p[0])}, ${f(p[1])}, ${f(L[i])})`).join(', ')}); vec3 r = vec3(1e3, 0.0, 0.0); float m = 1e8; for (int i = 0; i < ${n - 1}; i++) { vec2 d = v[i + 1].xy - v[i].xy, q = p - v[i].xy; float k = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); q -= d * k; float s = dot(q, q); if (s < m) { m = s; r = vec3(q, mix(v[i].z, v[i + 1].z, k)); } } return r; }\n`; };
/** Tableau constant de vec4. */
export const table = (nom: string, t: number[][]) => `const vec4 ${nom}[${t.length}] = vec4[${t.length}](${t.map((a) => `vec4(${a.map(f).join(', ')})`).join(', ')});\n`;

/** Matières vivantes : lumière qui traverse un peu la chair, liseré, reflet humide. */
export const vivant = /* glsl */ `
const vec3 LU = vec3(-0.46, 0.60, 0.655);
vec3 rond(vec2 v, float r){ vec2 q = v / r; float d = min(dot(q, q), 1.0); return normalize(vec3(q.x, -q.y, sqrt(1.0 - d) + 0.03)); }
vec3 bossele(vec3 n, vec2 q, float k){ float a = nua(q), b = nua(q + vec2(0.010, 0.0)), c = nua(q + vec2(0.0, 0.010)); return normalize(n + vec3((a - b) * k, (c - a) * k, 0.0)); }
vec3 chair(vec3 n, vec3 col, float br, float re){ float w = max(dot(n, LU) * 0.68 + 0.32, 0.0); vec3 c = col * (w * w * 1.22 + 0.075) + col * col * pow(1.0 - max(n.z, 0.0), 2.0) * 0.7; return c + vec3(1.0, 0.94, 0.88) * pow(max(dot(n, normalize(LU + vec3(0.0, 0.0, 1.0))), 0.0), br) * re; }
/** Membre arrondi (segment effilé), fondu avec ce qui précède : distance D et normale N. */
void membre(inout float D, inout vec3 N, vec2 p, vec2 a, vec2 b, float ra, float rb, float k){ vec2 q = p - a, e = b - a; float t = clamp(dot(q, e) / dot(e, e), 0.0, 1.0); q -= e * t; float r = mix(ra, rb, t), d = length(q) - r; vec3 n = rond(q, r + 0.3); float h = clamp(0.5 + 0.5 * (D - d) / k, 0.0, 1.0); D = mix(D, d, h) - k * h * (1.0 - h); N = normalize(mix(N, n, h) + vec3(0.0, 0.0, 0.001)); }
/** Fond de microscope : lueur et particules hors de la mise au point. */
vec3 champ(vec2 p, vec3 a, vec3 b){ float r = length((p - vec2(210.0, 170.0)) / vec2(620.0, 640.0)); vec3 c = mix(a, b, smoothstep(0.0, 0.95, r)) * (0.80 + 0.45 * B(p * 0.0016 + uT * 0.0008, 2.0).r); for (int k = 0; k < 2; k++) { float K = float(k), e = 74.0 + K * 46.0; vec2 q = (p + vec2(uT * (1.2 + K), uT * 0.7)) / e, i = floor(q); vec2 o = vec2(h2(i + 1.0 + K), h2(i + 4.0)) * 0.6 + 0.2; float h = h2(i + 8.0), R = (6.0 + 14.0 * h) ; float d = length((fract(q) - o) * e); c += a * smoothstep(R, R * 0.72, d) * (0.10 + 0.22 * smoothstep(R * 0.5, R, d)) * step(0.45, h); } return c; }
`;

/** Matières d'atelier (après decor et vivant) : bois, métal, papier de plan, pièces assemblées. */
export const atelier = /* glsl */ `
vec3 objet(vec3 n, vec3 col, float br, float re){ float l = max(dot(n, LU), 0.0); return col * (l * 1.10 + 0.15 + 0.10 * max(n.y, 0.0)) + vec3(1.0, 0.95, 0.88) * pow(max(dot(n, normalize(LU + vec3(0.0, 0.0, 1.0))), 0.0), br) * re; }
/** Métal : la couleur teinte des reflets de fenêtre et de sol. */
vec3 metal(vec3 n, vec3 col){ float h = n.y * 0.5 + 0.5; float e = 0.10 + 0.50 * smoothstep(0.35, 0.95, h) + 0.95 * smoothstep(0.62, 0.72, h) * smoothstep(0.90, 0.78, h) + 0.22 * smoothstep(0.30, 0.05, h); return col * (e + 0.55 * max(dot(n, LU), 0.0)) + vec3(1.0, 0.96, 0.90) * pow(max(dot(n, normalize(LU + vec3(0.0, 0.0, 1.0))), 0.0), 60.0) * 0.55; }
/** Bois, fibres le long de x : couleur, et creux dans w. */
vec4 bois(vec2 q, vec3 t){ q.y += (B(vec2(q.x * 0.0022, q.y * 0.006), 1.0).r - 0.5) * 14.0; float f = B(vec2(q.x * 0.0022, q.y * 0.042)).b, g = B(vec2(q.x * 0.006, q.y * 0.12) + 0.3).a, a = 0.5 + 0.5 * sin(q.y * 0.55 + B(vec2(q.x * 0.002, q.y * 0.010) + 0.6, 1.0).r * 22.0); return vec4(t * (0.46 + 0.42 * f + 0.26 * g + 0.18 * a) * (0.88 + 0.24 * B(q * 0.004, 1.0).g), f * 0.7 + g * 0.3); }
float pave(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
vec3 biseau(vec2 q, vec2 b, float w){ vec2 d = abs(q) - b + w; return normalize(vec3(sign(q.x) * max(d.x, 0.0) / w * 0.95, -sign(q.y) * max(d.y, 0.0) / w * 0.95, 0.72)); }
void ombre(inout vec3 c, float d, float l, float a){ c *= 1.0 - a * smoothstep(l, 0.0, d); }
/** Poutre : o centre, b demi-dimensions ; fibres verticales si v = 1. */
void poutre(inout vec3 c, vec2 p, vec2 o, vec2 b, float v, vec3 t){ vec2 q = p - o; float d = pave(q, b, 1.6); if (d > 14.0) return; ombre(c, pave(q - vec2(4.0, 5.0), b, 2.0), 9.0, 0.45); vec2 g = v > 0.5 ? q.yx : q; vec4 w = bois(g + o * 1.7, t); vec3 n = biseau(q, b, 3.2); n = normalize(n + vec3(v, 1.0 - v, 0.0) * (w.w - 0.5) * 0.9); c = mix(c, objet(n, w.rgb, 18.0, 0.10), net(d)); }
/** Tige ronde de a à b. */
void tige(inout vec3 c, vec2 p, vec2 a, vec2 b, float r, vec3 col, float me){ vec2 s = seg2(p, a, b); float d = s.x - r; if (d > 10.0) return; ombre(c, seg(p - vec2(3.0, 4.0), a, b) - r, 7.0, 0.40); vec3 n = rond(p - mix(a, b, s.y), r + 0.25); c = mix(c, mix(objet(n, col * (0.8 + 0.4 * B(vec2(s.y * length(b - a) * 0.006, a.x)).r), 20.0, 0.18), metal(n, col), me), net(d)); }
/** Papier bleu des plans : trame, plis, bords usés. */
vec3 plan(vec2 p){ float n = B(p * 0.0035).b, g = B(p * 0.016).a; vec3 c = mix(vec3(0.020, 0.075, 0.190), vec3(0.036, 0.120, 0.275), n) * (0.86 + 0.24 * g); vec2 q = abs(fract(p / 20.0 + 0.5) - 0.5) * 20.0, w = abs(fract(p / 100.0 + 0.5) - 0.5) * 100.0; c += vec3(0.10, 0.20, 0.33) * (smoothstep(0.9, 0.2, min(q.x, q.y)) * 0.16 + smoothstep(1.0, 0.2, min(w.x, w.y)) * 0.20); float u = p.x - 300.0 + 1.5 * sin(p.y * 0.02), v = p.y - 322.0 + 1.5 * sin(p.x * 0.017); c *= 1.0 + 0.16 * exp(-abs(u + 2.0) * 0.30) - 0.20 * exp(-abs(u - 1.0) * 0.14) + 0.14 * exp(-abs(v + 2.0) * 0.30) - 0.18 * exp(-abs(v - 1.0) * 0.14); c *= 1.18 - 0.62 * smoothstep(120.0, 480.0, length((p - vec2(230.0, 230.0)) * vec2(1.0, 0.92))); return c * mix(1.0, 0.72, uNuit); }
/** Médaillon : liseré de métal ; renvoie la couverture de l'intérieur. */
float medaillon(inout vec3 c, vec2 p, vec2 o, float r, float a){ float l = length(p - o); c *= 1.0 - 0.45 * smoothstep(r + 22.0, r, l) * a; vec2 u = (p - o) / max(l, 1.0); c = mix(c, vec3(0.66, 0.60, 0.52) * (0.20 + 0.80 * pow(0.5 + 0.5 * dot(u, vec2(-0.6, -0.8)), 2.0)), net(abs(l - r) - 2.6) * a); return net(l - r + 1.5) * a; }
`;

export const decor = /* glsl */ `
float relief(vec2 q){ q += 0.022 * sin(q.yx * vec2(21.0, 29.0) + 1.3); return B(q).b * 0.6 + B(q * vec2(2.3, 1.6) + 0.31).b * 0.3 + B(q * 5.0).r * 0.16; }
float vol(vec2 q){ return B(q, 1.5).g * 0.60 + B(q * 2.3 + 0.2, 1.5).g * 0.30 + B(q * 5.3, 1.0).r * 0.11; }
/** Volutes larges, sans grain : nuages et panaches. */
float nua(vec2 q){ vec2 w = (B(q * 0.6 + 0.3, 3.0).rb - 0.5) * 0.06; return B(q + w, 2.5).g * 0.62 + B(q * 2.1 + w + 0.2, 2.0).g * 0.27 + B(q * 4.6 + 0.5, 1.5).g * 0.13; }
/** Lumière sur une matière bosselée (x) et relief au point (y). */
vec2 bosses(vec2 p, vec2 e, vec3 L, float k){ float g = relief(p * e), a = relief((p + vec2(1.2, 0.0)) * e), b = relief((p + vec2(0.0, 1.2)) * e); return vec2(max(dot(normalize(vec3((g - a) * k, (b - g) * k, 1.0)), normalize(L)), 0.0), g); }
/** Corps rond en travers, entre deux courbes : normale (y vers le haut) et couverture. */
vec4 fuseau(float y, float h, float b, float pente){ float v = clamp((y - 0.5 * (h + b)) / max(0.5 * (b - h), 0.01), -1.0, 1.0); return vec4(normalize(vec3(pente, -v, sqrt(max(1.0 - v * v, 0.0)) + 0.02)), net(max(h - y, y - b))); }
vec3 ciel(vec2 p, float hz, vec3 bas, vec3 haut, float nu){ float h = clamp(1.0 - p.y / hz, 0.0, 1.0); vec3 c = mix(bas, mix(mix(bas, haut, 0.45), haut, smoothstep(0.15, 1.0, h)), smoothstep(0.0, 0.40, h)); float n = B(vec2(p.x * 0.0011 + uT * 0.0010, p.y * 0.0052)).r + B(vec2(p.x * 0.0037 + uT * 0.0018, p.y * 0.014) + 0.4).r * 0.42; return c + smoothstep(0.72, 1.08, n) * nu * mix(vec3(0.42, 0.36, 0.30), vec3(0.03, 0.03, 0.04), uNuit); }
/** Points dispersés sur une grille : couverture, éclat propre à chacun. */
vec2 semis(vec2 p, float e, float r, float densite){ vec2 q = p / e, i = floor(q); float a = h2(i + 0.7), b = h2(i + 4.1), c = h2(i + 8.3); if (c > densite) return vec2(0.0); float R = r * (0.5 + 0.7 * fract(c * 37.0)); vec2 o = vec2(a, b) * (1.0 - 2.0 * R / e) + R / e; return vec2(net(length((fract(q) - o) * e) - R), fract(c * 91.0)); }
`;
