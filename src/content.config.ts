import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Un sujet = un fichier MDX dans src/content/sujets/ + une illustration
 * dans src/illustrations/<même nom>.astro. Rien d'autre à toucher.
 */
const schema = z.object({
    titre: z.string(),
    theme: z.enum(['espace', 'corps', 'histoire', 'terre', 'oceans', 'chimie', 'inventions', 'volcans', 'lumiere', 'vivant', 'meteo', 'et-si']),
    ordre: z.number(),
    accroche: z.string(),
    /** Texte alternatif décrivant l'illustration principale. */
    alt: z.string(),
    /** Phrases étonnantes pour « La curiosité du jour » sur l'accueil. */
    curiosites: z.array(z.string()).min(1),
    explorer: z.object({
      titre: z.string(),
      parties: z.array(z.object({ id: z.string(), nom: z.string(), texte: z.string() })),
    }),
    perspective: z.array(z.object({ chiffre: z.string(), legende: z.string(), texte: z.string() })).min(1).max(2),
    saviez: z.string(),
    frise: z.array(z.object({ date: z.string(), texte: z.string() })),
    fil: z.array(z.object({ vers: z.string(), phrase: z.string() })).length(3),
    sources: z.array(z.object({ titre: z.string(), editeur: z.string(), url: z.string().url().optional() })).min(2).max(10),
    lexique: z.record(z.string(), z.object({
      mot: z.string(),
      def: z.string(),
      picto: z.string().optional(),
    })).default({}),
});
const sujets = defineCollection({ loader: glob({ pattern: '*.mdx', base: './src/content/sujets' }), schema });
/** Les mêmes planches en anglais : mêmes noms de fichiers, mêmes clés, mêmes étapes. */
const sujetsEn = defineCollection({ loader: glob({ pattern: '*.mdx', base: './src/content/sujets-en' }), schema });

export const collections = { sujets, sujetsEn };
