/** taxonomy/symbols.yaml for the search box, with each entity resolved to somewhere useful. */
import type { APIRoute } from 'astro';
import { corpus, entityRef } from '@/lib/data.ts';
import type { SymbolHit } from '@/lib/rank.ts';
import { splitEntity } from '../../../tooling/src/lib/vocab.ts';

/** Languages the dictionary names that are not targets or topics yet. */
const NAMES: Record<string, string> = {
  javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', go: 'Go', cpp: 'C++', c: 'C', rust: 'Rust', php: 'PHP',
  java: 'Java', ruby: 'Ruby', perl: 'Perl', elixir: 'Elixir', fsharp: 'F#', ocaml: 'OCaml', css: 'CSS', bash: 'Bash', sql: 'SQL',
};

export const GET: APIRoute = () => {
  const symbols = corpus().vocab.symbols.map(({ symbol, names, scope, entity }): SymbolHit => {
    const ref = entity ? entityRef(entity) : undefined;
    return {
      symbol,
      names,
      scope: scope.map((id) => NAMES[id] ?? id),
      ...(ref && { entity: { name: ref.name, url: ref.page?.url ?? `/${splitEntity(ref.id).topic}/`, documented: !!ref.page } }),
    };
  });
  return new Response(JSON.stringify(symbols), { headers: { 'content-type': 'application/json' } });
};
