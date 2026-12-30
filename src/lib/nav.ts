/**
 * Per-page topic navigation, pruned to the page's own branch.
 *
 * A content page's nav must carry its ancestors and its own topic — never the whole domain. Shipping the
 * whole domain made nav bytes grow linearly with the corpus (the same shape as the old per-page _headers
 * rule-count bug): invisible while the corpus is small, a budget breach at a few thousand pages. `pruneNav`
 * expands only the topics on the page's path and collapses every off-path sibling to a bare link to its own
 * index, so a page's nav size depends on its path and its own topic — not on how large other topics grow.
 *
 * This module is deliberately free of Astro and app imports so it can be unit-tested directly (and so the
 * nav-scaling gate can feed it a fixture corpus at two very different sizes).
 */
export interface NavEntry {
  /** Topic key, `{domain}/{path}`. */
  key: string;
  name: string;
  /** True when the page being rendered is this topic's own index. */
  current: boolean;
  /** Set only for a branch on the page's path (ancestor or current topic): that topic's own pages. */
  pages?: { url: string; title: string; current: boolean }[];
  /** Set only for a branch on the page's path: its expanded child topics. */
  children?: NavEntry[];
}

interface NavTopic {
  name: string;
  domain: string;
  children: string[];
}
interface NavPage {
  url: string;
  data: { domain: string; topic: string; title: string };
}

/**
 * Prune a domain's topic tree to the branch that leads to `url`. On-path topics expand (their pages and child
 * topics); off-path topics become a bare link (no pages, no children in the markup). A topic with no built
 * page under it is omitted (never a link to an empty category).
 */
export function pruneNav(topKeys: string[], url: string, topics: Map<string, NavTopic>, pages: NavPage[]): NavEntry[] {
  const keyOf = (p: NavPage) => `${p.data.domain}/${p.data.topic}`;
  const built = (key: string) => pages.some((p) => keyOf(p) === key || keyOf(p).startsWith(`${key}/`));
  const build = (keys: string[]): NavEntry[] =>
    keys.filter(built).map((key) => {
      const topic = topics.get(key)!;
      const entry: NavEntry = { key, name: topic.name, current: url === `/${key}/` };
      // On the page's path (the current topic or one of its ancestors) → expand; otherwise leave it a link.
      if (url === `/${key}/` || url.startsWith(`/${key}/`)) {
        entry.pages = pages.filter((p) => keyOf(p) === key).map((p) => ({ url: p.url, title: p.data.title, current: url === p.url }));
        const children = build(topic.children.map((child) => `${topic.domain}/${child}`));
        if (children.length) entry.children = children;
      }
      return entry;
    });
  return build(topKeys);
}
