import { defineMiddleware } from 'astro:middleware';
import { langueDe, traduirePage } from './lib/langue.mjs';

/** Chaque page sort dans la langue de son adresse : anglais à la racine, français sous /fr/. */
export const onRequest = defineMiddleware(async (ctx, next) => {
  const r = await next();
  if (!r.headers.get('content-type')?.includes('text/html')) return r;
  return new Response(traduirePage(await r.text(), langueDe(ctx.url)), { status: r.status, headers: r.headers });
});
