import type { APIRoute } from 'astro';
import touchIcon from '../../assets/brand/apple-touch-icon-180.png';
import maskable from '../../assets/brand/maskable-512.png';
import { t } from '@/i18n/en.ts';

/** Generated, so that it can name the icons by their hashed addresses. */
export const GET: APIRoute = () =>
  Response.json({
    name: t.siteName,
    short_name: t.shortName,
    description: t.homeDescription,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    icons: [
      { src: touchIcon.src, sizes: '180x180', type: 'image/png' },
      { src: maskable.src, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  });
