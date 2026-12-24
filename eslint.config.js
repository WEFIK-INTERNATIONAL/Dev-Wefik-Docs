import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', '.astro/', 'node_modules/', 'test-results/', 'playwright-report/', 'tooling/src/generated/'] },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      // The compiler checks these with types; the lint versions only add noise.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      eqeqeq: 'error',
      'no-console': 'off',
    },
  },
  // Scripts would break the zero-JavaScript promise of content pages, so they live in few places.
  { files: ['src/components/content/**', 'src/components/page/**'], rules: { 'astro/no-set-html-directive': 'off' } },
);
