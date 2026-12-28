/**
 * Prose from observations, never recall. Every sentence is derived from an artifact the page already
 * holds — a signature field, a compat row, or an executed example — and carries a trace to it. A sentence
 * with no trace is refused. No claim about performance, security, history or what a reader should do is
 * ever produced, because no builder emits one.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { proseFrom, renderProse } from '../../tooling/src/prose.ts';

test('proseFrom derives a sentence per artifact it holds, each carrying a trace', () => {
  const sentences = proseFrom({
    params: [{ name: 'number', optional: false }],
    returns: 'boolean',
    compat: [{ target: 'chrome', since: '34', source: 'bcd' }, { target: 'ie', since: null, source: 'bcd' }],
  });
  assert.ok(sentences.length >= 3);
  assert.ok(sentences.every((s) => s.trace), 'every sentence carries a trace');
  const text = sentences.map((s) => s.text).join(' ');
  assert.match(text, /`number`/);
  assert.match(text, /`boolean`/);
  assert.match(text, /chrome 34/);
  assert.match(text, /never in[^.]*ie/i);
});

test('proseFrom includes an executed example verbatim as an observation', () => {
  const sentences = proseFrom({ examples: [{ expression: 'Number.isInteger(42)', output: 'true' }] });
  assert.equal(sentences.length, 1);
  assert.equal(sentences[0]!.trace, 'example');
  assert.match(sentences[0]!.text, /Number\.isInteger\(42\).*true/);
});

test('proseFrom writes nothing when it holds no artifacts (it never recalls)', () => {
  assert.deepEqual(proseFrom({}), []);
});

test('renderProse refuses an untraceable sentence', () => {
  assert.throws(() => renderProse([{ text: 'It is fast and you should prefer it.', trace: '' }]), /untraceable/);
});

test('renderProse joins traceable sentences', () => {
  assert.equal(renderProse([{ text: 'A.', trace: 'signature' }, { text: 'B.', trace: 'compat' }]), 'A. B.');
});
