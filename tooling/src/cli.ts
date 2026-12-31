/** The `wefik` command. See tooling/README.md for commands, codes and exit statuses. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { joinParts } from './assemble.ts';
import { checkBudget, countFiles, FILES_PER_PROJECT, OFFLINE_LIMIT, weighOffline } from './budget.ts';
import { verifyExamples } from './examples.ts';
import { gradePage } from './grade/grade.ts';
import { isPublic, loadCorpus } from './lib/corpus.ts';
import { ConfigError, findRoot } from './lib/root.ts';
import { checkBuiltLinks, checkExternalLinks, checkMarkdownLinks } from './links.ts';
import { scaffold } from './new.ts';
import { createStaticServer } from './serve.ts';
import { smoke } from './smoke.ts';
import { checkDependencies } from './validate/dependencies.ts';
import { checkRegistry } from './validate/registry.ts';
import { checkPage, checkTaxonomy, type Finding } from './validate/rules.ts';

const HELP = `Usage: wefik <command>

  validate [path]                  schema, frontmatter and body rules
  taxonomy check                   topics, tags, targets, related[], universes
  sources check                    registry entries, pinned_ref, licence_verified
  licence check                    mode D guard, attribution, dependency licences
  links --internal | --external    link integrity, or liveness of cited sources
  verify:examples [path] [--mode]  run or parse every code sample
  compat [path] [--check]          import browser-compat-data (CC0) into compat blocks
  probe [topic]                    check declared entities exist in their runtime
  signature [topic]                extract real signatures (inspect / TypeScript lib)
  example [topic]                  generate and execute examples, recording real output
  publishable                      dry run: pages whose facts re-derive (ADR-0016 machine tier)
  published                        gate: a production build must have >=1 published content page
  publish [--write] [--undo]       move machine-ready, licence-cleared pages draft -> published
  verify <page-id> --by <handle>   a person signs off a page: confidence -> verified, indexable (ADR-0022)
  scaffold <language> <module>     create a whole module's pages from the runtime (python)
  budget                           payload budgets and file count on dist/
  assemble <directory>...          join builds of parts of the site into dist/
  grade [--explain] [page-id]      quality grade, and what each page still needs
  new <type> <topic-path>          scaffold a valid page
  serve [--port=4321]              serve dist/ with its headers and redirects
  smoke <url>                      check a live deployment

Exit status: 0 pass, 1 failure, 2 configuration, 3 licence violation, 4 budget breach`;

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    internal: { type: 'boolean' },
    external: { type: 'boolean' },
    explain: { type: 'boolean' },
    mode: { type: 'string' },
    domain: { type: 'string' },
    handle: { type: 'string' },
    by: { type: 'string' },
    port: { type: 'string' },
    check: { type: 'boolean' },
    data: { type: 'string' },
    write: { type: 'boolean' },
    undo: { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  },
});

/** Prints findings by file and returns the exit status they call for. */
function report(findings: Finding[], passed: string): number {
  const byFile = Map.groupBy(findings, (finding) => finding.file);
  for (const [file, items] of byFile) {
    console.log(`\n${file}`);
    for (const { level, code, line, message } of items) {
      const where = line ? `:${line}` : '';
      console.log(`  ${level === 'error' ? 'error  ' : 'warning'} ${(code + where).padEnd(12)} ${message.replaceAll('\n', '\n      ')}`);
      if (process.env.GITHUB_ACTIONS) {
        console.log(`::${level} file=${file}${line ? `,line=${line}` : ''},title=${code}::${message.replaceAll('%', '%25').replaceAll('\n', '%0A')}`);
      }
    }
  }
  const errors = findings.filter((finding) => finding.level === 'error');
  const warnings = findings.length - errors.length;
  const notes = warnings ? `, ${warnings} warning${warnings > 1 ? 's' : ''}` : '';
  console.log(`${findings.length ? '\n' : ''}${errors.length ? `FAIL  ${errors.length} error${errors.length > 1 ? 's' : ''}` : `ok    ${passed}`}${notes}`);
  if (errors.some((finding) => finding.code.startsWith('LC'))) return 3;
  if (errors.some((finding) => finding.code.startsWith('PB'))) return 4;
  return errors.length ? 1 : 0;
}

/** Repository-relative form of a path the user typed, wherever they typed it. */
const repoPath = (root: string, path: string) => relative(root, resolve(process.cwd(), path));

