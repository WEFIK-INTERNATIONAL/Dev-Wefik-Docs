/** One page of every type, plus the pages that are not content. */
export const CONTENT = {
  reference: '/languages/javascript/builtins/array/reduce/',
  concept: '/protocols/http/caching/cache-control-semantics/',
  guide: '/protocols/http/caching/cache-headers-for-static-assets/',
  tutorial: '/languages/python/stdlib/collections/counting-with-counter/',
  recipe: '/languages/javascript/builtins/array/sum-an-array/',
  cheatsheet: '/languages/python/stdlib/collections/collections/',
};
export const SITE = {
  home: '/',
  domain: '/languages/',
  topic: '/languages/python/stdlib/collections/',
  emptyTopic: '/protocols/tls/',
  search: '/search/',
  theme: '/theme/',
  offline: '/offline/',
  accessibility: '/accessibility/',
  attribution: '/attribution/',
  notFound: '/no/such/page/',
};
export const ALL = { ...CONTENT, ...SITE };
