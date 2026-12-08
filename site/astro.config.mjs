// @ts-check
// Minnow docs site: Astro Starlight (docs/decisions.md, decision 7).
// Run from the repository root with `npm run docs:dev` or `npm run docs:build`. The scripts
// `cd site` rather than pass `--root site`: Astro 7 can start dev/preview as a background
// process from the project root, and a relative --root would then resolve to site/site.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { components, groups, planned, subgroups } from './src/data/components.mjs';
import { guides } from './src/data/guides.mjs';

// Components grouped by job (site/src/data/components.mjs), then the planned list. A group with
// sub-headings (Form controls) holds one nested group per sub-heading.
const pages = (list) => list.map((c) => `components/${c.name}`);
const componentGroups = groups.map((label) => {
  const inGroup = components.filter((c) => c.group === label);
  return {
    label,
    items: subgroups[label]
      ? subgroups[label].map((sub) => ({
          label: sub,
          items: pages(inGroup.filter((c) => c.subgroup === sub)),
        }))
      : pages(inGroup),
  };
});

export default defineConfig({
  integrations: [
    starlight({
      title: 'Minnow',
      description: 'Accessible, platform-agnostic web components built with Lit.',
      // Atkinson Hyperlegible: designed for low-vision readers, which suits an
      // accessibility-first library. The mono cut is used only for code.
      head: [
        { tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' } },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&family=Atkinson+Hyperlegible+Next:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap',
          },
        },
      ],
      // Minnow design tokens first, then site styles that read them.
      // The utilities load last so their classes win ties with the site's example canvas rules.
      customCss: [
        '../src/tokens/tokens.css',
        './src/styles/site.css',
        '../src/utilities/layout.css',
        '../src/utilities/style.css',
      ],
      // Registers Minnow components on every page (see Head.astro); the home page's hero is ours.
      // The header, sidebar, and component page titles follow Figma ("Chosen: Search first, offset
      // fill"): Header.astro, Sidebar.astro, PageTitle.astro.
      components: {
        Head: './src/components/Head.astro',
        Hero: './src/components/Hero.astro',
        Header: './src/components/Header.astro',
        Sidebar: './src/components/Sidebar.astro',
        PageTitle: './src/components/PageTitle.astro',
      },
      // Code blocks get a minnow-button "Copy code" control instead (see Head.astro).
      expressiveCode: { frames: { showCopyToClipboardButton: false } },
      // Sections by audience and task: use, theme, check accessibility, contribute.
      sidebar: [
        { label: 'Get started', link: '/get-started/' },
        { label: 'Translating Minnow', link: '/localization/' },
        { label: 'Use with a framework', link: '/frameworks/' },
        {
          label: 'Components',
          items: [
            ...componentGroups,
            // The planned list, only while something is planned (landmarks.spec.md decision C).
            ...(planned.length > 0
              ? [
                  {
                    label: 'Planned',
                    link: '/components/planned/',
                    badge: { text: String(planned.length), variant: 'default' },
                  },
                ]
              : []),
          ],
        },
        // "Choosing a component" guides (site/src/data/guides.mjs).
        { label: 'Guides', items: guides.map((g) => `guides/${g.slug}`) },
        { label: 'Theming', items: ['theming/guide', 'theming/tokens'] },
        { label: 'Utilities', link: '/utilities/' },
        { label: 'Design systems', items: ['design-system/guide'] },
        {
          label: 'Accessibility',
          items: [
            'accessibility',
            'accessibility/keyboard',
            'accessibility/screen-readers',
            'accessibility/landmarks',
          ],
        },
        // Generated from CLAUDE.md and docs/ by site/scripts/sync-content.mjs.
        {
          label: 'Contribute',
          items: ['contribute/shadow-dom-a11y', 'contribute/templates', 'contribute/decisions'],
        },
        // Generated from Changesets by site/scripts/sync-content.mjs.
        { label: 'Changelog', link: '/changelog/' },
      ],
    }),
  ],
  vite: {
    // Component source and tokens live outside the site root, in ../src.
    server: { fs: { allow: ['..'] } },
  },
});
