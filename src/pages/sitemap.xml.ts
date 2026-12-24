import type { APIRoute } from 'astro';
import { THEMES } from '../data/themes';
import { getSujets, urlOf } from '../lib/sujets';

export const GET: APIRoute = async ({ site }) => {
  const chemins = ['/', '/echelles/', '/frise/', '/liens/', '/planches/', '/lexique/', '/a-propos/', ...THEMES.map((t) => `/${t.id}/`), ...(await getSujets()).map(urlOf)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${chemins.map((c) => `  <url><loc>${new URL(import.meta.env.BASE_URL.replace(/\/$/, '') + c, site).href}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
