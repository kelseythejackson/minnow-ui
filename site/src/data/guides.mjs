// "Choosing a component" guides (docs/information-architecture.plan.md, phase 2): one page per
// set of components that people confuse. The pages are hand-written in
// site/src/content/docs/guides/<slug>.mdx; this list puts them in the sidebar, and
// site/scripts/sync-content.mjs links each component's Related section to the guides naming it
// (and fails when a name here isn't a built component, or a page is missing).

/** Guides, in sidebar order. */
export const guides = [
  {
    slug: 'choosing-a-selection-control',
    title: 'Choosing a selection control',
    components: ['checkbox', 'switch', 'radio-group', 'select', 'listbox', 'combobox'],
  },
  {
    slug: 'choosing-an-overlay',
    title: 'Choosing an overlay',
    components: ['tooltip', 'popover', 'dialog', 'drawer', 'alert-dialog', 'command-palette'],
  },
  {
    slug: 'choosing-a-message',
    title: 'Choosing a message',
    components: ['alert', 'toast', 'alert-dialog', 'badge'],
  },
  {
    slug: 'meter-or-progress',
    title: 'Meter or Progress',
    components: ['meter', 'progress'],
  },
  {
    slug: 'choosing-a-data-view',
    title: 'Choosing a data view',
    components: ['table', 'treeview', 'treegrid'],
  },
  {
    slug: 'choosing-show-and-hide',
    title: 'Choosing how to show and hide content',
    components: ['disclosure', 'accordion', 'tabs'],
  },
];
