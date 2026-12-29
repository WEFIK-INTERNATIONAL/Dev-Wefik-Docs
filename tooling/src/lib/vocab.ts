/** The controlled vocabularies in taxonomy/ and sources/, loaded once and indexed. */
import { globSync } from 'node:fs';
import type { Target } from '../compat/versions.ts';
import { readYaml } from './yaml.ts';

export interface Topic {
  /** Path below the domain, `python/stdlib/collections`. */
  path: string;
  domain: string;
  name: string;
  children: string[];
  /** Inherited from the nearest ancestor that sets it. */
  requiredTargets: string[];
}

export interface Domain {
  id: string;
  name: string;
  description?: string;
  stalenessDays: number;
  topics: string[];
}

export interface Source {
  id: string;
  name: string;
  publisher: string;
  url: string;
  licence_url?: string;
  type: string;
  licence_claimed: string;
  licence_verified: boolean;
  verified_by: string | null;
  verified_on: string | null;
  mode: 'A' | 'B' | 'C' | 'D';
  permitted_use: string[];
  attribution_required: boolean | null;
  attribution_text: string | null;
  share_alike: boolean | null;
  /** Set where one proprietary source may not stand alone behind a claim. */
  second_source_required?: boolean;
  notes?: string;
}

/**
 * Whether citing a source reproduces its protected expression or data, so a published page needs its
 * licence verified first. Mode B adapts or reproduces text; Mode C imports data — both reproduce. Mode A
 * cites as authority in the page's own words with a pinned_ref, which copyright does not restrict
 * (ADR-0017); Mode D is never cited at all (LC001). The licence gate (LC002/FM016) and the publishable
 * dry-run both key on this, so the citation-vs-reproduction line lives in one place.
 */
export const reproduces = (mode: Source['mode']): boolean => mode === 'B' || mode === 'C';

export interface SymbolEntry {
  symbol: string;
  names: string[];
  scope: string[];
  entity?: string;
}

export interface Universe {
  file: string;
  topic: string;
  source: { id: string; pinned_ref: string };
  universe_size: number;
  entities: { name: string; kind: string; tranche: number; prominence?: number }[];
}

export interface Redirect {
  from: string;
  to: string;
  reason: string;
  added: string;
}

export interface Vocab {
  domains: Map<string, Domain>;
  /** Keyed by `{domain}/{path}`. */
  topics: Map<string, Topic>;
  tags: Set<string>;
  targets: Map<string, Target>;
  sources: Map<string, Source>;
  symbols: SymbolEntry[];
  prominence: Map<string, number>;
  /** Keyed by `{domain}/{path}`. A topic without one has unknown coverage, not zero. */
  universes: Map<string, Universe>;
  redirects: Redirect[];
}

interface TopicNode {
  name: string;
  required_targets?: string[];
  topics?: Record<string, TopicNode>;
}

interface DomainNode extends TopicNode {
  description?: string;
  staleness_days: number;
}

export function loadVocab(root: string): Vocab {
  const domains = new Map<string, Domain>();
  const topics = new Map<string, Topic>();
  const tree = readYaml<{ domains: Record<string, DomainNode> }>(root, 'taxonomy/topics.yaml');

  const addTopics = (domain: string, parent: string, node: TopicNode, inherited: string[]) => {
    const required = node.required_targets?.length ? node.required_targets : inherited;
    const children: string[] = [];
    for (const [slug, child] of Object.entries(node.topics ?? {})) {
      const path = parent ? `${parent}/${slug}` : slug;
      children.push(path);
      // Set before recursing, so the map lists a topic ahead of its children.
      const topic: Topic = { path, domain, name: child.name, children: [], requiredTargets: [] };
      topics.set(`${domain}/${path}`, topic);
      const below = addTopics(domain, path, child, required);
      topic.children = below.children;
      topic.requiredTargets = below.required;
    }
    return { children, required };
  };
  for (const [id, node] of Object.entries(tree.domains)) {
    domains.set(id, {
      id,
      name: node.name,
      description: node.description,
      stalenessDays: node.staleness_days,
      topics: addTopics(id, '', node, []).children,
    });
  }

  const families = readYaml<{ families: Record<string, { tags: Record<string, string> }> }>(
    root,
    'taxonomy/tags.yaml',
  ).families;
  const targets = readYaml<{ targets: Record<string, Omit<Target, 'id'>> }>(
    root,
    'taxonomy/targets.yaml',
  ).targets;
  const sources = readYaml<{ sources: Record<string, Omit<Source, 'id'>> }>(
    root,
    'sources/registry.yaml',
  ).sources;
  const withIds = <T extends { id: string }>(items: Record<string, Omit<T, 'id'>>) =>
    new Map(Object.entries(items).map(([id, item]) => [id, { id, ...item } as T]));

  const universes = new Map<string, Universe>();
  for (const file of globSync('taxonomy/universes/*.yaml', { cwd: root }).sort()) {
    const universe = readYaml<Omit<Universe, 'file'>>(root, file);
    universes.set(universe.topic, { ...universe, file });
  }

  return {
    domains,
    topics,
    tags: new Set(Object.values(families).flatMap((family) => Object.keys(family.tags))),
    targets: withIds<Target>(targets),
    sources: withIds<Source>(sources),
    symbols: readYaml<{ symbols: SymbolEntry[] }>(root, 'taxonomy/symbols.yaml').symbols,
    prominence: new Map(
      Object.entries(
        readYaml<{ overrides: Record<string, number> }>(root, 'taxonomy/prominence.yaml').overrides,
      ),
    ),
    universes,
    redirects: readYaml<{ redirects: Redirect[] | null }>(root, 'content/_redirects.yaml').redirects ?? [],
  };
}

/** Splits `domain/topic/path#Name`. */
export function splitEntity(id: string): { topic: string; name: string } {
  const hash = id.indexOf('#');
  return hash < 0 ? { topic: id, name: '' } : { topic: id.slice(0, hash), name: id.slice(hash + 1) };
}
