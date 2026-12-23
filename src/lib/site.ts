export const SITE = 'https://dev.wefik.in';
/** The organisation that publishes the site. */
export const WEFIK = 'https://www.wefik.in/';
export const REPO = 'https://github.com/WEFIK-INTERNATIONAL/Dev-Wefik-Docs';

/**
 * Preview builds include drafts and pages in review, and ask not to be indexed. Production is the
 * default, so forgetting a flag can never publish an unverified page.
 */
export const PREVIEW = process.env.WEFIK_ENV === 'preview';
