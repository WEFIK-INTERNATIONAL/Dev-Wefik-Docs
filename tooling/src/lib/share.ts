/**
 * The playground share link: `#<playground-language>/<base64url(utf-8 code)>`.
 *
 * Encoded at build time for the docs "Open in playground" links (tooling/src/lib/mdx.ts) and both decoded
 * and encoded in the browser by src/play/main.ts. Only web-standard APIs (btoa/atob/TextEncoder/TextDecoder),
 * so the same code runs in Node during the build and in the browser at runtime.
 */

/** A fenced-code language → the playground language that runs it. Only these get an "Open in playground" link. */
export const PLAY_LANG: Record<string, string> = {
  js: 'javascript',
  javascript: 'javascript',
  jsx: 'javascript',
  python: 'python',
  py: 'python',
  ruby: 'ruby',
  rb: 'ruby',
  cpp: 'cpp',
  'c++': 'cpp',
  sql: 'sql',
  html: 'html',
  css: 'css',
};

const PLAY_LANGS = new Set(Object.values(PLAY_LANG));

function toBase64Url(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): string {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/** The `#…` fragment (without the `#`) for a snippet, or null when no playground language runs that fence. */
export function shareHash(language: string, code: string): string | null {
  const play = PLAY_LANG[language];
  return play ? `${play}/${toBase64Url(code)}` : null;
}

/** Read a share fragment (with or without a leading `#`) back to a language + code, or null if it is not one. */
export function readShareHash(hash: string): { lang: string; code: string } | null {
  const raw = hash.replace(/^#/, '');
  const slash = raw.indexOf('/');
  if (slash < 1) return null;
  const lang = raw.slice(0, slash);
  if (!PLAY_LANGS.has(lang)) return null;
  try {
    return { lang, code: fromBase64Url(raw.slice(slash + 1)) };
  } catch {
    return null; // malformed base64 — ignore it and fall back to the starter
  }
}
