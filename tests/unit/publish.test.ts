/**
 * Two publication guards.
 *
 * `emptySiteGate` — the production build must refuse to ship a site with zero published content pages,
 * because `pnpm build` excludes drafts and a hollow build looks exactly like a working one (it is the bug
 * that hid the empty site through many green merges). Preview builds are exempt: drafts are the point.
 *
 * `planPublish` — moving a page from draft to published must REFUSE, naming the source, when the page
 * cites a reproduction-mode source whose licence a person has not verified. It must never be the thing
 * that bypasses the licence gate. This refusal is the test that matters most.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { emptySiteGate, planPublish, publishText, unpublishText, verifyText, exampleTargets, sourceVersions, coverRequiredTargets } from '../../tooling/src/publish.ts';
import type { Source } from '../../tooling/src/lib/vocab.ts';

const page = (type: string, status: string) => ({ data: { type, status } });

test('a production build with no published content page is refused, counting the excluded drafts', () => {
  const corpus = { pages: [page('reference', 'draft'), page('reference', 'draft'), page('guide', 'draft')] };
  const g = emptySiteGate(corpus, false);
  assert.equal(g.publishedContent, 0);
  assert.equal(g.draftsExcluded, 3);
  assert.equal(g.ok, false);
  assert.match(g.message, /0 published/);
  assert.match(g.message, /3 draft/);
});

test('a preview build with only drafts is allowed — drafts are the point there', () => {
  const corpus = { pages: [page('reference', 'draft')] };
  assert.equal(emptySiteGate(corpus, true).ok, true);
});

test('one published content page is enough to pass the production gate', () => {
  const corpus = { pages: [page('reference', 'published'), page('reference', 'draft')] };
  const g = emptySiteGate(corpus, false);
  assert.equal(g.publishedContent, 1);
  assert.equal(g.ok, true);
});

test('published non-content pages (a bare category shell) do not count as content', () => {
  const corpus = { pages: [page('site', 'published'), page('reference', 'draft')] };
  assert.equal(emptySiteGate(corpus, false).ok, false);
});

const src = (mode: Source['mode'], licence_verified: boolean): Source => ({
  id: 'x', name: '', publisher: '', url: '', type: '', licence_claimed: '',
  licence_verified, verified_by: null, verified_on: null, mode,
  permitted_use: [], attribution_required: null, attribution_text: null, share_alike: null,
});

const pubCorpus = {
  vocab: { sources: new Map<string, Source>([
    ['bcd', src('C', false)],       // reproduction, licence NOT verified -> blocks
    ['go-stdlib', src('A', false)], // Mode A citation -> exempt, never blocks
    ['mdn', src('B', true)],        // reproduction, already verified -> does not block
  ]) },
  pages: [
    { file: 'js.mdx', data: { status: 'draft', sources: [{ id: 'go-stdlib' }], compat: { targets: [{ source: 'bcd' }] } } },
    { file: 'go.mdx', data: { status: 'draft', sources: [{ id: 'go-stdlib' }], compat: { targets: [{ source: 'go-stdlib' }] } } },
    { file: 'ok.mdx', data: { status: 'draft', sources: [{ id: 'mdn' }], compat: { targets: [] } } },
  ],
};

test('REFUSAL: a machine-ready page citing an unverified reproduction source is NOT published, and the source is named', () => {
  const plan = planPublish(pubCorpus, ['js.mdx', 'go.mdx', 'ok.mdx']);
  const refusedJs = plan.refused.find((r) => r.file === 'js.mdx');
  assert.ok(refusedJs, 'js.mdx cites unverified bcd and must be refused');
  assert.match(refusedJs!.reason, /bcd/);
  assert.equal(plan.publish.includes('js.mdx'), false);
});

test('a page citing only a Mode A (exempt) source, or an already-verified source, IS published', () => {
  const plan = planPublish(pubCorpus, ['js.mdx', 'go.mdx', 'ok.mdx']);
  assert.ok(plan.publish.includes('go.mdx'), 'go-stdlib is Mode A, licence-exempt');
  assert.ok(plan.publish.includes('ok.mdx'), 'mdn is already licence_verified');
});

test('planPublish only considers the machine-ready files it is given', () => {
  const plan = planPublish(pubCorpus, ['ok.mdx']);
  assert.deepEqual(plan.publish, ['ok.mdx']);
  assert.deepEqual(plan.refused, []);
});

const draftPage = [
  '---', 'status: draft', 'last_verified: null', 'verified_against: []', 'verified_by: null',
  'confidence: unverified', '---', '', 'body',
].join('\n');
const at = { last_verified: '2026-12-29', verified_against: ['go@1.26.8'], verified_by: 'wefik-go-extract' };

test('publishText flips to published and records the attestation, leaving confidence untouched', () => {
  const out = publishText(draftPage, at);
  assert.match(out, /^status: published$/m);
  assert.match(out, /^last_verified: "2026-12-29"$/m);
  assert.match(out, /verified_against:\n {2}- "go@1\.26\.8"/);
  assert.match(out, /^verified_by: "wefik-go-extract"$/m);
  assert.match(out, /^confidence: unverified$/m); // untouched: machine covers facts, not prose
});

test('unpublishText reverses publishText exactly (reversible)', () => {
  assert.equal(unpublishText(publishText(draftPage, at)), draftPage);
});

const published = publishText(draftPage, at); // published, but confidence is still unverified (machine tier)

test('verifyText flips a published page to verified, stamping the person and the day they checked it', () => {
  const out = verifyText(published, 'alice', '2026-12-30');
  assert.match(out, /^confidence: verified$/m); // the one change that makes a page indexable (ADR-0022)
  assert.match(out, /^verified_by: "alice"$/m); // the machine attestation is replaced by the person's handle
  assert.match(out, /^last_verified: "2026-12-30"$/m);
  assert.match(out, /^status: published$/m); // still published
});

test('verifyText does nothing to a draft — only a published page can be verified', () => {
  assert.equal(verifyText(draftPage, 'alice', '2026-12-30'), draftPage);
});

test('verifyText does nothing to an already-verified page (no silent re-stamp by a second person)', () => {
  const once = verifyText(published, 'alice', '2026-12-30');
  assert.equal(verifyText(once, 'bob', '2027-01-01'), once);
});

test('publishText never re-stamps a page that is already published', () => {
  const once = publishText(draftPage, at);
  assert.equal(publishText(once, { last_verified: '2099-01-01', verified_against: ['x@9'], verified_by: 'z' }), once);
});

test('exampleTargets reads the runtimes the executed examples ran against, de-duplicated', () => {
  const text = '<Example verify="run" target="python@3.14" title="a">x</Example>\n<Example verify="run" target="python@3.14">y</Example>';
  assert.deepEqual(exampleTargets(text), ['python@3.14']);
});

test('sourceVersions names the fact baseline from each pinned_ref, so verified_against is not only the example runtime', () => {
  // The honest attestation must include the version the signature was extracted from (the source), not just
  // the runtime an example happened to target — otherwise a 3.12 example on a 3.14-sourced page misleads.
  const sources = [
    { id: 'cpython', pinned_ref: 'v3.14.0, Lib/functools.py, def reduce' },
    { id: 'cpython', pinned_ref: 'v3.14.0, Doc/library/functools.rst, functools.reduce' },
  ];
  assert.deepEqual(sourceVersions(sources), ['cpython@3.14.0']);
  assert.deepEqual(sourceVersions([{ id: 'ecma262', pinned_ref: 'ECMA-262, 17th edition' }]), []); // no x.y.z token
});

test('coverRequiredTargets adds a deferred since:null row for a required target with no machine source (ADR-0021)', () => {
  const text = [
    '---', 'compat:', '  targets:', '    - target: python', '      since: "3.0"', '      source: "cpython"', 'related: []', '---', '', 'body',
  ].join('\n');
  const out = coverRequiredTargets(text, [{ target: 'python', since: '3.0', source: 'cpython' }], ['python', 'pypy']);
  assert.match(out, /- target: pypy\n {6}since: null/);
  assert.match(out, /not verified/i);
  assert.match(out, /- target: python\n {6}since: "3.0"/); // the covered target is left intact
  assert.match(out, /\nrelated: \[\]/); // the rest of the frontmatter is preserved
});

test('coverRequiredTargets turns an empty targets: [] into a block and adds the deferred rows (a scaffolded page)', () => {
  const text = ['---', 'compat:', '  targets: []', 'related: []', '---', '', 'body'].join('\n');
  const out = coverRequiredTargets(text, [], ['python', 'pypy']);
  assert.doesNotMatch(out, /targets: \[\]\n\s*- target/); // never the invalid "[] then block items" form
  assert.match(out, /compat:\n {2}targets:\n {4}- target: python\n {6}since: null/);
  assert.match(out, /- target: pypy\n {6}since: null/);
  assert.match(out, /\nrelated: \[\]/); // the rest of the frontmatter is preserved
});

test('coverRequiredTargets leaves a page that already covers its targets untouched', () => {
  const text = '---\ncompat:\n  targets:\n    - target: python\n      since: "3.0"\nrelated: []\n---';
  assert.equal(coverRequiredTargets(text, [{ target: 'python', since: '3.0' }], ['python']), text);
});

test('coverRequiredTargets inserts a compat block when a page has none (never leaves required targets uncovered)', () => {
  const text = '---\nid: "x"\ntype: reference\nrelated: []\n---\n\nbody';
  const out = coverRequiredTargets(text, [], ['python', 'pypy']);
  assert.match(out, /^compat:\n {2}targets:\n/m);
  assert.match(out, /- target: python\n {6}since: null/);
  assert.match(out, /- target: pypy\n {6}since: null/);
  assert.match(out, /\n---\n\nbody$/); // inserted inside the frontmatter, body intact
});
