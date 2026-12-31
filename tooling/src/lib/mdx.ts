/**
 * Turns authored MDX into standard MDX, before any Markdown parser sees it.
 *
 * Authors write parameter tables, error lists and steps as YAML inside a component. MDX would read
 * that YAML as Markdown, and types such as `Array<T>` or `{ a: string }` would break its parser.
 * The site and the validator both call this function and then use the same parser, so they cannot
 * disagree about what a page contains.
 */
import { isMap, isSeq, LineCounter, parseDocument } from 'yaml';
import { shareHash } from './share.ts';

export interface Problem {
  line: number;
  message: string;
}

export interface StandardMdx {
  code: string;
  /** Source line for each output line, both 1-based. `lines[0]` belongs to output line 1. */
  lines: number[];
  problems: Problem[];
}

/** Keys each YAML component accepts. The first list is required. */
const YAML_KEYS: Record<string, { required: string[]; optional: string[] }> = {
  Params: { required: ['name', 'type', 'description'], optional: ['required', 'default'] },
  Errors: { required: ['condition', 'throws'], optional: ['note'] },
  Steps: { required: ['title', 'body'], optional: [] },
};

const HANDLED = /^<(Params|Errors|Steps|Signature|Example|Diagram)\b/;
const TAG = /^<([A-Z]\w*)((?:\s+[\w-]+(?:=(?:"[^"]*"|'[^']*'|\{[^{}]*\}))?)*)\s*(\/?)>\s*$/;
const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;

interface Fence {
  start: number;
  end: number;
  info: string;
}

/** Fenced code blocks between two line indexes. An unclosed fence runs to `to`. */
export function fences(input: string[], from: number, to: number): Fence[] {
  const found: Fence[] = [];
  for (let i = from; i < to; i++) {
    const open = FENCE.exec(input[i]!);
    if (!open) continue;
    const mark = open[1]!;
    let end = i + 1;
    while (end < to && !new RegExp(`^\\s*${mark[0]}{${mark.length},}\\s*$`).test(input[end]!)) end++;
    found.push({ start: i, end, info: open[2]!.trim() });
    i = end;
  }
  return found;
}

export function toStandardMdx(source: string, dir = ''): StandardMdx {
  const input = source.split('\n');
  const out: string[] = [];
  const lines: number[] = [];
  const problems: Problem[] = [];
  const emit = (text: string, index: number) => {
    for (const part of text.split('\n')) {
      out.push(part);
      lines.push(index + 1);
    }
  };
  const problem = (index: number, message: string) => problems.push({ line: index + 1, message });

  let i = 0;
  if (input[0] === '---') {
    const end = input.indexOf('---', 1);
    for (; i <= end; i++) emit(input[i]!, i);
  }

  for (; i < input.length; i++) {
    const text = input[i]!;
    if (FENCE.test(text)) {
      const [fence] = fences(input, i, input.length);
      for (; i < Math.min(fence!.end, input.length - 1); i++) emit(input[i]!, i);
      emit(input[i]!, i);
      continue;
    }

    if (/^\s*\{\/\*/.test(text)) {
      while (i < input.length - 1 && !input[i]!.includes('*/}')) emit(input[i]!, i++);
      emit(input[i]!, i);
      continue;
    }

    const name = HANDLED.exec(text)?.[1];
    if (!name) {
      // The style gate documents its opt-out as an HTML comment, which MDX does not have.
      emit(text.replace(/<!-- allow:([\w -]+?) -->/g, '{/* allow:$1 */}'), i);
      continue;
    }
    const tag = TAG.exec(text);
    if (!tag) {
      problem(i, `Write the whole <${name} …> tag on one line, with nothing after it`);
      emit(text, i);
      continue;
    }
    const attrs = tag[2]!;
    if (tag[3]) {
      emit(text, i);
      continue;
    }

    const inner = fences(input, i + 1, input.length);
    let close = i + 1;
    while (
      close < input.length &&
      (input[close]!.trim() !== `</${name}>` || inner.some((f) => f.start < close && close < f.end))
    ) {
      close++;
    }
    if (close === input.length) {
      problem(i, `<${name}> is never closed. Put </${name}> on its own line`);
      emit(text, i);
      continue;
    }
    const bodyText = input.slice(i + 1, close).join('\n');

    if (name in YAML_KEYS) {
      const items = readYamlItems(name, bodyText, i + 1, problems);
      if (name === 'Steps') {
        emit(`<Steps${attrs}>`, i);
        for (const item of items) {
          emit(`<Step title={${JSON.stringify(item.values.title ?? '')}}>`, item.line);
          emit('', item.line);
          (item.values.body ?? '').split('\n').forEach((part, k) => emit(part, item.bodyLine + k));
          emit('', item.line);
          emit('</Step>', item.line);
        }
        emit('</Steps>', close);
      } else {
        emit(`<${name}${attrs} data={${JSON.stringify(items.map((item) => item.values))}} />`, i);
      }
    } else if (name === 'Signature') {
      const literal = /^\s*\{`([\s\S]*)`\}\s*$/.exec(bodyText)?.[1];
      if (literal === undefined || /(^|[^\\])\$\{/.test(literal)) {
        problem(i, '<Signature> must contain one {`template literal`} with no ${…} in it');
      }
      const code = (literal ?? bodyText).replace(/\\([`$\\])/g, '$1');
      emit(`<Signature${attrs} code={${JSON.stringify(code)}} />`, i);
    } else if (name === 'Diagram') {
      const src = /\ssrc="([^"]*)"/.exec(attrs)?.[1] ?? '';
      if (!/^\.\/[\w-]+\.svg$/.test(src)) {
        problem(i, `<Diagram> needs src="./name.svg", a file next to the page. Found "${src}"`);
      }
      emit(`<Diagram${attrs.replace(`src="./`, `src="${dir}/`)}>`, i);
      for (let k = i + 1; k <= close; k++) emit(input[k]!, k);
    } else {
      // Example: the first fence is the code. A later fence without a language is either the
      // expected output or, when it starts with "reason:", why the sample cannot be verified.
      const own = fences(input, i + 1, close);
      const bare = own.slice(1).filter((f) => f.info === '');
      const content = (f: Fence) => input.slice(f.start + 1, f.end).join('\n').trim();
      const reason = bare.find((f) => content(f).startsWith('reason:'));
      const extra = reason
        ? ` reason={${JSON.stringify(content(reason).slice('reason:'.length).trim())}}`
        : '';
      // A runnable example in a language the playground runs gets a build-time "Open in playground" link —
      // a plain same-origin anchor, no client JS. The reader opens exactly the code CI executed.
      const codeFence = own[0];
      const hash = codeFence && /verify=(["'])run\1/.test(attrs)
        ? shareHash(codeFence.info.split(/\s+/)[0] ?? '', content(codeFence))
        : null;
      const play = hash ? ` play="/play/#${hash}"` : '';
      emit(`<Example${attrs}${extra}${play}>`, i);
      for (let k = i + 1; k < close; k++) {
        if (reason && k >= reason.start && k <= reason.end) continue;
        const opensOutput = bare.some((f) => f !== reason && f.start === k);
        emit(opensOutput ? input[k]!.replace(/\s*$/, 'text output') : input[k]!, k);
      }
      emit('</Example>', close);
    }
    i = close;
  }
  return { code: out.join('\n'), lines, problems };
}

interface YamlItem {
  values: Record<string, string>;
  /** Source line index of the item, and of the first line of its `body`. */
  line: number;
  bodyLine: number;
}

function readYamlItems(name: string, text: string, first: number, problems: Problem[]): YamlItem[] {
  const counter = new LineCounter();
  // "failsafe" keeps every scalar a string. A documented default of 0.10 must not become 0.1.
  const doc = parseDocument(text, { schema: 'failsafe', lineCounter: counter });
  const at = (offset: number) => first + counter.linePos(offset).line - 1;
  const report = (offset: number, message: string) =>
    problems.push({ line: at(offset) + 1, message: `<${name}> ${message}` });

  for (const error of doc.errors) {
    report(error.pos[0], `is not valid YAML: ${error.message.split('\n')[0]}`);
  }
  if (doc.errors.length) return [];
  if (!isSeq(doc.contents)) {
    report(0, 'must contain a YAML list, one "- " entry per row');
    return [];
  }

  const { required, optional } = YAML_KEYS[name]!;
  const items: YamlItem[] = [];
  for (const node of doc.contents.items) {
    const offset = (node as { range?: [number, number, number] }).range?.[0] ?? 0;
    if (!isMap(node)) {
      report(offset, 'has an entry that is not a set of "key: value" pairs');
      continue;
    }
    const raw = node.toJSON() as Record<string, unknown>;
    const values: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (![...required, ...optional].includes(key)) {
        report(offset, `has an unknown key "${key}". Allowed: ${[...required, ...optional].join(', ')}`);
      } else if (typeof value !== 'string') {
        report(offset, `needs plain text for "${key}"`);
      } else {
        values[key] = value.trimEnd();
      }
    }
    for (const key of required) {
      if (!values[key]) report(offset, `has an entry without "${key}"`);
    }
    const body = node.get('body', true) as { range?: [number, number, number] } | undefined;
    items.push({
      values,
      line: at(offset),
      bodyLine: body?.range ? at(body.range[0]) + 1 : at(offset),
    });
  }
  if (!items.length) report(0, 'is empty');
  return items;
}
