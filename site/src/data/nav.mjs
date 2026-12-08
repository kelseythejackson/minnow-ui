// The docs site's top navigation (Figma: "Chosen: Search first, offset fill", Top bar). Each
// section is current when the page's path starts with one of its prefixes; the sidebar then
// shows that section's pages.
import { components } from './components.mjs';

export const repository = 'https://github.com/kelseythejackson/minnow-ui';

export const sections = [
  { label: 'Get started', href: '/get-started/', prefixes: ['/get-started/'] },
  {
    label: 'Components',
    href: `/components/${components[0].name}/`,
    prefixes: ['/components/'],
  },
  {
    label: 'Guides',
    href: '/guides/choosing-a-selection-control/',
    prefixes: ['/guides/'],
  },
  { label: 'Theming', href: '/theming/guide/', prefixes: ['/theming/', '/utilities/'] },
  { label: 'Accessibility', href: '/accessibility/', prefixes: ['/accessibility/'] },
];

/** The section a path belongs to, or undefined (home, design systems, contribute). */
export function currentSection(pathname) {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return sections.find((s) => s.prefixes.some((p) => path.startsWith(p)));
}
