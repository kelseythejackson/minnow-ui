// @ts-check
// Minnow docs site: Astro Starlight (docs/decisions.md, decision 7).
// Run from the repository root with `npm run docs:dev` or `npm run docs:build`. The scripts
// `cd site` rather than pass `--root site`: Astro 7 can start dev/preview as a background
// process from the project root, and a relative --root would then resolve to site/site.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  integrations: [
    starlight({
      title: 'Minnow',
      description: 'Accessible, platform-agnostic web components built with Lit.',
      // Minnow design tokens first, then site styles that read them.
      customCss: ['../src/tokens/tokens.css', './src/styles/site.css'],
      // Registers Minnow components on every page (see Head.astro).
      components: { Head: './src/components/Head.astro' },
      // Code blocks get a minnow-button "Copy code" control instead (see Head.astro).
      expressiveCode: { frames: { showCopyToClipboardButton: false } },
      sidebar: [
        { label: 'Install and use', link: '/' },
        { label: 'Components', items: [{ autogenerate: { directory: 'components' } }] },
        { label: 'Guides', items: [{ autogenerate: { directory: 'guides' } }] },
      ],
    }),
  ],
  vite: {
    // Component source and tokens live outside the site root, in ../src.
    server: { fs: { allow: ['..'] } },
  },
});
