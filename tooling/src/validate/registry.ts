/**
 * Source registry rules, ported from tooling/prototype/registry_check.py.
 *
 * An entry nobody has verified is incomplete by design. Citing it is blocked, so its missing
 * obligations can do no harm and are not reported. A verified entry must be complete: from that
 * moment it can be cited, and an obligation we cannot render is a licence violation in waiting.
 */
import type { Corpus } from '../lib/corpus.ts';
import type { Finding } from './rules.ts';

/** Whether a licence is share-alike. A sample adapted from share-alike text can never be CC0 (risk R3). */
const SHARE_ALIKE: Record<string, boolean> = {
  'CC-BY-SA-4.0': true, 'CC-BY-SA-3.0': true, 'CC-BY-SA-2.5': true, 'GPL-2.0': true, 'GPL-3.0': true,
  'AGPL-3.0': true, 'LGPL-3.0': true, 'MPL-2.0': true, 'EPL-2.0': true, 'OSL-3.0': true,
  'CC0-1.0': false, 'CC-BY-4.0': false, 'CC-BY-3.0': false, MIT: false, 'Apache-2.0': false,
  'BSD-2-Clause': false, 'BSD-3-Clause': false, ISC: false, Unlicense: false, Zlib: false, 'PSF-2.0': false,
};

export function checkRegistry(corpus: Corpus): Finding[] {
  const found: Finding[] = [];
  for (const source of corpus.vocab.sources.values()) {
    const report = (level: Finding['level'], message: string) =>
      found.push({ code: 'LC004', level, file: 'sources/registry.yaml', message: `${source.id}: ${message}` });
    const error = (message: string) => report('error', message);

    if (!source.licence_claimed) error('no licence_claimed');
    if (typeof source.licence_verified !== 'boolean') error('licence_verified must be true or false');
    if (!source.url) error('no url');
    if (!['A', 'B', 'C', 'D'].includes(source.mode)) error(`mode "${source.mode}" is not A, B, C or D`);
    if (!source.permitted_use?.length) error('no permitted_use');

    // Mode and licence have to agree from the moment the entry exists.
    const proprietary = /proprietary/i.test(source.licence_claimed ?? '');
    if (source.mode === 'B' && proprietary) {
      error('mode B reuses the text itself, which a proprietary licence does not permit');
    }
    if (source.mode === 'A' && proprietary && !source.second_source_required) {
      report('warning', 'mode A on a proprietary source. Every claim needs a second, independent source (rule R1)');
    }

    if (!source.licence_verified) {
      if (!source.notes) error('not verified and no notes. Say what a reviewer has to confirm');
      continue;
    }
    if (!source.licence_url) error('verified without licence_url. Record the page you read');
    if (!source.verified_by) error('verified without verified_by. A person has to stand behind it');
    if (!source.verified_on) error('verified without verified_on');
    if (typeof source.attribution_required !== 'boolean') {
      error('verified, but attribution_required is not true or false');
    } else if (source.attribution_required && !source.attribution_text) {
      error('attribution is required, but there is no attribution_text to render');
    }
    const implied = SHARE_ALIKE[source.licence_claimed?.trim() ?? ''];
    if (typeof source.share_alike !== 'boolean') error('verified, but share_alike is not true or false');
    else if (implied !== undefined && implied !== source.share_alike) {
      error(`${source.licence_claimed} means share_alike: ${implied}, but the entry says ${source.share_alike}. One of the two is wrong`);
    }
  }
  return found;
}
