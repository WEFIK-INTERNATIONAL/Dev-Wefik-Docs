/**
 * The per-page topic nav must carry a page's own branch and its ancestors — never the whole domain.
 * This is the same shape of bug as the per-page _headers rule count: linear in corpus size, invisible while
 * the corpus is small. The gate builds a fixture domain at two very different sizes and asserts a page's nav
 * is within a constant of itself — a sibling topic growing by 300 pages must not add one link to this page.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { pruneNav, type NavEntry } from '../../src/lib/nav.ts';

type Topic = { name: string; domain: string; children: string[] };
type P = { url: string; data: { domain: string; topic: string; title: string } };

/** A domain `d` with sibling topics `t` (2 pages) and `u` (`uPages` pages). */
function fixture(uPages: number): { topics: Map<string, Topic>; pages: P[] } {
  const topics = new Map<string, Topic>([
    ['d/t', { name: 'T', domain: 'd', children: [] }],
    ['d/u', { name: 'U', domain: 'd', children: [] }],
  ]);
  const pages: P[] = [
    { url: '/d/t/p1/', data: { domain: 'd', topic: 't', title: 'P1' } },
    { url: '/d/t/p2/', data: { domain: 'd', topic: 't', title: 'P2' } },
    ...Array.from({ length: uPages }, (_, i) => ({ url: `/d/u/x${i}/`, data: { domain: 'd', topic: 'u', title: `X${i}` } })),
  ];
  return { topics, pages };
}

const countPages = (entries: NavEntry[]): number =>
  entries.reduce((n, e) => n + (e.pages?.length ?? 0) + countPages(e.children ?? []), 0);

test('a page nav does not grow when a sibling topic grows (constant in corpus size)', () => {
  const url = '/d/t/p1/';
  const topKeys = ['d/t', 'd/u'];
  const small = fixture(2);
  const big = fixture(300);
  const navSmall = pruneNav(topKeys, url, small.topics, small.pages);
  const navBig = pruneNav(topKeys, url, big.topics, big.pages);
  // The page is in T; U is a sibling. The nav shows T's 2 pages in BOTH — never U's 2 or 300.
  assert.equal(countPages(navSmall), 2);
  assert.equal(countPages(navBig), 2);
});

test('an off-path sibling topic is collapsed to a bare link — no pages, no children in the markup', () => {
  const { topics, pages } = fixture(300);
  const nav = pruneNav(['d/t', 'd/u'], '/d/t/p1/', topics, pages);
  const u = nav.find((e) => e.key === 'd/u')!;
  assert.equal(u.pages, undefined);
  assert.equal(u.children, undefined);
  // the on-path topic T is expanded with its pages
  const t = nav.find((e) => e.key === 'd/t')!;
  assert.equal(t.pages?.length, 2);
});

test('the ancestor branch expands down to the current topic; siblings along the way collapse', () => {
  const topics = new Map<string, Topic>([
    ['d/go', { name: 'Go', domain: 'd', children: ['go/stdlib'] }],
    ['d/go/stdlib', { name: 'stdlib', domain: 'd', children: ['go/stdlib/strconv', 'go/stdlib/bytes'] }],
    ['d/go/stdlib/strconv', { name: 'strconv', domain: 'd', children: [] }],
    ['d/go/stdlib/bytes', { name: 'bytes', domain: 'd', children: [] }],
    ['d/py', { name: 'Python', domain: 'd', children: [] }],
  ]);
  const pages: P[] = [
    { url: '/d/go/stdlib/strconv/atoi/', data: { domain: 'd', topic: 'go/stdlib/strconv', title: 'Atoi' } },
    { url: '/d/go/stdlib/bytes/clone/', data: { domain: 'd', topic: 'go/stdlib/bytes', title: 'Clone' } },
    ...Array.from({ length: 50 }, (_, i) => ({ url: `/d/py/m${i}/`, data: { domain: 'd', topic: 'py', title: `M${i}` } })),
  ];
  const nav = pruneNav(['d/go', 'd/py'], '/d/go/stdlib/strconv/atoi/', topics, pages);
  // Python (off-path) is a bare link; its 50 pages never appear on a Go page.
  const py = nav.find((e) => e.key === 'd/py')!;
  assert.equal(py.pages, undefined);
  assert.equal(py.children, undefined);
  // the current topic strconv shows its page; the sibling bytes is collapsed (no pages)
  assert.equal(countPages(nav), 1);
});