async function main(): Promise<number> {
  const [command = '', ...rest] = positionals;
  if (flags.help || !command) {
    console.log(HELP);
    return command || flags.help ? 0 : 2;
  }
  const root = findRoot();
  const dist = join(root, 'dist');
  const needDist = () => {
    if (!existsSync(join(dist, 'index.html'))) throw new ConfigError('dist/ is not built. Run pnpm build first');
  };
  const pageFindings = (corpus = loadCorpus(root)) => corpus.pages.flatMap((page) => checkPage(corpus, page));

  switch (command === 'validate' || !['taxonomy', 'sources', 'licence'].includes(command) ? command : `${command} ${rest[0] ?? ''}`) {
    case 'validate': {
      const corpus = loadCorpus(root);
      const only = rest.map((path) => repoPath(root, path));
      const pages = corpus.pages.filter((page) => !only.length || only.some((path) => page.file.startsWith(path)));
      if (!pages.length) throw new ConfigError(`No pages under ${rest.join(', ') || 'content/'}`);
      return report(pages.flatMap((page) => checkPage(corpus, page)), `${pages.length} page${pages.length > 1 ? 's' : ''} valid`);
    }
    case 'taxonomy check': {
      const corpus = loadCorpus(root);
      const { topics, tags, targets, universes } = corpus.vocab;
      const findings = [
        ...checkTaxonomy(corpus),
        ...pageFindings(corpus).filter((f) => /^(FM00[5-9]|CV00[123]|UR)/.test(f.code)),
      ];
      return report(findings, `${topics.size} topics, ${tags.size} tags, ${targets.size} targets, ${universes.size} universes`);
    }
    case 'sources check': {
      const corpus = loadCorpus(root);
      const all = [...corpus.vocab.sources.values()];
      const waiting = all.filter((source) => !source.licence_verified);
      const modes = Map.groupBy(all, (source) => source.mode);
      console.log(`${all.length} sources: ${[...modes].sort().map(([mode, items]) => `mode ${mode} × ${items.length}`).join(', ')}`);
      if (waiting.length) console.log(`Waiting for a person to read the licence, so no published page may cite them: ${waiting.map((source) => source.id).join(', ')}`);
      const findings = [
        ...checkRegistry(corpus),
        ...pageFindings(corpus).filter((f) => ['FM003', 'FM004', 'LC002'].includes(f.code)),
      ];
      return report(findings, `registry is sound, ${all.length - waiting.length} of ${all.length} licences verified`);
    }
    case 'licence check': {
      const { packages, found } = checkDependencies(root);
      const findings = [...pageFindings().filter((f) => /^(LC|FM016)/.test(f.code)), ...found];
      return report(findings, `no blocked licence in ${packages} dependencies, no reference-only source cited`);
    }
    case 'links': {
      if (flags.external) {
        const { checked, found } = await checkExternalLinks(loadCorpus(root));
        return report(found, `${checked} external links answer`);
      }
      const markdown = checkMarkdownLinks(root);
      const built = existsSync(join(dist, 'index.html')) ? checkBuiltLinks(dist) : undefined;
      return report(
        [...markdown.found, ...(built?.found ?? [])],
        `${markdown.checked} Markdown links${built ? `, ${built.checked} links across ${built.pages} built pages` : ' (dist/ is not built, so rendered links were not checked)'}`,
      );
    }
    case 'verify:examples': {
      const path = rest[0] && repoPath(root, rest[0]);
      const { ran, parsed, excused, unchecked, found } = verifyExamples(loadCorpus(root), { path, mode: flags.mode });
      const other = Object.entries(unchecked).map(([lang, n]) => `${n} ${lang}`).join(', ');
      return report(found, `${ran} ran, ${parsed} parsed, ${excused} marked not verifiable with a reason${other ? `. No parser for: ${other}` : ''}`);
    }
    case 'verify': {
      // A person signs off one published page: confidence unverified -> verified, which is the one thing
      // that makes it indexable (ADR-0022). This never touches licence_verified (the owner's gate) or facts.
      const corpus = loadCorpus(root);
      const abs = (f: string) => (existsSync(f) ? f : join(root, f));
      const id = rest[0];
      const by = flags.by ?? flags.handle;
      if (!id) throw new ConfigError('Usage: wefik verify <page-id> --by <handle>');
      if (!by) throw new ConfigError('wefik verify needs --by <handle>: the handle of the person vouching for this page');
      const page = corpus.pages.find((p) => p.data.id === id);
      if (!page) throw new ConfigError(`No page has id ${id}`);
      if (!isPublic(page.data.status)) throw new ConfigError(`${id} is not published, so there is nothing to verify (only a published page can be).`);
      if (page.data.confidence === 'verified') { console.log(`${id} is already verified.`); return 0; }
      const { verifyText } = await import('./publish.ts');
      const on = new Date().toISOString().slice(0, 10);
      const text = readFileSync(abs(page.file), 'utf8');
      const out = verifyText(text, by, on);
      if (out === text) throw new ConfigError(`${id}: expected a published, unverified page to verify.`);
      writeFileSync(abs(page.file), out);
      console.log(`Verified ${id} as ${by} on ${on}. It is now indexable (ADR-0022); rebuild to publish the change.`);
      return 0;
    }
    case 'scaffold': {
      const language = rest[0];
      const module = rest[1];
      if (!language || !module) throw new ConfigError('Usage: wefik scaffold <language> <module>  (language: python)');
      if (language !== 'python') throw new ConfigError(`wefik scaffold does not support "${language}" yet (python only)`);
      const { scaffoldPython } = await import('./scaffold.ts');
      const date = new Date().toISOString().slice(0, 10);
      const result = scaffoldPython(root, module, date);
      if (result.skipped) { console.log(`skip ${module}: ${result.skipped}`); return 0; }
      console.log(`${module}: wrote ${result.wrote} page(s) (${result.withExample} with an executed example)${result.gaps.length ? `; ${result.gaps.length} entity(ies) left undocumented (no machine signature): ${result.gaps.join(', ')}` : ''}`);
      console.log(`Next: pnpm wefik validate content/reference/languages/python/stdlib/${module} && pnpm wefik publish --write`);
      return 0;
    }
    case 'compat': {
      const { runImport } = await import('./compat/import-pages.ts');
      let bcd: Record<string, unknown>;
      try {
        bcd = flags.data
          ? JSON.parse(readFileSync(resolve(flags.data), 'utf8'))
          : createRequire(import.meta.url)('@mdn/browser-compat-data');
      } catch (error) {
        throw new ConfigError(`Could not load browser-compat-data. Install it in tooling/ (pnpm --filter @wefik/cli add -D @mdn/browser-compat-data) or pass --data <data.json>.\n  ${error instanceof Error ? error.message : error}`);
      }
      const path = rest[0] && repoPath(root, rest[0]);
      const { changed, findings, summary } = runImport(root, bcd, { path, check: flags.check });
      for (const file of changed) console.log(`  ${flags.check ? 'would update' : 'updated'} ${file}`);
      return report(findings, summary);
    }
    case 'probe': {
      const { probeUniverse } = await import('./probe/probe.ts');
      const corpus = loadCorpus(root);
      const only = rest[0];
      const findings: Finding[] = [];
      let probed = 0;
      const notChecked: string[] = [];
      for (const universe of corpus.vocab.universes.values()) {
        if (only && !universe.topic.includes(only)) continue;
        const { findings: found, language, checked } = probeUniverse(universe);
        if (!checked) { notChecked.push(`${universe.topic} (${language})`); continue; }
        probed++;
        findings.push(...found);
      }
      if (notChecked.length) {
        console.log(`\nNOT CHECKED — no runtime prober for these languages yet; reported as unknown, never as absent:`);
        for (const t of notChecked) console.log(`  ${t}`);
      }
      return report(findings, `${probed} universes probed against their runtimes; ${notChecked.length} not checked (no prober for their language)`);
    }
    case 'signature': {
      const { signaturesForUniverse } = await import('./probe/signature.ts');
      const corpus = loadCorpus(root);
      const only = rest[0];
      const findings: Finding[] = [];
      let verified = 0;
      for (const universe of corpus.vocab.universes.values()) {
        if (only && !universe.topic.includes(only)) continue;
        const { facts, language } = signaturesForUniverse(universe);
        if (language === 'other') continue;
        for (const fact of facts) {
          if (fact.unverified) {
            findings.push({ code: 'SG001', level: 'warning', file: universe.topic, message: `${fact.name}: no signature in ${language === 'python' ? 'inspect' : 'the TypeScript lib'}, left unverified` });
          } else verified++;
        }
      }
      return report(findings, `${verified} signatures extracted from source; the unverified ones are left for a person or a typed source`);
    }
    case 'example': {
      const { examplesForUniverse } = await import('./probe/example.ts');
      const corpus = loadCorpus(root);
      const only = rest[0];
      let covered = 0;
      let entities = 0;
      for (const universe of corpus.vocab.universes.values()) {
        if (only && !universe.topic.includes(only)) continue;
        const { examples, language } = examplesForUniverse(universe);
        if (language !== 'python') continue; // JS example generation is not built yet
        covered += examples.size;
        entities += universe.entities.length;
      }
      return report([], `${covered} of ${entities} Python entities got an executed example (the rest get none, never an invented one)`);
    }
    case 'publishable': {
      const { machineReadiness, licenceBlockers } = await import('./publishable.ts');
      const corpus = loadCorpus(root);
      const { ready, blocked } = machineReadiness(corpus);
      const reasons = new Map<string, number>();
      for (const b of blocked) for (const r of new Set(b.reasons)) reasons.set(r, (reasons.get(r) ?? 0) + 1);
      console.log(`\nMachine-ready — every fact re-derives from source (ADR-0016 facts-only tier): ${ready.length}`);
      const blockers = licenceBlockers(corpus, ready);
      if (blockers.size) {
        console.log(`Remaining licence blockers among them — a person clears each before publishing (Mode B/C reproduce; a Mode A citation is exempt, ADR-0017):`);
        for (const [id, n] of blockers) console.log(`  ${String(n).padStart(4)}  ${id}`);
      } else {
        console.log(`No licence blockers among them: every cited source is a Mode A citation (exempt) or already verified.`);
      }
      console.log(`Not yet machine-ready: ${blocked.length}`);
      for (const [reason, n] of [...reasons].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${reason}`);
      return 0;
    }
    case 'published': {
      const { emptySiteGate } = await import('./publish.ts');
      const preview = process.env.WEFIK_ENV === 'preview';
      const g = emptySiteGate(loadCorpus(root), preview);
      console.log(`\n${g.publishedContent} published content pages, ${g.draftsExcluded} drafts excluded (${preview ? 'preview — drafts included by design' : 'production'} build).`);
      if (g.ok) return 0;
      console.log(`\nFAIL  a production build with no published content page ships a hollow site: 'pnpm build' excludes drafts, so this would ship ${g.draftsExcluded} content pages as nothing and leave only empty category shells. Publish content with 'pnpm wefik publish', or have a person clear a licence (tooling/runbooks/licence-review.md). Preview builds ('pnpm build:preview') are exempt.`);
      if (process.env.GITHUB_ACTIONS) console.log(`::error title=empty site::production build has 0 published content pages, ${g.draftsExcluded} drafts excluded`);
      return 1;
    }
    case 'publish': {
      const corpus = loadCorpus(root);
      const abs = (f: string) => (existsSync(f) ? f : join(root, f));
      const { planPublish, publishText, unpublishText, coverRequiredTargets, exampleTargets, sourceVersions } = await import('./publish.ts');
      if (flags.undo) {
        const pages = corpus.pages.filter((p) => isPublic(p.data.status) && p.data.verified_by === 'wefik-machine-tier');
        let n = 0;
        for (const page of pages) {
          const text = readFileSync(abs(page.file), 'utf8');
          const out = unpublishText(text);
          if (out !== text && flags.write) writeFileSync(abs(page.file), out);
          if (out !== text) n += 1;
        }
        console.log(`${flags.write ? 'Reverted' : 'Would revert'} ${n} machine-published page(s) to draft${flags.write ? '' : ' (add --write to apply)'}.`);
        return 0;
      }
      const { machineReadiness } = await import('./publishable.ts');
      const { ready } = machineReadiness(corpus);
      const plan = planPublish(corpus, ready);
      console.log(`\nMachine-ready (ADR-0016): ${ready.length}. Licence-cleared, publishable now: ${plan.publish.length}. Held by the licence gate: ${plan.refused.length}.`);
      const shown = plan.refused.slice(0, 15);
      for (const r of shown) console.log(`  refused  ${repoPath(root, r.file)}\n           ${r.reason}`);
      if (plan.refused.length > shown.length) console.log(`  … and ${plan.refused.length - shown.length} more held back the same way`);
      if (!flags.write) {
        console.log(`\nDry run (default). Re-run with --write to publish the ${plan.publish.length} licence-cleared page(s); reverse any machine publish with 'pnpm wefik publish --undo --write'.`);
        return 0;
      }
      let n = 0;
      for (const file of plan.publish) {
        const page = corpus.pages.find((p) => p.file === file)!;
        const text = readFileSync(abs(file), 'utf8');
        // A published page must cover its topic's required targets (CV006) and say what it was verified
        // against (FM002). Cover any target with no machine source with a deferred since:null row (ADR-0021),
        // and record verified_against as the runtime(s) the examples re-run in — never a bare today.
        const required = corpus.vocab.topics.get(`${page.data.domain}/${page.data.topic}`)?.requiredTargets ?? [];
        const covered = coverRequiredTargets(text, page.data.compat?.targets ?? [], required);
        const out = publishText(covered, {
          last_verified: String(page.data.updated ?? page.data.created),
          // Name the fact baseline (the source version) AND the example runtimes, so the attestation is not
          // read as if the signature came from an example's demo version (ADR-0021 review finding).
          verified_against: [...new Set([...sourceVersions(page.data.sources ?? []), ...exampleTargets(covered)])],
          verified_by: 'wefik-machine-tier',
        });
        if (out !== text) { writeFileSync(abs(file), out); n += 1; }
      }
      console.log(`\nPublished ${n} page(s) as machine-verified facts (prose stays unverified, ADR-0016). Reverse with 'pnpm wefik publish --undo --write'.`);
      return 0;
    }
    case 'budget': {
      needDist();
      const { weights, found } = checkBudget(dist);
      const kb = (n: number) => (n / 1024).toFixed(1).padStart(6);
      console.log(`${'KB gzipped'.padEnd(66)} html    css     js  allJs  fonts images  total  reqs`);
      for (const w of weights) {
        console.log(`${`${w.type}  ${w.page}`.slice(0, 64).padEnd(64)}${[w.html, w.css, w.js, w.allJs, w.fonts, w.images, w.total].map(kb).join(' ')} ${String(w.requests).padStart(5)}`);
      }
      const files = countFiles(dist, [...loadCorpus(root).vocab.domains.keys()]);
      console.log(`\n${files.total} files, of the ${FILES_PER_PROJECT} a Cloudflare Pages project holds, the tighter of the hosts this build targets (ADR-0018): ${files.parts.map(([part, n]) => `${part} ${n}`).join(', ')}`);
      const offline = weighOffline(dist);
      console.log(`${kb(offline.size).trim()} KB saved for offline use on a first visit, of ${OFFLINE_LIMIT / 1024}`);
      return report([...found, ...files.found, ...offline.found], `${weights.length} pages within budget`);
    }
    case 'assemble': {
      if (!rest.length) throw new ConfigError('Usage: wefik assemble <directory>...');
      const files = joinParts(rest.map((path) => resolve(path)), dist, [...loadCorpus(root).vocab.domains.keys()], process.env.WEFIK_ENV === 'preview');
      // Loaded here because only this command needs the search indexer.
      const { finish } = await import('../../src/integration.ts');
      console.log(`Joined ${files} files into dist/: ${await finish(dist)}`);
      return 0;
    }
    case 'grade': {
      const corpus = loadCorpus(root);
      const pages = corpus.pages.filter((page) =>
        (!rest.length || rest.includes(page.data.id)) && (!flags.domain || page.data.domain === flags.domain));
      if (!pages.length) throw new ConfigError(`No page matches ${rest.join(', ') || flags.domain || 'content/'}`);
      const grades = pages.map((page) => gradePage(corpus, page));
      for (const { page, level, missing, judgement } of grades) {
        console.log(`${level.padEnd(12)} ${page.data.id ?? page.file}${flags.explain ? '' : `  (${missing.length} to do)`}`);
        if (!flags.explain) continue;
        for (const task of missing) console.log(`  - ${task}`);
        for (const item of judgement) console.log(`  ? a person confirms: ${item}`);
      }
      const count = Map.groupBy(grades, (grade) => grade.level);
      console.log(`\n${['reference', 'publishable', 'stub', 'draft'].map((level) => `${count.get(level as never)?.length ?? 0} ${level}`).join(', ')}`);
      return 0;
    }
    case 'new': {
      const file = scaffold(root, rest[0], rest[1], flags.handle);
      console.log(`Created ${file}\n\nGather your primary sources before you write, then run:\n  pnpm wefik validate ${file}`);
      return 0;
    }
    case 'serve': {
      needDist();
      const port = Number(flags.port ?? 4321);
      await new Promise<void>((done, fail) => createStaticServer(dist).once('error', fail).listen(port, '127.0.0.1', done));
      console.log(`Serving dist/ on http://localhost:${port}/`);
      return new Promise(() => {});
    }
    case 'smoke': {
      const origin = URL.parse(rest[0] ?? '')?.origin;
      if (!origin) throw new ConfigError('Usage: wefik smoke https://staging.dev.wefik.in');
      const { checked, found } = await smoke(loadCorpus(root), origin);
      return report(found, `${checked} addresses on ${origin} answer as they should`);
    }
    default:
      throw new ConfigError(`Unknown command "${positionals.join(' ')}"\n\n${HELP}`);
  }
}

try {
  process.exitCode = await main();
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
