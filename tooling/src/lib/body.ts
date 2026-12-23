/** Reads a page body into typed blocks, code samples, links and headings. */
import { mdxToMdast } from 'satteri';
import { toStandardMdx, type Problem } from './mdx.ts';

/** Component name to block type. The block vocabulary is closed: a new one needs an ADR. */
export const BLOCKS: Record<string, string> = {
  Signature: 'signature',
  Params: 'params',
  Returns: 'returns',
  Errors: 'errors',
  Compat: 'compat',
  Example: 'example',
  Caveat: 'caveat',
  Security: 'security',
  Performance: 'performance',
  Migration: 'migration',
  Steps: 'steps',
  Diagram: 'diagram',
  Comparison: 'comparison',
  SyntaxCard: 'syntax-card',
};

/** Components a page may use that are not blocks in their own right. */
const HELPERS = new Set(['Step', 'Checkpoint', 'EntityLink', 'VersionNote']);

export const VERIFY_MODES = ['run', 'parse', 'typecheck', 'lint', 'none'] as const;

export interface Block {
  type: string;
  line: number;
  props: Record<string, unknown>;
}

export interface Code {
  lang: string;
  value: string;
  line: number;
  /** Inside an <Example>, as opposed to a fragment shown in running text. */
  example: boolean;
  title?: string;
  verify?: string;
  target?: string;
  reason?: string;
  /** Files, relative to the page, copied next to the sample before it runs. */
  requires: string[];
  output?: string;
}

export interface ComponentUse {
  name: string;
  line: number;
  props: Record<string, unknown>;
}

export interface Body {
  blocks: Block[];
  headings: { depth: number; text: string; line: number }[];
  codes: Code[];
  components: ComponentUse[];
  links: { url: string; line: number }[];
  /** Words of prose, code blocks excluded. */
  words: number;
  /** Running text without any code, for style checks, with the line it starts on. */
  prose: { text: string; line: number }[];
  problems: Problem[];
}

interface Node {
  type: string;
  name?: string | null;
  value?: string;
  url?: string;
  depth?: number;
  lang?: string | null;
  meta?: string | null;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: Node[];
  position?: { start: { line: number } };
}

const words = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const plain = (node: Node, code = true): string =>
  node.type === 'inlineCode' && !code
    ? ' '
    : (node.value ??
      (node.children ?? []).map((n) => plain(n, code)).join(node.type === 'tableRow' ? ' ' : ''));

function readProps(node: Node): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const attr of node.attributes ?? []) {
    if (!attr.name) continue;
    const value = attr.value;
    if (value === null || value === undefined) props[attr.name] = true;
    else if (typeof value === 'string') props[attr.name] = value;
    else {
      const source = String((value as { value?: unknown }).value ?? '');
      try {
        props[attr.name] = JSON.parse(source);
      } catch {
        props[attr.name] = source;
      }
    }
  }
  return props;
}

/** `verify=run target=node@22 requires="a.txt"` from a fence's info string. */
function readMeta(meta: string): Record<string, string> {
  return Object.fromEntries(
    [...meta.matchAll(/([\w-]+)=(?:"([^"]*)"|(\S+))/g)].map((m) => [m[1]!, m[2] ?? m[3] ?? '']),
  );
}

export function parseBody(source: string, dir = ''): Body {
  const standard = toStandardMdx(source, dir);
  const body: Body = {
    blocks: [],
    headings: [],
    codes: [],
    components: [],
    links: [],
    words: 0,
    prose: [],
    problems: [...standard.problems],
  };

  let tree: Node;
  try {
    tree = mdxToMdast(standard.code) as unknown as Node;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const at = /(?:line |:|^)(\d+):\d+/.exec(message)?.[1];
    const line = at ? standard.lines[Number(at) - 1] : undefined;
    body.problems.push({ line: line ?? 1, message: `Not valid MDX: ${message.split('\n')[0]}` });
    return body;
  }
  const lineOf = (node: Node) => standard.lines[(node.position?.start.line ?? 1) - 1] ?? 1;

  const walk = (node: Node, example: Code | undefined) => {
    const line = lineOf(node);
    if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
      const name = node.name ?? '';
      if (/^[A-Z]/.test(name)) {
        const props = readProps(node);
        body.components.push({ name, line, props });
        if (BLOCKS[name]) body.blocks.push({ type: BLOCKS[name], line, props });
        else if (!HELPERS.has(name)) {
          body.problems.push({ line, message: `Unknown component <${name}>` });
        }
        for (const row of Array.isArray(props.data) ? props.data : []) {
          for (const key of ['description', 'condition', 'note']) {
            if (typeof row[key] !== 'string') continue;
            body.words += words(row[key]);
            body.prose.push({ text: row[key], line });
          }
        }
        if (name === 'Example') {
          const text = (key: string) => (typeof props[key] === 'string' ? props[key] : undefined);
          example = {
            lang: '',
            value: '',
            line,
            example: true,
            requires: text('requires')?.split(/\s+/).filter(Boolean) ?? [],
            title: text('title'),
            verify: text('verify'),
            target: text('target'),
            reason: text('reason'),
          };
          body.codes.push(example);
        }
      }
    } else if (node.type === 'code') {
      const meta = node.meta ?? '';
      if (example && meta === 'output') example.output = node.value ?? '';
      else if (example && !example.value) {
        Object.assign(example, { lang: node.lang ?? '', value: node.value ?? '', line });
      } else {
        const tags = readMeta(meta);
        body.codes.push({
          lang: node.lang ?? '',
          value: node.value ?? '',
          line,
          example: false,
          requires: tags.requires?.split(/\s+/) ?? [],
          verify: tags.verify,
          target: tags.target,
          reason: tags.reason ?? /reason:\s*(.+)/.exec(node.value ?? '')?.[1],
        });
      }
      return;
    } else if (node.type === 'heading') {
      body.headings.push({ depth: node.depth ?? 1, text: plain(node), line });
    } else if (node.type === 'link' && node.url) {
      body.links.push({ url: node.url, line });
    } else if (node.type === 'yaml' || node.type === 'mdxjsEsm') {
      return;
    }
    if (['paragraph', 'heading', 'tableRow'].includes(node.type)) {
      body.words += words(plain(node));
      body.prose.push({ text: plain(node, false), line });
    }
    for (const child of node.children ?? []) walk(child, example);
  };
  walk(tree, undefined);
  return body;
}
