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
      const response = await fetch(origin + path, { redirect: 'manual', headers: { 'user-agent': 'docs-smoke-test' }, signal: AbortSignal.timeout(15_000) });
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
    await check(`${url.slice(0, -1)}.md`, (r) => ok(r) ?? (r.headers.get('x-wefik-confidence') === data.confidence ? undefined : 'has no verification headers'));
  }
  return { checked, found };
}
