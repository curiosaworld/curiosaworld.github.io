import { getCollection, type CollectionEntry } from 'astro:content';
import { THEMES } from '../data/themes';
import { fr } from './fr.mjs';
import { lien } from './langue.mjs';

export type Langue = 'fr' | 'en';
export type Sujet = CollectionEntry<'sujets'> & { langue: Langue };

const deepFr = (v: any): any =>
  typeof v === 'string' ? fr(v) : Array.isArray(v) ? v.map(deepFr)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepFr(x)])) : v;

const cache: Partial<Record<Langue, Sujet[]>> = {};
export async function getSujets(langue: Langue): Promise<Sujet[]> {
  const deja = cache[langue];
  if (deja) return deja;
  const all = langue === 'fr'
    ? (await getCollection('sujets')).map((s) => ({ ...s, langue, data: deepFr(s.data) }) as Sujet)
    : (await getCollection('sujetsEn')).map((s) => ({ ...s, langue }) as unknown as Sujet);
  const order = THEMES.map((t) => t.id);
  return (cache[langue] = all.sort(
    (a, b) => order.indexOf(a.data.theme) - order.indexOf(b.data.theme) || a.data.ordre - b.data.ordre,
  ));
}

export const urlOf = (s: Sujet): string => lien(`/${s.data.theme}/${s.id}/`, s.langue);

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export function sectionTitles(body: string): string[] {
  return [...body.matchAll(/<Section\b[^>]*titre="([^"]*)"/g)].map((m) => m[1]);
}
