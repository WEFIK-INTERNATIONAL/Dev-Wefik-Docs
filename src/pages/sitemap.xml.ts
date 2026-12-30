import type { APIRoute } from 'astro';
import { corpus, indexable, visiblePages } from '@/lib/data.ts';
import { SITE } from '@/lib/site.ts';

/** Home, domains and every page that may be indexed. Empty topics are left out: they say nothing yet. */
export const GET: APIRoute = () => {
  const urls = [
    { path: '/' },
    ...[...corpus().vocab.domains.keys()].map((id) => ({ path: `/${id}/` })),
    // Only indexable (human-verified) pages belong in the sitemap; a noindex page must not be submitted.
    ...visiblePages().filter((page) => indexable(page.data)).map((page) => ({ path: page.url, date: page.data.last_verified })),
  ];
  const body = urls.map((u) => `<url><loc>${SITE}${u.path}</loc>${'date' in u && u.date ? `<lastmod>${u.date}</lastmod>` : ''}</url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, { headers: { 'content-type': 'application/xml' } });
};
