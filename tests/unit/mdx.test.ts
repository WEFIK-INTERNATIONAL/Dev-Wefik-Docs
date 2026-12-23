import assert from 'node:assert/strict';
import test from 'node:test';
import { parseBody } from '../../tooling/src/lib/body.ts';
import { toStandardMdx } from '../../tooling/src/lib/mdx.ts';

test('YAML rows survive characters that would break MDX', () => {
  const body = parseBody('<Params>\n  - name: cb\n    type: "(a: Array<T>, o: { x: 1 }) => T"\n    default: 0.10\n    description: Called once.\n</Params>');
  assert.deepEqual(body.problems, []);
  assert.deepEqual(body.blocks[0]?.props.data, [
    { name: 'cb', type: '(a: Array<T>, o: { x: 1 }) => T', default: '0.10', description: 'Called once.' },
  ]);
});

test('component tags inside code fences are left alone', () => {
  const source = '```mdx\n<Params>\nnot yaml: [\n</Params>\n```';
  assert.equal(toStandardMdx(source).code, source);
});

test('an example separates its code, output and reason', () => {
  const ran = parseBody('<Example verify="run" target="node@22">\n```js\nconsole.log(1)\n```\n\n```\n1\n```\n</Example>').codes[0];
  assert.equal(ran?.value, 'console.log(1)');
  assert.equal(ran?.output, '1');
  const excused = parseBody('<Example verify="none">\n```http\nA: b\n```\n\n```\nreason: a header\n```\n</Example>').codes;
  assert.equal(excused.length, 1);
  assert.equal(excused[0]?.reason, 'a header');
});

test('steps become Markdown children and keep their source lines', () => {
  const body = parseBody('intro\n\n<Steps>\n  - title: First "one"\n    body: |\n      Run `x`.\n\n      ```bash\n      ls\n      ```\n  - title: Second\n    body: |\n      Done.\n</Steps>');
  assert.deepEqual(body.problems, []);
  assert.equal(body.components.filter((c) => c.name === 'Step').length, 2);
  assert.deepEqual(body.codes.map((c) => [c.lang, c.value, c.line]), [['bash', 'ls', 8]]);
});

test('mistakes are reported on the line they are on', () => {
  const at = (source: string) => parseBody(source).problems.map((p) => `${p.line}: ${p.message}`);
  assert.match(at('a\n\n<Params>\n  - name: x\n    typ: y\n</Params>').join('\n'), /^4: <Params> has an unknown key "typ"/m);
  assert.match(at('<Errors>\n  - condition: [\n</Errors>').join('\n'), /is not valid YAML/);
  assert.match(at('<Steps>\n  - title: x\n').join('\n'), /^1: <Steps> is never closed/);
  assert.match(at('text\n\n<Nope />').join('\n'), /^3: Unknown component <Nope>/);
  assert.match(at('a\n\nb { c').join('\n'), /^3: Not valid MDX/);
  assert.match(at('<Signature lang="js">\n{`a${b}`}\n</Signature>').join('\n'), /template literal/);
});
