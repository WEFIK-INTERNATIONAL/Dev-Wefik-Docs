/**
 * Every rule the validator enforces.
 *
 * FM### and CV### come from the frontmatter and compatibility specs. The other families cover rules
 * the docs state without giving them a code; tooling/README.md lists them.
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { compareVersions, isValidVersion, LISTED_SCHEMES, SCHEMES } from '../compat/versions.ts';
import { VERIFY_MODES } from '../lib/body.ts';
import { fileBeside, isPublic, type Corpus, type Page } from '../lib/corpus.ts';
import { reproduces, splitEntity } from '../lib/vocab.ts';
import { checkRegistry } from './registry.ts';
import { checkSchema } from './schema.ts';
import { checkStyle } from './style.ts';

export interface Finding {
  code: string;
  level: 'error' | 'warning';
  file: string;
  line?: number;
  message: string;
}

export const PAGE_TYPES = ['reference', 'concept', 'guide', 'tutorial', 'recipe', 'cheatsheet'] as const;

/** Per type, groups of blocks of which at least one must be present. */
const REQUIRED_BLOCKS: Record<string, string[][]> = {
  reference: [['signature'], ['params'], ['returns'], ['compat'], ['example']],
  concept: [['diagram', 'comparison'], ['example']],
  guide: [['steps'], ['example'], ['caveat']],
  tutorial: [['steps'], ['example'], ['checkpoint']],
  recipe: [['example'], ['caveat']],
  cheatsheet: [['syntax-card']],
};

/** Site routes that are not content, so links to them are valid. */
export const SITE_ROUTES = ['/', '/search/', '/theme/', '/offline/', '/accessibility/', '/attribution/'];

export type EntityStatus = 'known' | 'undeclared' | 'missing';

/**
 * Whether an entity exists. `undeclared` means its topic is real but nobody has listed that topic's
 * entities yet, so the answer is unknown rather than no (coverage rule C4).
 */
export function entityStatus(corpus: Corpus, id: string): EntityStatus {
  const { topic, name } = splitEntity(id);
  if (corpus.pages.some((page) => page.data.entities?.includes(id))) return 'known';
  if (!name || !corpus.vocab.topics.has(topic)) return 'missing';
  const universe = corpus.vocab.universes.get(topic);
  if (!universe) return 'undeclared';
  return universe.entities.some((entity) => entity.name === name) ? 'known' : 'missing';
}

const today = () => new Date().toISOString().slice(0, 10);

