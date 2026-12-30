/**
 * The runtime prober. Structural facts (does the entity exist, what is its arity) come from executing
 * the runtime, never from recall. The existence check turns a fabricated or mistyped entity name into
 * a hard error, because the runtime it claims to describe does not have it.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { existenceFindings, runJsProbe, runPyProbe, runGoProbe, jsClassName, probeUniverse } from '../../tooling/src/probe/probe.ts';

test('existenceFindings flags a declared entity the runtime does not have', () => {
  const findings = existenceFindings('u.mdx', ['from', 'reduce'], [
    { name: 'from', exists: true },
    { name: 'reduce', exists: false },
  ]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.level, 'error');
  assert.match(findings[0]!.message, /reduce/);
});

test('existenceFindings is clean when every declared entity exists in the runtime', () => {
  assert.deepEqual(existenceFindings('u.mdx', ['from'], [{ name: 'from', exists: true }]), []);
});

test('runJsProbe resolves real builtins by reflection and misses a fabricated one', () => {
  const facts = runJsProbe('Array', ['Array', 'from', 'prototype.reduce', 'prototype.Symbol.iterator', 'totallyMadeUp']);
  const by = Object.fromEntries(facts.map((f) => [f.name, f]));
  assert.equal(by.Array!.exists, true);
  assert.equal(by.from!.exists, true);
  assert.equal(by.from!.arity, 1); // Array.from.length === 1
  assert.equal(by['prototype.reduce']!.exists, true);
  assert.equal(by['prototype.reduce']!.arity, 1); // Array.prototype.reduce.length === 1
  assert.equal(by['prototype.Symbol.iterator']!.exists, true);
  assert.equal(by.totallyMadeUp!.exists, false);
});

test('jsClassName maps builtins whose global name is not a plain capitalisation of the topic', () => {
  assert.equal(jsClassName('number'), 'Number');
  assert.equal(jsClassName('regexp'), 'RegExp');
  assert.equal(jsClassName('json'), 'JSON');
});

test('runPyProbe resolves real stdlib members by reflection and misses a fabricated one', () => {
  const facts = runPyProbe('functools', ['reduce', 'lru_cache', 'totallyMadeUp']);
  const by = Object.fromEntries(facts.map((f) => [f.name, f]));
  assert.equal(by.reduce!.exists, true);
  assert.equal(by.lru_cache!.exists, true);
  assert.equal(by.totallyMadeUp!.exists, false);
});

test('runGoProbe resolves real Go stdlib symbols via go doc and misses a fabricated one', () => {
  const facts = runGoProbe('strings', ['Contains', 'Split', 'totallyMadeUp']);
  assert.ok(facts, 'go doc should be available on this machine');
  const by = Object.fromEntries(facts!.map((f) => [f.name, f]));
  assert.equal(by.Contains!.exists, true);
  assert.equal(by.Split!.exists, true);
  assert.equal(by.totallyMadeUp!.exists, false);
});

test('runGoProbe checks the METHOD for a Type.method name, not just the type (no false exists on a real type)', () => {
  const facts = runGoProbe('strings', ['Builder.WriteString', 'Builder.NoSuchMethod']);
  assert.ok(facts);
  const by = Object.fromEntries(facts!.map((f) => [f.name, f]));
  assert.equal(by['Builder.WriteString']!.exists, true);
  assert.equal(by['Builder.NoSuchMethod']!.exists, false); // the type exists, the method does not
});

test('probeUniverse checks a Go universe against go doc (checked), flagging only the fabricated name', () => {
  const u = { topic: 'languages/go/stdlib/errors', entities: [{ name: 'New' }, { name: 'Is' }, { name: 'madeUpGoSymbol' }] };
  const r = probeUniverse(u);
  assert.equal(r.language, 'go');
  assert.equal(r.checked, true);
  assert.match(r.findings.map((f) => f.message).join(' '), /madeUpGoSymbol/);
  assert.ok(!r.findings.some((f) => /"New"|"Is"/.test(f.message)), 'real symbols produce no finding');
});

test('probeUniverse reports a language it cannot read (Rust, no rustdoc JSON) as NOT CHECKED, never failing', () => {
  const u = { topic: 'languages/rust/std/option', entities: [{ name: 'Option.map' }, { name: 'Option.madeUp' }] };
  const r = probeUniverse(u);
  assert.equal(r.language, 'rust');
  assert.equal(r.checked, false); // no rustdoc JSON artifact on this machine → not checked
  assert.deepEqual(r.findings, [], 'NOT CHECKED means it emits no existence failures — never claims absence');
});

test('probeUniverse treats a topic with no runtime prober as not checked, not absent', () => {
  const u = { topic: 'web-platform/fetch/headers', entities: [{ name: 'Headers' }] };
  const r = probeUniverse(u);
  assert.equal(r.checked, false);
  assert.deepEqual(r.findings, []);
});
