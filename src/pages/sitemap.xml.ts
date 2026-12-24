import type { APIRoute } from 'astro';
import { THEMES } from '../data/themes';
import { lien } from '../lib/langue.mjs';
import { getSujets } from '../lib/sujets';

/** Chaque page, dans les deux langues, avec le lien vers sa jumelle. */
export const GET: APIRoute = async ({ site }) => {
  const chemins = ['/', '/echelles/', '/frise/', '/liens/', '/planches/', '/lexique/', '/a-propos/', ...THEMES.map((t) => `/${t.id}/`), ...(await getSujets('fr')).map((s) => `/${s.data.theme}/${s.id}/`)];
  const abs = (c: string) => new URL(import.meta.env.BASE_URL.replace(/\/$/, '') + c, site).href;
  const liens = (c: string) => (['en', 'fr'] as const).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(lien(c, l))}"/>`).join('');
  const urls = (['en', 'fr'] as const).flatMap((l) => chemins.map((c) => `  <url><loc>${abs(lien(c, l))}</loc>${liens(c)}</url>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
