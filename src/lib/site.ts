export const SITE = 'https://dev.wefik.in';
/** The organisation that publishes the site. */
export const WEFIK = 'https://www.wefik.in/';
/** Opens an email to the team: how readers report errors and ask for pages. */
export const mailto = (subject: string, body = '') =>
  `mailto:info@wefik.in?subject=${encodeURIComponent(subject)}${body && `&body=${encodeURIComponent(body)}`}`;

/**
 * Preview builds include drafts and pages in review, and ask not to be indexed. Production is the
 * default, so forgetting a flag can never publish an unverified page.
 */
export const PREVIEW = process.env.WEFIK_ENV === 'preview';

/**
 * The parts of the site to build, as in WEFIK_SHARD=languages,protocols. The part `site` is every page
 * outside a domain. Unset means all of it. `wefik assemble` joins the parts.
 */
export const PARTS = process.env.WEFIK_SHARD ? process.env.WEFIK_SHARD.split(',') : undefined;
export const inBuild = (part: string) => !PARTS || PARTS.includes(part);

/**
 * The Open Graph card for a page. Content pages get one generated from their own data by
 * src/pages/og/[...slug].png.ts; everything else shares the site card. The path must match the
 * route that generates it.
 */
export const ogImage = (url: string, type = 'site') => (type === 'site' ? '/og/default.png' : `/og${url.slice(0, -1)}.png`);