export function checkPage(corpus: Corpus, page: Page, now = today()): Finding[] {
  const { vocab } = corpus;
  const { data, body, file } = page;
  const found: Finding[] = [];
  const error = (code: string, message: string, line?: number) =>
    found.push({ code, level: 'error', file, line, message });
  /** Something a draft may still be missing, but no other page may. */
  const unlessDraft = (code: string, message: string, line?: number) =>
    found.push({ code, level: data.status === 'draft' ? 'warning' : 'error', file, line, message });

  if (page.frontmatterError) {
    error('SCHEMA', page.frontmatterError);
    return found;
  }
  for (const issue of checkSchema(corpus.root, data)) error(issue.code, issue.message);

  // ── Identity ────────────────────────────────────────────────────────
  // Without one of these there is no id to compare with, and the schema has already said which is missing.
  if (data.type && data.domain && data.topic && data.slug) {
    const expectedId = `${data.type}/${data.domain}/${data.topic}/${data.slug}`;
    if (data.id !== expectedId) error('FM010', `id must be "${expectedId}"`);
    if (file !== `content/${expectedId}.mdx`) error('FM010', `file must be content/${expectedId}.mdx`);
  }
  const twin = corpus.pages.find((other) => other !== page && other.url === page.url);
  if (twin) {
    error('UR001', `${page.url} is also the URL of ${twin.file}. Page type is not part of a URL, so one of them needs another slug`);
  }

  // ── Taxonomy ────────────────────────────────────────────────────────
  const topic = vocab.topics.get(`${data.domain}/${data.topic}`);
  if (data.topic && data.domain && !topic) {
    error('FM006', `topic "${data.topic}" is not in taxonomy/topics.yaml under "${data.domain}"`);
  }
  for (const tag of data.tags ?? []) {
    if (!vocab.tags.has(tag)) error('FM005', `tag "${tag}" is not in taxonomy/tags.yaml`);
  }

  // ── Compatibility ───────────────────────────────────────────────────
  const rows = data.compat?.targets ?? [];
  for (const row of rows) {
    const target = vocab.targets.get(row.target);
    if (!target) {
      error('FM007', `compat target "${row.target}" is not in taxonomy/targets.yaml`);
      continue;
    }
    const bounds = [row.since, row.until].filter((v): v is string => typeof v === 'string');
    const invalid = bounds.filter((version) => !isValidVersion(target, version));
    for (const version of invalid) {
      error('FM008', `"${version}" is not a valid ${target.version_scheme} version of ${row.target}`);
    }
    if (!invalid.length && row.since && row.until && compareVersions(target, row.since, row.until) > 0) {
      error('CV003', `${row.target}: since ${row.since} is later than until ${row.until}`);
    }
    const nonTrivial = [
      row.partial && 'partial',
      row.flags?.length && 'flags',
      row.prefix && 'prefix',
      row.until && 'until',
    ].filter(Boolean);
    if (nonTrivial.length && !row.source) {
      error('CV005', `${row.target}: a row with ${nonTrivial.join(', ')} needs a source`);
    }
    if (row.source && !vocab.sources.has(row.source)) {
      error('FM003', `${row.target}: source "${row.source}" is not in sources/registry.yaml`);
    }
  }
  if (data.type === 'reference' && topic) {
    const missing = topic.requiredTargets.filter((id) => !rows.some((row) => row.target === id));
    if (missing.length) {
      unlessDraft('CV006', `compat does not cover: ${missing.join(', ')}. Add a row for each, with "since: null" and a note where it is not supported`);
    }
  }

  // ── Sources and licences ────────────────────────────────────────────
  // A compat row cites a source as much as sources[] does, and meets the same three gates.
  const cited = new Map<string, string>();
  for (const row of rows) if (row.source) cited.set(row.source, `compat row "${row.target}" cites`);
  for (const source of data.sources ?? []) cited.set(source.id, 'sources[] cites');
  for (const source of data.sources ?? []) {
    const entry = vocab.sources.get(source.id);
    if (!entry) error('FM003', `source "${source.id}" is not in sources/registry.yaml`);
    else if (source.attribution && source.attribution.trim() !== entry.attribution_text?.trim()) {
      error('FM016', `attribution for "${source.id}" must match attribution_text in sources/registry.yaml`);
    }
  }
  for (const [id, where] of cited) {
    const entry = vocab.sources.get(id);
    if (!entry) continue;
    if (entry.mode === 'D') {
      error('LC001', `${where} "${id}", which is mode D, reference only. It may never be cited`);
      continue;
    }
    // Citation is not reproduction (ADR-0017). A Mode A source is cited as authority: the page's text is
    // its own and only a section pointer (pinned_ref, gated by FM004) is recorded. Copyright governs
    // copying, not bibliography, so the reproduction gates below — a verified licence (LC002) and a
    // rendered attribution notice (FM016) — apply to Mode B/C, which reproduce, never to a Mode A citation.
    if (!reproduces(entry.mode)) continue;
    if (!entry.licence_verified) {
      const level = isPublic(data.status) ? 'error' : 'warning';
      found.push({ code: 'LC002', level, file, line: undefined, message: `${where} "${id}", which is licence_verified: false. A person must read its licence before a published page may reproduce it` });
    } else if (entry.attribution_required && !entry.attribution_text) {
      error('FM016', `source "${id}" requires attribution, and the registry has no attribution_text to render`);
    }
  }

  // ── Verification ────────────────────────────────────────────────────
  if (typeof data.last_verified === 'string') {
    if (data.last_verified > now) error('FM012', `last_verified ${data.last_verified} is in the future`);
    if (data.last_verified < data.created) {
      error('FM012', `last_verified ${data.last_verified} is before created ${data.created}`);
    }
  }
  for (const entry of Array.isArray(data.verified_against) ? data.verified_against : []) {
    const [id = '', version = ''] = String(entry).split(/@(.*)/s);
    const target = vocab.targets.get(id);
    if (!target && !vocab.sources.has(id)) {
      error('FM007', `verified_against "${entry}" names neither a target nor a registered source`);
    } else if (target && !isValidVersion(target, version)) {
      error('FM008', `verified_against "${entry}" is not a valid ${target.version_scheme} version`);
    }
  }
  if (data.confidence === 'verified') {
    const authors = (data.contributors ?? []).filter((c) => c.role === 'author').map((c) => c.handle);
    if (!data.verified_by) error('FM013', 'confidence: verified needs verified_by');
    else if (authors.length === 1 && authors[0] === data.verified_by) {
      error('FM013', `confidence: verified needs someone other than the sole author, "${authors[0]}"`);
    }
  }

  // ── References to other pages and entities ──────────────────────────
  const resolveEntity = (id: string, where: string, line?: number) => {
    const status = entityStatus(corpus, id);
    if (status === 'missing') error('FM009', `${where} "${id}" does not exist`, line);
    if (status === 'undeclared') {
      unlessDraft('FM009', `${where} "${id}" cannot be confirmed: no universe is declared for ${splitEntity(id).topic}`, line);
    }
  };
  const resolvePage = (id: string, where: string) => {
    if (!corpus.pages.some((other) => other.data.id === id)) error('FM009', `${where} "${id}" does not exist`);
  };
  for (const { target } of data.related ?? []) {
    if (target?.includes('#')) resolveEntity(target, 'related target');
    else if (target) resolvePage(target, 'related target');
  }
  if (data.superseded_by) resolvePage(data.superseded_by, 'superseded_by');
  for (const id of data.covers ?? []) resolveEntity(id, 'covers entry');
  for (const id of data.entities ?? []) {
    if (!vocab.topics.has(splitEntity(id).topic)) error('FM006', `entity "${id}" is in an unknown topic`);
  }
  for (const use of body.components) {
    if (use.name === 'EntityLink') resolveEntity(String(use.props.id ?? ''), '<EntityLink>', use.line);
    if (use.name === 'Compat') {
      const id = String(use.props.entity ?? '');
      const owner = corpus.pages.find((other) => other.data.entities?.includes(id) && other.data.compat);
      if (!owner) error('FM009', `<Compat entity="${id}"> matches no page with compat data`, use.line);
    }
  }
  for (const link of body.links) {
    if (!link.url.startsWith('/')) continue;
    const path = link.url.replace(/[?#].*$/, '');
    const destination = corpus.pages.find((other) => other.url === path);
    const known =
      destination || SITE_ROUTES.includes(path) || vocab.topics.has(path.slice(1, -1)) ||
      vocab.domains.has(path.slice(1, -1));
    if (!known) error('LN001', `link to ${link.url} goes nowhere`, link.line);
    else if (destination && !isPublic(destination.data.status) && isPublic(data.status)) {
      error('LN001', `link to ${link.url} leads to a page with status ${destination.data.status}, which readers cannot open`, link.line);
    }
  }

  // ── Body ────────────────────────────────────────────────────────────
  for (const problem of body.problems) error('BK002', problem.message, problem.line);
  const present = new Set(body.blocks.map((block) => block.type));
  if (body.components.some((use) => use.name === 'Checkpoint')) present.add('checkpoint');
  // Tutorials teach through "Step 1 …" sections rather than a <Steps> list.
  if (body.headings.some((heading) => /^Step \d+/.test(heading.text))) present.add('steps');
  for (const group of REQUIRED_BLOCKS[data.type] ?? []) {
    if (group.some((type) => present.has(type))) continue;
    // A verified example may not exist yet. A draft may defer it, but the gap is tracked (BK010) so it is
    // never silently absent or filled with an invented one; a published page must have one. Every other
    // required block stays a hard error — those come from import or spec and are always available.
    if (group.length === 1 && group[0] === 'example') {
      unlessDraft('BK010', `a ${data.type} page needs a verified example; a draft may defer it until one can be executed`);
    } else {
      error('BK001', `a ${data.type} page needs a ${group.join(' or ')} block`);
    }
  }
  let previous = 1;
  for (const heading of body.headings) {
    if (heading.depth === 1) error('BK003', 'the title is the only h1. Start sections at ##', heading.line);
    else if (heading.depth > previous + 1) {
      error('BK003', `heading "${heading.text}" skips a level`, heading.line);
    }
    previous = heading.depth;
  }

  // ── Examples ────────────────────────────────────────────────────────
  for (const code of body.codes) {
    const at = code.line;
    if (code.example && !code.value.trim()) error('EX002', '<Example> has no code', at);
    if (!code.verify) {
      if (code.example) error('EX002', `<Example> needs verify="…", one of: ${VERIFY_MODES.join(', ')}`, at);
      continue;
    }
    if (!(VERIFY_MODES as readonly string[]).includes(code.verify)) {
      error('EX002', `unknown verify mode "${code.verify}". Use one of: ${VERIFY_MODES.join(', ')}`, at);
    } else if (code.verify === 'none') {
      if (!code.reason) error('EX001', 'verify="none" needs a reason: a second code block starting with "reason:"', at);
    } else {
      const [id = '', version = ''] = (code.target ?? '').split('@');
      const target = vocab.targets.get(id);
      if (!target || !isValidVersion(target, version)) {
        error('EX002', `verify="${code.verify}" needs target="name@version" from taxonomy/targets.yaml, found "${code.target ?? ''}"`, at);
      }
    }
    for (const name of code.requires) {
      if (!fileBeside(corpus.root, file, name)) error('EX003', `requires "${name}", which is not a file next to the page`, at);
    }
  }
  for (const use of body.components) {
    if (use.name !== 'Diagram') continue;
    if (!existsSync(join(corpus.root, 'content', String(use.props.src)))) {
      error('BK002', `diagram file ${basename(String(use.props.src))} does not exist next to the page`, use.line);
    }
    if (!use.props.alt) error('BK002', '<Diagram> needs alt text', use.line);
  }

  // ── Style ───────────────────────────────────────────────────────────
  for (const { word, line, banned } of checkStyle(page.source)) {
    if (banned) error('ST001', `"${word}" is banned. To keep it, end the line with {/* allow:${word} */} and explain why in review`, line);
    else found.push({ code: 'ST002', level: 'warning', file, line, message: `"${word}" is on the style guide's list. Fine if it is a technical term here` });
  }
  return found;
}

export function checkTaxonomy(corpus: Corpus): Finding[] {
  const { vocab, root } = corpus;
  const found: Finding[] = [];
  const error = (code: string, file: string, message: string) =>
    found.push({ code, level: 'error', file, message });
  const TOPICS = 'taxonomy/topics.yaml';

  const schema = JSON.parse(readFileSync(join(root, 'schemas/page.schema.json'), 'utf8'));
  const declared: string[] = schema.properties.domain.enum;
  for (const id of declared) if (!vocab.domains.has(id)) error('T0', TOPICS, `domain "${id}" is in the schema but not here`);
  for (const domain of vocab.domains.values()) {
    if (!declared.includes(domain.id)) error('T0', TOPICS, `domain "${domain.id}" is not in page.schema.json. A new domain needs an ADR`);
    if (!Number.isInteger(domain.stalenessDays)) error('T0', TOPICS, `domain "${domain.id}" needs staleness_days`);
  }
  for (const [id, topic] of vocab.topics) {
    const parts = id.split('/');
    if (parts.length > 5) error('T1', TOPICS, `${id} is ${parts.length} levels deep. The limit is 5, domain included`);
    const slug = parts.at(-1)!;
    if (/^v?\d+([._-]\d+)*$/.test(slug)) error('T6', TOPICS, `${id}: a version is never a topic. Put it in compat`);
    else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) error('T4', TOPICS, `${id}: topic names are lowercase and hyphenated`);
    for (const target of topic.requiredTargets) {
      if (!vocab.targets.has(target)) error('FM007', TOPICS, `${id} requires unknown target "${target}"`);
    }
  }

  const TARGETS = 'taxonomy/targets.yaml';
  for (const target of vocab.targets.values()) {
    if (!SCHEMES.includes(target.version_scheme)) error('CV002', TARGETS, `${target.id}: unknown version_scheme "${target.version_scheme}"`);
    else if (LISTED_SCHEMES.includes(target.version_scheme) && !target.order?.length) {
      error('CV002', TARGETS, `${target.id}: ${target.version_scheme} versions need an "order" list`);
    }
  }

  const topicOf = (id: string) => vocab.topics.has(splitEntity(id).topic);
  for (const { symbol, entity, names } of vocab.symbols) {
    if (entity && !topicOf(entity)) error('FM009', 'taxonomy/symbols.yaml', `${symbol}: entity "${entity}" is in an unknown topic`);
    if (!names?.length) error('FM009', 'taxonomy/symbols.yaml', `${symbol} has no names`);
  }
  for (const [id, score] of vocab.prominence) {
    if (!topicOf(id)) error('FM009', 'taxonomy/prominence.yaml', `"${id}" is in an unknown topic`);
    if (!(score >= 0 && score <= 100)) error('FM009', 'taxonomy/prominence.yaml', `"${id}": ${score} is outside 0-100`);
  }
  for (const universe of vocab.universes.values()) {
    const names = universe.entities.map((entity) => entity.name);
    if (!vocab.topics.has(universe.topic)) error('FM006', universe.file, `topic "${universe.topic}" is not in topics.yaml`);
    if (names.length !== universe.universe_size) error('UN001', universe.file, `universe_size is ${universe.universe_size} but ${names.length} entities are listed`);
    if (new Set(names).size !== names.length) error('UN001', universe.file, 'an entity is listed twice');
    if (!vocab.sources.has(universe.source?.id)) error('FM003', universe.file, `source "${universe.source?.id}" is not in sources/registry.yaml`);
    if (!universe.source?.pinned_ref) error('FM004', universe.file, 'source has no pinned_ref');
  }

  const REDIRECTS = 'content/_redirects.yaml';
  const urls = new Set(corpus.pages.map((page) => page.url));
  for (const { from, to } of vocab.redirects) {
    if (!/^\/.+\/$/.test(from ?? '') || !/^\/.+\/$/.test(to ?? '')) error('RD001', REDIRECTS, `"${from}" → "${to}": both need a leading and a trailing slash`);
    if (urls.has(from)) error('RD001', REDIRECTS, `${from} still has a page, so the redirect would hide it`);
    if (!urls.has(to) && !vocab.topics.has(to?.slice(1, -1))) error('RD001', REDIRECTS, `${to} is not a page or a topic`);
  }
  return found;
}

export function checkCorpus(corpus: Corpus): Finding[] {
  return [
    ...corpus.pages.flatMap((page) => checkPage(corpus, page)),
    ...checkTaxonomy(corpus),
    ...checkRegistry(corpus),
  ];
}
