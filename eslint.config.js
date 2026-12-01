// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import lit from 'eslint-plugin-lit';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    // type-tests/ is checked by each framework's own compiler (npm run check:types).
    ignores: [
      'dist/',
      'node_modules/',
      'site/dist/',
      'site/.astro/',
      'site/node_modules/',
      'type-tests/',
    ],
  },

  js.configs.recommended,

  // TypeScript sources: type-aware rules.
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Lit templates (html`` tagged literals).
  {
    files: ['src/**/*.ts'],
    ...lit.configs['flat/recommended'],
  },

  // Node-run config files (e.g. web-test-runner.config.js).
  {
    files: ['*.config.js'],
    languageOptions: { globals: { process: 'readonly' } },
  },

  // Node scripts: the docs site's content generator and the build scripts (CDN bundle).
  {
    files: ['site/scripts/**/*.mjs', 'scripts/**/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly' } },
  },

  // Must stay last: turns off stylistic rules that conflict with Prettier.
  prettier,
);
