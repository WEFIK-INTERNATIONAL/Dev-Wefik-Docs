/** Generated from schemas/page.schema.json by `pnpm generate`. Do not edit by hand. */

/**
 * Frontmatter contract for every page in the corpus. Public interface: changes require an ADR. See docs/02-content/03-frontmatter-spec.md.
 */
export type PageFrontmatter = {
  /**
   * Semver of the schema this page conforms to.
   */
  schema_version: string;
  /**
   * {type}/{domain}/{topic}/{slug}. Immutable once published (FM010).
   */
  id: string;
  type: 'reference' | 'concept' | 'guide' | 'tutorial' | 'recipe' | 'cheatsheet';
  title: string;
  summary: string;
  slug: string;
  domain:
    | 'languages'
    | 'web-platform'
    | 'runtimes'
    | 'frameworks'
    | 'data'
    | 'protocols'
    | 'systems'
    | 'infrastructure'
    | 'security'
    | 'cs'
    | 'practice';
  /**
   * Must exist in taxonomy/topics.yaml (FM006).
   */
  topic: string;
  /**
   * Required for type=reference.
   */
  entities?: EntityId[];
  /**
   * Must exist in taxonomy/tags.yaml (FM005).
   */
  tags?: string[];
  difficulty: 'foundational' | 'working' | 'deep' | 'specialist';
  lifecycle: 'current' | 'maintenance' | 'legacy' | 'historical' | 'experimental';
  status: 'draft' | 'review' | 'published' | 'deprecated-page' | 'archived';
  /**
   * Required when status=deprecated-page (FM014).
   */
  superseded_by?: string;
  /**
   * null until a verifier fills it. Must be non-null when status=published (FM002).
   */
  last_verified?: Date | null;
  /**
   * target@version pairs actually checked. Must be non-empty when status=published.
   */
  verified_against?: string[] | null;
  /**
   * null until verified. Must differ from the sole author (FM013).
   */
  verified_by?: Handle | null;
  confidence: 'verified' | 'inferred' | 'unverified';
  /**
   * Required when status=published and the page contains normative blocks (FM011).
   */
  sources?: Source[];
  compat?: {
    targets: CompatTarget[];
  };
  related?: Relationship[];
  /**
   * @minItems 1
   */
  contributors: [
    {
      handle: Handle;
      role: 'author' | 'reviewer' | 'verifier' | 'translator';
    },
    ...{
      handle: Handle;
      role: 'author' | 'reviewer' | 'verifier' | 'translator';
    }[]
  ];
  created: Date;
  updated: Date;
  /**
   * Disclosure of AI assistance. See docs/05-ai/03-ai-authoring-loop.md.
   */
  authoring?: {
    ai_assisted: boolean;
    model?: string;
    prompt_version?: string;
    drafted?: Date;
    human_verified_by?: Handle;
    human_reviewed_by?: Handle;
  };
  locale?: string;
  translation_of?: string;
  source_commit?: string;
  prerequisites?: string[];
  outcomes?: string[];
  estimated_minutes?: number;
  task?: string;
  covers?: EntityId[];
  question?: string;
  misconceptions?: string[];
};
/**
 * {domain}/{topic-path}#{entity-name}. Entity name preserves upstream casing.
 */
export type EntityId = string;
export type Date = string;
export type Handle = string;
export type CompatTarget = {
  /**
   * Must exist in taxonomy/targets.yaml (CV001).
   */
  target: string;
  /**
   * null means never supported.
   */
  since: string | null;
  until?: string | null;
  partial?: boolean;
  flags?: string[];
  prefix?: string;
  notes?: string;
  source?: string;
  verified_against?: string;
};

export interface Source {
  type:
    | 'spec'
    | 'rfc'
    | 'source-code'
    | 'release-notes'
    | 'vendor-doc'
    | 'openly-licensed-corpus'
    | 'standard';
  /**
   * Must resolve in sources/registry.yaml (FM003).
   */
  id: string;
  url: string;
  /**
   * Spec section, RFC number, commit SHA or release tag. Required (FM004).
   */
  pinned_ref: string;
  accessed: Date;
  attribution?: string;
  quote?: string;
}
export interface Relationship {
  relation:
    | 'alternative_to'
    | 'replaced_by'
    | 'replaces'
    | 'requires'
    | 'see_also'
    | 'implements'
    | 'part_of'
    | 'contains'
    | 'equivalent_in';
  /**
   * Entity or page ID; must resolve (FM009).
   */
  target: string;
  note?: string;
}
