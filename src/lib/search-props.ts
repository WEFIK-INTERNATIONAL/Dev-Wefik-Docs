import { t } from '@/i18n/en.ts';
import { corpus, visiblePages } from './data.ts';
import { mailto } from './site.ts';

/** Props for the search island. Only the strings it shows are sent to the browser. */
export function searchProps() {
  const used = new Set(visiblePages().map((page) => page.data.domain as string));
  const domains = [...corpus().vocab.domains.values()].filter((domain) => used.has(domain.id));
  return {
    labels: {
      ...t.searchUi,
      search: t.searchDocs,
      notDocumented: t.notDocumented,
      unverified: t.unverified,
    },
    types: t.types,
    domains: Object.fromEntries(domains.map((domain) => [domain.id, domain.name])),
    requestUrl: mailto('Page request: '),
  };
}
