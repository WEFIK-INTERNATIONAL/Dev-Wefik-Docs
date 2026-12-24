/**
 * The banned-word gate, ported from tooling/prototype/style_check.py.
 *
 * It reads prose only: frontmatter, code and comments are blanked first, line by line, so every
 * finding keeps its line number. A line may keep one word with an opt-out that names it:
 * `{/* allow:just *\/}`, or `<!-- allow:just -->`, which toStandardMdx() makes legal in MDX.
 */
import { fences } from '../lib/mdx.ts';

/** Always filler in technical writing. These fail the build. */
export const BANNED = [
  'simply', 'just', 'easily', 'obviously', 'blazing fast', 'seamless', 'leverage', 'utilize', 'delve',
  'supercharge', 'game-changing', 'cutting-edge', 'revolutionary', 'effortless', 'robust', 'powerful',
];

/**
 * The rest of the style guide's list, and its phrases that go out of date. Many have an honest
 * technical use (unlock a mutex, least recently used), so they are for a reviewer to judge.
 */
export const DISCOURAGED = [
  'easy', 'of course', 'clearly', 'best-in-class', 'as we all know', 'it goes without saying', 'basically',
  'essentially', "in today's world", 'dive deep', 'unlock', 'as of this writing', 'recently', 'currently',
  'the latest version',
];

/** Compounds that contain a banned word and mean something else. */
const COMPOUNDS = ['just-in-time', 'just in time', 'time-just'];

export interface StyleHit {
  word: string;
  line: number;
  banned: boolean;
}

const spaces = (text: string) => text.replace(/[^\n]/g, ' ');

function proseLines(source: string): string[] {
  const lines = source.split('\n');
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    for (let i = 0; i <= end; i++) lines[i] = '';
  }
  for (const fence of fences(lines, 0, lines.length)) {
    for (let i = fence.start; i <= Math.min(fence.end, lines.length - 1); i++) lines[i] = '';
  }
  return lines
    .join('\n')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, spaces)
    .replace(/<!--[\s\S]*?-->/g, spaces)
    .replace(/`[^`\n]*`/g, spaces)
    // Names, types and defaults in a component's YAML are identifiers, not prose.
    .replace(/^\s*(- )?(name|type|default|throws):.*$/gm, spaces)
    .split('\n');
}

const pattern = (word: string) => new RegExp(`\\b${word}\\b`);

export function checkStyle(source: string): StyleHit[] {
  const raw = source.split('\n');
  const hits: StyleHit[] = [];
  proseLines(source).forEach((text, i) => {
    let line = text.toLowerCase();
    for (const compound of COMPOUNDS) line = line.replaceAll(compound, ' '.repeat(compound.length));
    if (!line.trim()) return;
    for (const word of [...BANNED, ...DISCOURAGED]) {
      if (!pattern(word).test(line)) continue;
      if (new RegExp(`(<!--|\\{/\\*)\\s*allow:${word}\\s*(-->|\\*/\\})`).test(raw[i]!)) continue;
      hits.push({ word, line: i + 1, banned: BANNED.includes(word) });
    }
  });
  return hits;
}
