import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import type { PageFrontmatter } from '../tooling/src/generated/page.ts';
import { findRoot } from '../tooling/src/lib/root.ts';
import { checkSchema } from '../tooling/src/validate/schema.ts';
import { PARTS } from './lib/site.ts';

/**
 * The Zod schema delegates to schemas/page.schema.json instead of restating it. A second copy of
 * the contract would drift; this one cannot. Rules that need the whole corpus run in
 * src/integration.ts before the build starts.
 */
const page = z.custom<PageFrontmatter>().superRefine((data, context) => {
  for (const { code, path, message } of checkSchema(findRoot(), data)) {
    context.addIssue({ code: 'custom', path, message: `${code}: ${message}` });
  }
});

export const collections = {
  pages: defineCollection({
    loader: glob({
      // Astro compiles every entry it loads, so a partial build only saves memory by not loading the rest.
      pattern: PARTS?.map((domain) => `*/${domain}/**/*.mdx`) ?? '**/*.mdx',
      base: './content',
      generateId: ({ entry, data }) => (typeof data.id === 'string' ? data.id : entry),
    }),
    schema: page,
  }),
};
