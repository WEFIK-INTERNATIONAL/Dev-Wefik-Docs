/** Build-time syntax highlighting that emits classes, because the CSP allows no inline styles. */
import type { AstroUserConfig } from 'astro';

type ShikiConfig = NonNullable<NonNullable<AstroUserConfig['markdown']>['shikiConfig']>;

export const shiki: ShikiConfig = {
  theme: 'css-variables',
  transformers: [
    {
      name: 'classes-not-styles',
      pre(node) {
        delete node.properties.style;
        if (this.options.meta?.__raw?.includes('output')) node.properties['data-output'] = 'true';
      },
      span(node) {
        const token = /--astro-code-token-([a-z-]+)/.exec(String(node.properties.style ?? ''))?.[1];
        delete node.properties.style;
        if (token) node.properties.class = `tk-${token}`;
      },
    },
  ],
};
