import type { APIRoute } from 'astro';
import { SITE } from '@/lib/site.ts';

/** Crawlers are welcome, AI crawlers included: docs/05-ai/01-machine-readable-contract.md. */
export const GET: APIRoute = () => new Response(`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
