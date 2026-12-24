/** The Open Graph card for pages outside the corpus (home, search, 404). Shows the domains and which have pages. */
import type { APIRoute } from 'astro';
import { renderCard } from '../../../tooling/src/og.ts';
import { corpus, pagesUnder } from '@/lib/data.ts';
import { t } from '@/i18n/en.ts';

export const GET: APIRoute = () => {
  const domains = [...corpus().vocab.domains.values()].map((domain) => ({
    name: domain.name,
    covered: pagesUnder(domain.id).length > 0,
  }));
  const png = renderCard({ kind: 'site', title: t.tagline, domains });
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } });
};
