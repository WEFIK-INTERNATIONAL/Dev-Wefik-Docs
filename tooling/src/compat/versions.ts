/**
 * Version validity and ordering, per the scheme each target declares.
 *
 * "3.10" > "3.9" is false as text and true under every scheme used here, so no other code may
 * compare versions directly.
 */
export interface Target {
  id: string;
  name: string;
  category: string;
  version_scheme: string;
  /** Oldest to newest, for schemes whose order cannot be computed. */
  order?: string[];
}

const DOTTED = /^\d+(\.\d+)*$/;
const PATTERNS: Record<string, RegExp> = {
  // Upstreams and the frontmatter spec both write partial versions such as node "0.10".
  semver: /^\d+(\.\d+){0,2}(-[\dA-Za-z-]+(\.[\dA-Za-z-]+)*)?(\+[\dA-Za-z.-]+)?$/,
  'numeric-dotted': DOTTED,
  calver: DOTTED,
  'major-numeric': /^\d+$/,
};
/** Schemes that are only meaningful with an explicit `order` list. */
export const LISTED_SCHEMES = ['named', 'spec-edition'];
export const SCHEMES = [...Object.keys(PATTERNS), ...LISTED_SCHEMES];

export function isValidVersion(target: Target, version: string): boolean {
  if (LISTED_SCHEMES.includes(target.version_scheme)) return target.order?.includes(version) ?? false;
  return PATTERNS[target.version_scheme]?.test(version) ?? false;
}

/** Negative when `a` is older than `b`. Both must be valid for the target. */
export function compareVersions(target: Target, a: string, b: string): number {
  for (const version of [a, b]) {
    if (!isValidVersion(target, version)) {
      throw new RangeError(`"${version}" is not a valid ${target.version_scheme} version of ${target.id}`);
    }
  }
  if (LISTED_SCHEMES.includes(target.version_scheme)) {
    return target.order!.indexOf(a) - target.order!.indexOf(b);
  }
  const split = (version: string) => {
    const [core = '', ...pre] = version.replace(/\+.*$/, '').split('-');
    return { core: core.split('.').map(Number), pre: pre.join('-') };
  };
  const [x, y] = [split(a), split(b)];
  for (let i = 0; i < Math.max(x.core.length, y.core.length); i++) {
    const diff = (x.core[i] ?? 0) - (y.core[i] ?? 0);
    if (diff) return diff;
  }
  return comparePrerelease(x.pre, y.pre);
}

/** Semver 2.0.0, section 11: a release outranks its prereleases; numeric parts rank below text. */
function comparePrerelease(a: string, b: string): number {
  if (a === b) return 0;
  if (!a || !b) return a ? -1 : 1;
  const [x, y] = [a.split('.'), b.split('.')];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const [p, q] = [x[i], y[i]];
    if (p === q) continue;
    if (p === undefined || q === undefined) return p === undefined ? -1 : 1;
    const [pn, qn] = [/^\d+$/.test(p), /^\d+$/.test(q)];
    if (pn && qn) return Number(p) - Number(q);
    if (pn !== qn) return pn ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}
