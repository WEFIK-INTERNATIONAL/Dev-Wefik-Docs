import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';
import { wefik } from './src/integration.ts';
import { shiki } from './src/lib/highlight.ts';
import { SITE } from './src/lib/site.ts';

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  // Keep the spaces HTML says are there. The default strips them between inline elements.
  compressHTML: true,
  integrations: [wefik(), mdx(), preact()],
  // Smart punctuation would turn `--flag` in running text into a dash.
  markdown: { smartypants: false, shikiConfig: shiki },
  // All CSS is a few kilobytes, so inlining it saves a request on the page a reader lands on.
  build: { inlineStylesheets: 'always' },
  security: {
    // Astro warns that Shiki needs inline styles. src/lib/highlight.ts replaces them with classes.
    csp: {
      directives: [
        "default-src 'none'",
        "connect-src 'self'",
        "font-src 'self'",
        "img-src 'self'",
        "manifest-src 'self'",
        "worker-src 'self'",
        "base-uri 'none'",
        "form-action 'self'",
      ],
      // Search runs as WebAssembly.
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"] },
    },
  },
  devToolbar: { enabled: false },
});
