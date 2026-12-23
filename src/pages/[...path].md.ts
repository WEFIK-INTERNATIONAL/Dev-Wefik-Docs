/** Each page's source, frontmatter included, at its URL plus `.md`. */
import type { APIRoute } from 'astro';
import { visiblePages, type Page } from '@/lib/data.ts';

export const getStaticPaths = () =>
  visiblePages().map((page) => ({ params: { path: page.url.slice(1, -1) }, props: { page } }));

export const GET: APIRoute<{ page: Page }> = ({ props }) =>
  new Response(props.page.source, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
