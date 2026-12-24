import { getCollection, type CollectionEntry } from 'astro:content';
import { THEMES } from '../data/themes';
import { fr } from './fr.mjs';

export type Sujet = CollectionEntry<'sujets'>;

const deepFr = (v: any): any =>
  typeof v === 'string' ? fr(v) : Array.isArray(v) ? v.map(deepFr)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepFr(x)])) : v;

let cache: Sujet[] | null = null;
export async function getSujets(): Promise<Sujet[]> {
  if (cache) return cache;
  const all = (await getCollection('sujets')).map((s) => ({ ...s, data: deepFr(s.data) }));
  const order = THEMES.map((t) => t.id);
  cache = all.sort(
    (a, b) => order.indexOf(a.data.theme) - order.indexOf(b.data.theme) || a.data.ordre - b.data.ordre,
  );
  return cache;
}

export const urlOf = (s: Sujet) => `/${s.data.theme}/${s.id}/`;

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
