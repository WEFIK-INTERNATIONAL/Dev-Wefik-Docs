/**
 * One Open Graph card per content page, generated at build time from the page's own data.
 * The route matches the path src/lib/site.ts#ogImage builds, so BaseLayout and this file never drift.
 */
import type { APIRoute } from 'astro';
import { renderCard } from '../../../tooling/src/og.ts';
import { domainHue, trail, visiblePages, type Page } from '@/lib/data.ts';

export function getStaticPaths() {
  return visiblePages().map((page) => ({ params: { slug: page.url.slice(1, -1) }, props: { page } }));
}

export const GET: APIRoute = ({ props }) => {
  const { data } = props.page as Page;
  const crumbs = trail(data.domain, data.topic);
  const png = renderCard({
    kind: 'page',
    title: data.title,
    eyebrow: crumbs.slice(0, 2).map((crumb) => crumb.name).join(' › '),
    hue: domainHue(data.domain),
    confidence: data.confidence,
    checked: data.last_verified ?? undefined,
    targets: data.verified_against ?? [],
  });
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } });
};
