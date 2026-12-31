/**
 * The scaffold tool's pure helpers: the entity → slug rule, the universe YAML a new module gets, and
 * inserting a module under python/stdlib in topics.yaml (idempotently). The end-to-end scaffold (import the
 * runtime, extract signatures, execute examples, emit pages) is proven by a real build in tests/build.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildUniverse, insertStdlibTopic, entitySlug } from '../../tooling/src/scaffold.ts';

test('entitySlug lowercases the entity name and keeps underscores (matches lru_cache.mdx)', () => {
  assert.equal(entitySlug('TextWrapper'), 'textwrapper');
  assert.equal(entitySlug('lru_cache'), 'lru_cache');
  assert.equal(entitySlug('WRAPPER_ASSIGNMENTS'), 'wrapper_assignments');
});

test('buildUniverse writes a schema-valid universe with every entity, in declared order', () => {
  const yaml = buildUniverse(
    'languages/python/stdlib/textwrap',
    [
      { name: 'wrap', kind: 'function' },
      { name: 'TextWrapper', kind: 'class' },
      { name: 'dedent', kind: 'function' },
    ],
    { date: '2026-12-31', url: 'https://github.com/python/cpython/blob/v3.14.0/Lib/textwrap.py', pinnedRef: 'v3.14.0, Lib/textwrap.py', sourceType: 'source-code' },
  );
  assert.match(yaml, /^schema_version: "1\.0\.0"$/m);
  assert.match(yaml, /^topic: "languages\/python\/stdlib\/textwrap"$/m);
  assert.match(yaml, /^universe_size: 3$/m);
  assert.match(yaml, /name: "wrap",\s+kind: function/);
  assert.match(yaml, /name: "TextWrapper",\s+kind: class/);
  assert.match(yaml, /id: cpython/);
  // order preserved: wrap before TextWrapper before dedent
  assert.ok(yaml.indexOf('"wrap"') < yaml.indexOf('"TextWrapper"'));
  assert.ok(yaml.indexOf('"TextWrapper"') < yaml.indexOf('"dedent"'));
});

test('insertStdlibTopic adds the module under python/stdlib topics, once (idempotent)', () => {
  const topics = [
    '          stdlib:',
    '            name: "Standard library"',
    '            topics:',
    '              collections: { name: "collections" }',
    '              functools:   { name: "functools" }',
    '          builtins:   { name: "Built-in functions and types" }',
  ].join('\n');
  const once = insertStdlibTopic(topics, 'textwrap');
  assert.match(once, /textwrap: \{ name: "textwrap" \}/);
  assert.ok(once.indexOf('textwrap:') < once.indexOf('builtins:'), 'the new module sits inside the stdlib topics block');
  assert.ok(once.indexOf('functools:') < once.indexOf('textwrap:'), 'it is appended after the existing modules');
  assert.equal(insertStdlibTopic(once, 'textwrap'), once, 'inserting the same module twice is a no-op');
});
