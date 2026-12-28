/**
 * Maps MDN browser-compat-data (CC0) into the page `compat.targets` frontmatter block.
 *
 * Facts come from the dataset, never from recall. Where BCD is non-committal — version_added
 * true/null, or a version that is not valid for the target's scheme — the row is SKIPPED and
 * reported, never invented. That is the project's no-fabrication rule applied to the importer.
 */

export interface CompatRow {
  target: string;
  since: string | null;
  until?: string | null;
  partial?: boolean;
  flags?: string[];
  prefix?: string;
  notes?: string;
  source?: string;
  verified_against?: string;
}

/** The subset of a BCD support statement this importer reads. */
interface BcdStatement {
  version_added?: string | boolean | null;
  version_removed?: string | boolean | null;
  partial_implementation?: boolean;
  flags?: unknown[];
  prefix?: string;
}
type BcdSupport = BcdStatement | BcdStatement[];

/** BCD browser/runtime key -> our taxonomy target id. Keys we do not model are ignored. */
export const BCD_TARGET: Record<string, string> = {
  nodejs: 'node', deno: 'deno', bun: 'bun',
  chrome: 'chrome', firefox: 'firefox', safari: 'safari', edge: 'edge', ie: 'ie',
};

/** Row order, so every page reads the same way. */
const ORDER = ['node', 'deno', 'bun', 'chrome', 'firefox', 'safari', 'edge', 'ie'];

/** An entity member name -> its BCD leaf key. "prototype.reduce"->"reduce", "Symbol.x"->"@@x". */
export function memberKey(name: string): string {
  const bare = name.replace(/^prototype\./, '');
  const legacy = /^__(.+)__$/.exec(bare); // BCD keys __proto__ as "proto", __defineGetter__ as "defineGetter"
  if (legacy) return legacy[1]!;
  const symbol = /^Symbol\.(.+)$/.exec(bare);
  return symbol ? `@@${symbol[1]}` : bare;
}

/** The BCD key path for an entity. The class itself (name === className) resolves to the class root. */
export function bcdPath(className: string, name: string): string[] {
  const base = ['javascript', 'builtins', className];
  return name === className ? base : [...base, memberKey(name)];
}

/** BCD writes "≤X" for "supported in X or earlier, start unknown". Keep X, record the imprecision. */
function strip(v: string): { since: string; note?: string } {
  const le = /^(?:\u2264|<=)(.+)$/.exec(v);
  if (le) return { since: le[1]!, note: `Supported in ${le[1]} or earlier; BCD could not confirm an earlier version.` };
  return { since: v };
}

function flagText(f: unknown): string {
  if (f && typeof f === 'object') {
    const o = f as Record<string, unknown>;
    return [o.name, o.value_to_set].filter(Boolean).join('=') || String(o.type ?? 'flag');
  }
  return String(f);
}

/** One BCD __compat.support map -> compat rows, plus the targets it could not state faithfully. */
export function supportToTargets(
  support: Record<string, BcdSupport>,
  isValid: (target: string, version: string) => boolean,
): { rows: CompatRow[]; skipped: { target: string; reason: string }[] } {
  const rows: CompatRow[] = [];
  const skipped: { target: string; reason: string }[] = [];

  for (const [bcdKey, target] of Object.entries(BCD_TARGET)) {
    const raw = support[bcdKey];
    if (raw === undefined) continue;
    const statements = Array.isArray(raw) ? raw : [raw];
    // Prefer unflagged, unprefixed mainline support; otherwise the first statement.
    const chosen = statements.find((s) => !s.flags?.length && !s.prefix) ?? statements[0]!;

    const va = chosen.version_added;
    if (va === false) { rows.push({ target, since: null, source: 'bcd' }); continue; }
    if (va === true || va === null || va === undefined) {
      skipped.push({ target, reason: `version_added is ${String(va)} in BCD (supported, but no version stated)` });
      continue;
    }
    const { since, note } = strip(va);
    if (!isValid(target, since)) {
      skipped.push({ target, reason: `BCD version "${va}" is not valid for ${target}` });
      continue;
    }

    const row: CompatRow = { target, since, source: 'bcd' };
    const vr = chosen.version_removed;
    if (typeof vr === 'string') {
      const until = strip(vr).since;
      if (isValid(target, until)) row.until = until;
    }
    if (chosen.flags?.length) row.flags = chosen.flags.map(flagText);
    if (chosen.prefix) row.prefix = chosen.prefix;
    const notes = [note, chosen.partial_implementation ? 'Partial implementation per BCD.' : undefined].filter(Boolean);
    if (chosen.partial_implementation) row.partial = true;
    if (notes.length) row.notes = notes.join(' ');
    rows.push(row);
  }

  rows.sort((a, b) => ORDER.indexOf(a.target) - ORDER.indexOf(b.target));
  return { rows, skipped };
}

const q = (s: string): string => JSON.stringify(s);

/** Render a compat frontmatter sub-tree, 0-indented `compat:`, in the house style. */
export function renderCompatBlock(targets: CompatRow[]): string {
  const lines = ['compat:', '  targets:'];
  for (const t of targets) {
    lines.push(`    - target: ${t.target}`);
    lines.push(`      since: ${t.since === null ? 'null' : q(t.since)}`);
    if (t.until !== undefined && t.until !== null) lines.push(`      until: ${q(t.until)}`);
    if (t.partial) lines.push('      partial: true');
    if (t.prefix) lines.push(`      prefix: ${q(t.prefix)}`);
    if (t.flags?.length) { lines.push('      flags:'); for (const f of t.flags) lines.push(`        - ${q(f)}`); }
    if (t.notes) lines.push(`      notes: ${q(t.notes)}`);
    if (t.source) lines.push(`      source: ${q(t.source)}`);
    if (t.verified_against) lines.push(`      verified_against: ${q(t.verified_against)}`);
  }
  return `${lines.join('\n')}\n`;
}

/** Replace the top-level `compat:` block in raw frontmatter text, preserving everything else. */
export function spliceCompatBlock(frontmatter: string, block: string): string {
  const lines = frontmatter.split('\n');
  const start = lines.findIndex((l) => l === 'compat:');
  if (start === -1) throw new Error('no top-level compat: block in the frontmatter');
  let end = start + 1;
  while (end < lines.length && /^\s/.test(lines[end]!)) end++;
  lines.splice(start, end - start, ...block.replace(/\n$/, '').split('\n'));
  return lines.join('\n');
}

/** Keep the non-BCD (spec) rows, drop the old BCD rows, append the freshly imported ones. */
export function mergeCompat(existing: CompatRow[], imported: CompatRow[]): CompatRow[] {
  const importedTargets = new Set(imported.map((r) => r.target));
  return [...existing.filter((r) => r.source !== 'bcd' && !importedTargets.has(r.target)), ...imported];
}
