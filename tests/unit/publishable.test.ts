/**
 * The machine-verification dry run. A page is "machine-ready" (publishable as facts-only under the
 * proposed ADR-0016 tier) only when every fact re-derives from source: the entity exists, the page shows
 * the extracted signature, every compat row is BCD-sourced, and every example is executed. Prose is not
 * considered here — it stays unverified regardless.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { pageVerdict } from '../../tooling/src/publishable.ts';

const SIG = 'isInteger(number: unknown): boolean;'; // as the extractor returns it
const base = {
  source: 'x <Signature lang="js">\n{`Number.isInteger(number: unknown): boolean`}</Signature> x',
  data: { compat: { targets: [{ target: 'chrome', since: '5', source: 'bcd' }, { target: 'node', since: '0.12.0', source: 'bcd' }] } },
  body: { codes: [] },
};

test('a facts-only page with a matching signature, all-BCD compat and no stray example is machine-ready', () => {
  const v = pageVerdict(base, SIG, true);
  assert.deepEqual(v.reasons, []);
  assert.equal(v.machine, true);
});

test('a non-existent entity is not machine-ready', () => {
  const v = pageVerdict(base, SIG, false);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /exist/);
});

test('a signature the page does not show is not machine-ready', () => {
  const v = pageVerdict({ ...base, source: 'x <Signature>{`Number.isInteger(obj)`}</Signature>' }, SIG, true);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /signature/);
});

test('a hand-read spec compat row (non-BCD source) is not machine-ready', () => {
  const v = pageVerdict({ ...base, data: { compat: { targets: [{ target: 'ecmascript', since: '6', source: 'ecma262' }, { target: 'chrome', since: '5', source: 'bcd' }] } } }, SIG, true);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /compat/i);
});

test('an unexecuted example blocks machine-readiness', () => {
  const v = pageVerdict({ ...base, body: { codes: [{ example: true, verify: 'none' }] } }, SIG, true);
  assert.equal(v.machine, false);
  assert.match(v.reasons.join(' '), /example/);
});

test('no extractable signature is not machine-ready (never guessed)', () => {
  assert.equal(pageVerdict(base, null, true).machine, false);
});
