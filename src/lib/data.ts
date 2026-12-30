/** What pages and layouts need to know about the corpus, on top of the shared tooling. */
import { gradePage } from '../../tooling/src/grade/grade.ts';
import { isPublic, loadCorpus, type Corpus, type Page } from '../../tooling/src/lib/corpus.ts';
import { splitEntity, type Domain, type Topic } from '../../tooling/src/lib/vocab.ts';
import { inBuild, PREVIEW } from './site.ts';
import { pruneNav, type NavEntry } from './nav.ts';

export type { Page };
export type { NavEntry };
export { pageUrl } from '../../tooling/src/lib/corpus.ts';
export { isStale } from '../../tooling/src/grade/grade.ts';

let cached: Corpus | undefined;
/** Cached for a build. The dev server re-reads it, so edits show up without a restart. */
export const corpus = (): Corpus => (import.meta.env?.DEV ? loadCorpus() : (cached ??= loadCorpus()));

export const isVisible = (page: Pick<Page, 'data'>) => PREVIEW || isPublic(page.data.status);
/**
 * Whether a content page may be indexed by search engines. Only a human-verified page qualifies: machine-
 * extracted pages publish as `confidence: unverified` and stay noindex until a volunteer verifies them, so that
 * a wrong extracted page cannot drag the whole domain's ranking down before anyone has checked it. Flipping a
 * page to `confidence: verified` (via `wefik verify`) makes it indexable. Archived pages are never indexed.
 */
export const indexable = (data: Pick<Page['data'], 'status' | 'confidence'>) =>
  isPublic(data.status) && data.status !== 'archived' && data.confidence === 'verified';
export const visiblePages = () => corpus().pages.filter(isVisible);
/** The visible pages this build renders. Fewer than all of them when it builds only part of the site. */
export const builtPages = () => visiblePages().filter((page) => inBuild(page.data.domain));

export const topicKey = (page: Page) => `${page.data.domain}/${page.data.topic}`;
/** Pages in a topic, or anywhere below it. */
export const pagesUnder = (key: string) =>
  visiblePages().filter((page) => topicKey(page) === key || topicKey(page).startsWith(`${key}/`));

/**
 * A domain or topic with at least one page the current build renders under it. An empty category's
 * landing page is still BUILT — the coverage map links every declared category, so the page must exist —
 * but it is marked `noindex` and dropped from the home page, a parent's child list, and the nav tree, so a
 * hollow page is never indexed and never clutters navigation (ADR-0020). It rejoins all three on its own
 * once a page under it is published. In a preview build drafts count, so nothing is hidden there.
 */
export const isBuiltCategory = (key: string) => pagesUnder(key).length > 0;

/** The topic nav for a page at `url`: its own branch and ancestors, off-path siblings collapsed to a link
 * (see nav.ts). Bounded by the page's path and its own topic, so nav bytes do not grow with the corpus. */
export function navTree(domainId: string, url: string): NavEntry[] {
  const { domains, topics } = corpus().vocab;
  const domain = domains.get(domainId);
  if (!domain) return [];
  return pruneNav(
    domain.topics.map((path) => `${domainId}/${path}`),
    url,
    topics,
    visiblePages(),
  );
}

export interface Crumb {
  name: string;
  url: string;
}

/** Domain, then each topic level down to `path`. */
export function trail(domain: string, path = ''): Crumb[] {
  const { domains, topics } = corpus().vocab;
  const crumbs: Crumb[] = [{ name: domains.get(domain)?.name ?? domain, url: `/${domain}/` }];
  const parts = path.split('/').filter(Boolean);
  parts.forEach((slug, i) => {
    const key = `${domain}/${parts.slice(0, i + 1).join('/')}`;
    crumbs.push({ name: topics.get(key)?.name ?? slug, url: `/${key}/` });
  });
  return crumbs;
}

export interface EntityRef {
  id: string;
  /** The page title when documented, otherwise the name as the entity id spells it. */
  name: string;
  /** Where it lives, for a name such as `prototype.map` that says little alone. */
  context: string;
  page?: Page;
}

export function entityRef(id: string): EntityRef {
  const { topic, name } = splitEntity(id);
  const page = visiblePages().find((p) => p.data.entities?.includes(id));
  const [domain = '', ...path] = topic.split('/');
  const crumbs = trail(domain, path.join('/'));
  const context = crumbs.slice(1).map((crumb) => crumb.name).reverse().join(', ');
  return { id, name: page?.data.title ?? name, context, page };
}

/** The entity ids that a reference-grade page documents. Recomputed per call; the corpus is small. */
function documentedEntities(): Set<string> {
  return new Set(
    corpus()
      .pages.filter((page) => page.data.type === 'reference' && gradePage(corpus(), page).level === 'reference')
      .flatMap((page) => page.data.entities ?? []),
  );
}

/** Coverage of a topic, or undefined when its entities were never listed (coverage rule C4). */
export function coverage(key: string): { done: number; total: number } | undefined {
  const universe = corpus().vocab.universes.get(key);
  if (!universe) return undefined;
  const documented = documentedEntities();
  const done = universe.entities.filter((entity) => documented.has(`${key}#${entity.name}`)).length;
  return { done, total: universe.universe_size };
}

export interface CoverageCell {
  name: string;
  tranche: number;
  prominence: number;
  documented: boolean;
}

/** Every declared entity in a topic, with whether it is documented — one cell each on the coverage map. */
export function coverageEntities(key: string): CoverageCell[] | undefined {
  const universe = corpus().vocab.universes.get(key);
  if (!universe) return undefined;
  const documented = documentedEntities();
  return universe.entities
    .map((entity) => ({ name: entity.name, tranche: entity.tranche ?? 9, prominence: entity.prominence ?? 0, documented: documented.has(`${key}#${entity.name}`) }))
    .sort((a, b) => a.tranche - b.tranche || b.prominence - a.prominence);
}

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * A stable hue for a domain, derived from its position in the taxonomy so new domains get one
 * without a hand-assigned colour. Never the sole carrier of meaning: the domain name is always
 * shown beside it. The lightness and chroma that turn this into a token live in tokens.css.
 */
export function domainHue(domainId: string): number {
  const ids = [...corpus().vocab.domains.keys()];
  const i = ids.indexOf(domainId);
  return i < 0 ? 215 : Math.round(((i * 360) / ids.length + 205) % 360);
}

/**
 * Maps every domain to its hue as static CSS, so a page sets its accent with a `data-domain`
 * attribute instead of an inline `style` — the site's CSP forbids inline style attributes.
 * Rendered once in a hashed `<style>`; the hue stays derived from {@link domainHue}.
 */
export function domainAccentCss(): string {
  return [...corpus().vocab.domains.keys()]
    .map((id) => `[data-domain="${id}"]{--domain-h:${domainHue(id)}}`)
    .join('');
}

/** Escapes text and renders `inline code`, the only markup table cells written in YAML support. */
export const inlineCode = (text: string) =>
  text
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
    .replace(/`([^`]+)`/g, '<code>$1</code>');

export type { Domain, Topic };
