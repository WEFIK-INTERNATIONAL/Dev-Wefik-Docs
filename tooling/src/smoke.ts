/** Checks a live deployment: the pages answer, carry their headers, and leak no draft. */
import type { Corpus } from './lib/corpus.ts';
import { isPublic } from './lib/corpus.ts';
import type { Finding } from './validate/rules.ts';

export async function smoke(corpus: Corpus, origin: string): Promise<{ checked: number; found: Finding[] }> {
  const found: Finding[] = [];
  let checked = 0;
  const check = async (path: string, test: (response: Response, body: string) => string | undefined) => {
    checked++;
    let problem: string | undefined;
    try {
      // Follow redirects so a draft whose dotted slug trips the host's trailing-slash normalisation
      // (e.g. /array/symbol.iterator/ -> /array/symbol.iterator -> 404) is judged by where it lands, not by
      // the 308 on the way: a draft is a leak only if it actually SERVES content, not if it redirects to 404.
      const response = await fetch(origin + path, { redirect: 'follow', headers: { 'user-agent': 'docs-smoke-test' }, signal: AbortSignal.timeout(15_000) });
      problem = test(response, await response.text());
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
    if (problem) found.push({ code: 'SM001', level: 'error', file: origin + path, message: problem });
  };
  const ok = (r: Response) => (r.status === 200 ? undefined : `answered ${r.status}`);

  await check('/', (r) => ok(r) ?? (r.headers.get('content-security-policy')?.includes('frame-ancestors') ? undefined : 'has no security headers: _headers was not applied'));
  await check('/search/', ok);
  await check('/pagefind/pagefind.js', ok);
  await check('/sw.js', (r) => ok(r) ?? (r.headers.get('cache-control')?.includes('no-cache') ? undefined : 'may be cached, which would pin readers to an old version'));
  await check('/no/such/page/', (r) => (r.status === 404 ? undefined : `answered ${r.status}, not 404`));
  for (const { url, data } of corpus.pages) {
    if (!isPublic(data.status)) {
      await check(url, (r) => (r.status === 404 ? undefined : `is a ${data.status} and answered ${r.status}`));
      continue;
    }
    await check(url, (r, body) => ok(r) ?? (body.includes('class="verification') ? undefined : 'shows no verification state'));
    // ADR-0018 moved the verification state out of a per-page HTTP header and into the .md's own frontmatter,
    // so the header count no longer grows with the corpus. Check the served .md carries its confidence there.
    await check(`${url.slice(0, -1)}.md`, (r, body) => ok(r) ?? (new RegExp(`^confidence: ${data.confidence}$`, 'm').test(body) ? undefined : 'the .md does not carry its confidence in frontmatter (ADR-0018)'));
  }
  return { checked, found };
}
