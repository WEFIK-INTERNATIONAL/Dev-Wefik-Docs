/**
 * The machine-verification dry run. A page is "machine-ready" (publishable as facts-only under the
 * proposed ADR-0016 tier) only when every fact re-derives from source: the entity exists, the page shows
 * the extracted signature, every compat row is BCD-sourced, and every example is executed. Prose is not
 * considered here — it stays unverified regardless.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { pageVerdict, licenceBlockers } from '../../tooling/src/publishable.ts';
import type { Source } from '../../tooling/src/lib/vocab.ts';

const SIG = 'isInteger(number: unknown): boolean;'; // as the extractor returns it
const base = {
  source: 'x <Signature lang="js">\n{`Number.isInteger(number: unknown): boolean`}</Signature> x',
  data: { compat: { targets: [{ target: 'chrome', since: '5', source: 'bcd' }, { target: 'node', since: '0.12.0', source: 'bcd' }] } },
  body: { codes: [{ example: true, verify: 'run' }] },
};

test('a facts-only page with a matching signature, all-machine compat and an executed example is machine-ready', () => {
  const v = pageVerdict(base, SIG, true);
  assert.deepEqual(v.reasons, []);
  assert.equal(v.machine, true);
  assert.equal(v.compatDeferred, false);
});

test('a non-existent entity is not machine-ready', () => {
  const v = pageVerdict(base, SIG, false);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /exist/);
});

test('an entity whose existence was NOT CHECKED is never claimed absent (and is not machine-ready)', () => {
  const v = pageVerdict(base, SIG, 'unchecked');
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /not checked/i);
  assert.doesNotMatch(v.reasons.join(' '), /does not exist/i);
});

test('a signature the page does not show is not machine-ready', () => {
  const v = pageVerdict({ ...base, source: 'x <Signature>{`Number.isInteger(obj)`}</Signature>' }, SIG, true);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /signature/);
});

test('a non-machine compat row is DEFERRED, not a blocker (ADR-0021): a verified signature and a working example still publish', () => {
  const v = pageVerdict({ ...base, data: { compat: { targets: [{ target: 'ecmascript', since: '6', source: 'ecma262' }, { target: 'chrome', since: '5', source: 'bcd' }] } } }, SIG, true);
  assert.equal(v.machine, true);
  assert.equal(v.compatDeferred, true);
  assert.ok(!v.reasons.some((r) => /compat/i.test(r)), 'compat is deferred, so it adds no blocking reason');
});

test('an unexecuted example blocks machine-readiness', () => {
  const v = pageVerdict({ ...base, body: { codes: [{ example: true, verify: 'none' }] } }, SIG, true);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /example/);
});

test('a page with no executed example at all is not machine-ready (ADR-0021 requires a working example)', () => {
  const v = pageVerdict({ ...base, body: { codes: [] } }, SIG, true);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /example/);
});

test('no extractable signature is not machine-ready (never guessed)', () => {
  assert.equal(pageVerdict(base, null, true).machine, false);
});

const sourceEntry = (mode: Source['mode'], licence_verified: boolean): Source => ({
  id: 'x', name: '', publisher: '', url: '', type: '', licence_claimed: '',
  licence_verified, verified_by: null, verified_on: null, mode,
  permitted_use: [], attribution_required: null, attribution_text: null, share_alike: null,
});

// ADR-0017: a page's remaining licence blockers are its cited reproduction-mode (B/C) sources that
// are not yet verified. A Mode A source (cited as authority) never blocks; a verified B/C one does not.
test('licenceBlockers names only unverified reproduction (B/C) sources; Mode A citation is exempt', () => {
  const corpus = {
    vocab: { sources: new Map<string, Source>([
      ['ecma262', sourceEntry('A', false)],
      ['bcd', sourceEntry('C', false)],
      ['mdn', sourceEntry('B', true)],
    ]) },
    pages: [
      { file: 'a.mdx', data: { sources: [{ id: 'ecma262' }], compat: { targets: [{ source: 'bcd' }] } } },
      { file: 'b.mdx', data: { sources: [{ id: 'ecma262' }, { id: 'mdn' }], compat: { targets: [{ source: 'bcd' }] } } },
      { file: 'c.mdx', data: { sources: [{ id: 'ecma262' }] } },
    ],
  };
  assert.deepEqual([...licenceBlockers(corpus, ['a.mdx', 'b.mdx'])], [['bcd', 2]]);
});
